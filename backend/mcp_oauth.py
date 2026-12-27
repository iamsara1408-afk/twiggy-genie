"""OAuth 2.1 Authorization Server & Protected Resource Metadata for Twiggy Genie MCP.

Implements the MCP Authorization specification:
- RFC 9728: /.well-known/oauth-protected-resource
- RFC 8414: /.well-known/oauth-authorization-server
- RFC 7591: /oauth/register (Dynamic Client Registration)
- OAuth 2.1 Authorization Code Flow with mandatory PKCE (S256)
- /oauth/token (authorization_code & refresh_token grants)
- /oauth/revoke (RFC 7009 token revocation)

Authenticates users against the existing Twiggy Genie FastAPI backend (/auth/login)
so each issued OAuth access token is strictly bound to an individual user's backend JWT.
"""

from __future__ import annotations

import base64
import hashlib
import html
import os
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any, Optional
from urllib.parse import urlencode

import httpx2
from starlette.requests import Request
from starlette.responses import HTMLResponse, JSONResponse, RedirectResponse, Response
from starlette.routing import Route

OAUTH_SCOPES = ["mcp:tools", "orders:read", "orders:write", "cart:write", "profile:read"]
AUTH_CODE_TTL_SECONDS = 300  # 5 minutes
ACCESS_TOKEN_TTL_SECONDS = 3600  # 1 hour (matches backend JWT)
REFRESH_TOKEN_TTL_SECONDS = 86400 * 30  # 30 days

_DB_PATH = Path(
    os.getenv("TWIGGY_MCP_OAUTH_DB") or "/tmp/twiggy_mcp_oauth.db"
)


def _get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(str(_DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS oauth_clients (
            client_id TEXT PRIMARY KEY,
            client_name TEXT NOT NULL,
            redirect_uris TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS oauth_codes (
            code TEXT PRIMARY KEY,
            client_id TEXT NOT NULL,
            redirect_uri TEXT NOT NULL,
            code_challenge TEXT NOT NULL,
            scope TEXT NOT NULL,
            user_email TEXT NOT NULL,
            backend_jwt TEXT NOT NULL,
            expires_at INTEGER NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS oauth_tokens (
            token_hash TEXT PRIMARY KEY,
            token_type TEXT NOT NULL,
            client_id TEXT NOT NULL,
            scope TEXT NOT NULL,
            user_email TEXT NOT NULL,
            backend_jwt TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            revoked INTEGER NOT NULL DEFAULT 0
        )
        """
    )
    conn.commit()
    return conn


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _public_base_url(request: Request) -> str:
    """Determine the public HTTPS base URL for this MCP server."""
    configured = os.getenv("TWIGGY_MCP_PUBLIC_URL", "").strip().rstrip("/")
    if configured:
        return configured
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("x-forwarded-host", request.headers.get("host", request.url.netloc))
    return f"{proto}://{host}".rstrip("/")


def _verify_pkce_s256(code_verifier: str, code_challenge: str) -> bool:
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    computed = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return secrets.compare_digest(computed, code_challenge)


def resolve_oauth_token(bearer_token: str) -> Optional[str]:
    """If bearer_token is an active OAuth 2.1 access token, return its mapped backend JWT.

    Returns None if the token is not an OAuth token (so callers can fall back to
    treating it as a direct Twiggy Genie JWT). Raises ValueError if it IS an
    expired or revoked OAuth token.
    """
    if not bearer_token.startswith("tg_oauth_"):
        return None

    token_hash = _hash_token(bearer_token)
    with _get_db() as conn:
        row = conn.execute(
            "SELECT backend_jwt, expires_at, revoked FROM oauth_tokens WHERE token_hash = ? AND token_type = 'access'",
            (token_hash,),
        ).fetchone()

    if row is None:
        raise ValueError("Invalid OAuth access token.")
    if row["revoked"]:
        raise ValueError("OAuth access token has been revoked.")
    if int(time.time()) > int(row["expires_at"]):
        raise ValueError("OAuth access token has expired.")
    return str(row["backend_jwt"])


def build_www_authenticate_header(request: Request) -> str:
    base = _public_base_url(request)
    return f'Bearer resource_metadata="{base}/.well-known/oauth-protected-resource"'


async def protected_resource_metadata(request: Request) -> JSONResponse:
    base = _public_base_url(request)
    return JSONResponse(
        {
            "resource": f"{base}/mcp",
            "authorization_servers": [base],
            "scopes_supported": OAUTH_SCOPES,
            "bearer_methods_supported": ["header"],
        }
    )


async def authorization_server_metadata(request: Request) -> JSONResponse:
    base = _public_base_url(request)
    return JSONResponse(
        {
            "issuer": base,
            "authorization_endpoint": f"{base}/oauth/authorize",
            "token_endpoint": f"{base}/oauth/token",
            "registration_endpoint": f"{base}/oauth/register",
            "revocation_endpoint": f"{base}/oauth/revoke",
            "scopes_supported": OAUTH_SCOPES,
            "response_types_supported": ["code"],
            "grant_types_supported": ["authorization_code", "refresh_token"],
            "token_endpoint_auth_methods_supported": ["none", "client_secret_post"],
            "code_challenge_methods_supported": ["S256"],
        }
    )


async def register_client(request: Request) -> JSONResponse:
    """RFC 7591 Dynamic Client Registration for ChatGPT, Claude, and MCP clients."""
    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"error": "invalid_client_metadata"}, status_code=400)

    redirect_uris = body.get("redirect_uris")
    if not isinstance(redirect_uris, list) or not redirect_uris:
        return JSONResponse(
            {"error": "invalid_redirect_uri", "error_description": "redirect_uris is required"},
            status_code=400,
        )

    client_name = str(body.get("client_name") or "External AI Assistant")[:120]
    client_id = f"tg_client_{secrets.token_urlsafe(16)}"

    with _get_db() as conn:
        conn.execute(
            "INSERT INTO oauth_clients (client_id, client_name, redirect_uris, created_at) VALUES (?, ?, ?, ?)",
            (client_id, client_name, "\n".join(str(u) for u in redirect_uris), int(time.time())),
        )
        conn.commit()

    return JSONResponse(
        {
            "client_id": client_id,
            "client_name": client_name,
            "redirect_uris": redirect_uris,
            "grant_types": ["authorization_code", "refresh_token"],
            "response_types": ["code"],
            "token_endpoint_auth_method": "none",
        },
        status_code=201,
    )


def _render_authorize_page(
    *,
    client_id: str,
    redirect_uri: str,
    state: str,
    code_challenge: str,
    scope: str,
    error_message: str = "",
) -> HTMLResponse:
    err_html = (
        f'<div class="err">{html.escape(error_message)}</div>' if error_message else ""
    )
    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Connect Twiggy Genie</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff7f2; color: #1f2937; margin: 0; padding: 24px; display: flex; justify-content: center; align-items: center; min-height: 100vh; }}
    .card {{ background: #ffffff; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); max-width: 420px; width: 100%; padding: 28px; }}
    h1 {{ margin: 0 0 8px; font-size: 22px; color: #fc8019; }}
    p {{ margin: 0 0 18px; font-size: 14px; color: #4b5563; line-height: 1.5; }}
    label {{ display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }}
    input {{ width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; margin-bottom: 14px; font-size: 14px; }}
    button {{ width: 100%; background: #fc8019; color: #fff; border: none; border-radius: 8px; padding: 12px; font-size: 15px; font-weight: 600; cursor: pointer; }}
    button:hover {{ background: #e56f0f; }}
    .scopes {{ background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; font-size: 12px; color: #374151; margin-bottom: 16px; }}
    .err {{ background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; font-size: 13px; margin-bottom: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>Connect Twiggy Genie</h1>
    <p>Sign in with your Twiggy Genie account to authorize your AI assistant to browse menus, manage your cart, and place orders on your behalf.</p>
    {err_html}
    <form method="post" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="{html.escape(client_id)}" />
      <input type="hidden" name="redirect_uri" value="{html.escape(redirect_uri)}" />
      <input type="hidden" name="state" value="{html.escape(state)}" />
      <input type="hidden" name="code_challenge" value="{html.escape(code_challenge)}" />
      <input type="hidden" name="scope" value="{html.escape(scope)}" />
      <label for="email">Email</label>
      <input id="email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="••••••••" />
      <div class="scopes">
        <strong>Requested permissions:</strong><br/>
        {html.escape(scope or " ".join(OAUTH_SCOPES))}
      </div>
      <button type="submit">Sign In &amp; Authorize</button>
    </form>
  </div>
</body>
</html>"""
    return HTMLResponse(page)


async def authorize_get(request: Request) -> Response:
    q = request.query_params
    client_id = q.get("client_id", "").strip()
    redirect_uri = q.get("redirect_uri", "").strip()
    response_type = q.get("response_type", "").strip()
    code_challenge = q.get("code_challenge", "").strip()
    code_challenge_method = q.get("code_challenge_method", "S256").strip()
    state = q.get("state", "").strip()
    scope = q.get("scope", " ".join(OAUTH_SCOPES)).strip()

    if response_type != "code" or not client_id or not redirect_uri:
        return JSONResponse({"error": "invalid_request"}, status_code=400)
    if not code_challenge or code_challenge_method != "S256":
        return JSONResponse(
            {"error": "invalid_request", "error_description": "PKCE S256 is required"},
            status_code=400,
        )

    return _render_authorize_page(
        client_id=client_id,
        redirect_uri=redirect_uri,
        state=state,
        code_challenge=code_challenge,
        scope=scope,
    )


def make_authorize_post(api_base_url: str):
    async def authorize_post(request: Request) -> Response:
        form = await request.form()
        client_id = str(form.get("client_id", "")).strip()
        redirect_uri = str(form.get("redirect_uri", "")).strip()
        state = str(form.get("state", "")).strip()
        code_challenge = str(form.get("code_challenge", "")).strip()
        scope = str(form.get("scope", " ".join(OAUTH_SCOPES))).strip()
        email = str(form.get("email", "")).strip()
        password = str(form.get("password", ""))

        if not client_id or not redirect_uri or not code_challenge:
            return JSONResponse({"error": "invalid_request"}, status_code=400)

        try:
            async with httpx2.AsyncClient(base_url=api_base_url, timeout=20.0) as client:
                resp = await client.post(
                    "/auth/login",
                    json={"email": email, "password": password},
                )
        except httpx2.HTTPError:
            return _render_authorize_page(
                client_id=client_id,
                redirect_uri=redirect_uri,
                state=state,
                code_challenge=code_challenge,
                scope=scope,
                error_message="Unable to reach Twiggy Genie authentication service. Please try again.",
            )

        if resp.status_code != 200:
            return _render_authorize_page(
                client_id=client_id,
                redirect_uri=redirect_uri,
                state=state,
                code_challenge=code_challenge,
                scope=scope,
                error_message="Invalid email or password.",
            )

        backend_jwt = resp.json().get("access_token", "")
        if not backend_jwt:
            return _render_authorize_page(
                client_id=client_id,
                redirect_uri=redirect_uri,
                state=state,
                code_challenge=code_challenge,
                scope=scope,
                error_message="Authentication failed.",
            )

        code = f"tg_code_{secrets.token_urlsafe(24)}"
        with _get_db() as conn:
            conn.execute(
                """
                INSERT INTO oauth_codes
                (code, client_id, redirect_uri, code_challenge, scope, user_email, backend_jwt, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    code,
                    client_id,
                    redirect_uri,
                    code_challenge,
                    scope,
                    email.lower(),
                    backend_jwt,
                    int(time.time()) + AUTH_CODE_TTL_SECONDS,
                ),
            )
            conn.commit()

        params = {"code": code}
        if state:
            params["state"] = state
        sep = "&" if "?" in redirect_uri else "?"
        return RedirectResponse(f"{redirect_uri}{sep}{urlencode(params)}", status_code=302)

    return authorize_post


async def token_endpoint(request: Request) -> JSONResponse:
    form = await request.form()
    grant_type = str(form.get("grant_type", "")).strip()

    if grant_type == "authorization_code":
        code = str(form.get("code", "")).strip()
        redirect_uri = str(form.get("redirect_uri", "")).strip()
        code_verifier = str(form.get("code_verifier", "")).strip()
        client_id = str(form.get("client_id", "")).strip()

        with _get_db() as conn:
            row = conn.execute("SELECT * FROM oauth_codes WHERE code = ?", (code,)).fetchone()
            if row is not None:
                conn.execute("DELETE FROM oauth_codes WHERE code = ?", (code,))
                conn.commit()

        if row is None or int(time.time()) > int(row["expires_at"]):
            return JSONResponse({"error": "invalid_grant"}, status_code=400)
        if client_id and row["client_id"] != client_id:
            return JSONResponse({"error": "invalid_grant"}, status_code=400)
        if redirect_uri and row["redirect_uri"] != redirect_uri:
            return JSONResponse({"error": "invalid_grant"}, status_code=400)
        if not code_verifier or not _verify_pkce_s256(code_verifier, row["code_challenge"]):
            return JSONResponse({"error": "invalid_grant", "error_description": "PKCE verification failed"}, status_code=400)

        access_token = f"tg_oauth_{secrets.token_urlsafe(32)}"
        refresh_token = f"tg_refresh_{secrets.token_urlsafe(32)}"
        now = int(time.time())

        with _get_db() as conn:
            conn.execute(
                "INSERT INTO oauth_tokens (token_hash, token_type, client_id, scope, user_email, backend_jwt, expires_at, revoked) VALUES (?, 'access', ?, ?, ?, ?, ?, 0)",
                (_hash_token(access_token), row["client_id"], row["scope"], row["user_email"], row["backend_jwt"], now + ACCESS_TOKEN_TTL_SECONDS),
            )
            conn.execute(
                "INSERT INTO oauth_tokens (token_hash, token_type, client_id, scope, user_email, backend_jwt, expires_at, revoked) VALUES (?, 'refresh', ?, ?, ?, ?, ?, 0)",
                (_hash_token(refresh_token), row["client_id"], row["scope"], row["user_email"], row["backend_jwt"], now + REFRESH_TOKEN_TTL_SECONDS),
            )
            conn.commit()

        return JSONResponse(
            {
                "access_token": access_token,
                "token_type": "Bearer",
                "expires_in": ACCESS_TOKEN_TTL_SECONDS,
                "refresh_token": refresh_token,
                "scope": row["scope"],
            }
        )

    if grant_type == "refresh_token":
        refresh_token = str(form.get("refresh_token", "")).strip()
        r_hash = _hash_token(refresh_token)
        with _get_db() as conn:
            row = conn.execute(
                "SELECT * FROM oauth_tokens WHERE token_hash = ? AND token_type = 'refresh'",
                (r_hash,),
            ).fetchone()
        if row is None or row["revoked"] or int(time.time()) > int(row["expires_at"]):
            return JSONResponse({"error": "invalid_grant"}, status_code=400)

        new_access = f"tg_oauth_{secrets.token_urlsafe(32)}"
        now = int(time.time())
        with _get_db() as conn:
            conn.execute(
                "INSERT INTO oauth_tokens (token_hash, token_type, client_id, scope, user_email, backend_jwt, expires_at, revoked) VALUES (?, 'access', ?, ?, ?, ?, ?, 0)",
                (_hash_token(new_access), row["client_id"], row["scope"], row["user_email"], row["backend_jwt"], now + ACCESS_TOKEN_TTL_SECONDS),
            )
            conn.commit()

        return JSONResponse(
            {
                "access_token": new_access,
                "token_type": "Bearer",
                "expires_in": ACCESS_TOKEN_TTL_SECONDS,
                "scope": row["scope"],
            }
        )

    return JSONResponse({"error": "unsupported_grant_type"}, status_code=400)


async def revoke_endpoint(request: Request) -> JSONResponse:
    """RFC 7009 Token Revocation endpoint."""
    form = await request.form()
    token = str(form.get("token", "")).strip()
    if token:
        with _get_db() as conn:
            conn.execute(
                "UPDATE oauth_tokens SET revoked = 1 WHERE token_hash = ?",
                (_hash_token(token),),
            )
            conn.commit()
    return JSONResponse({"revoked": True})


def build_oauth_routes(api_base_url: str) -> list[Route]:
    return [
        Route("/.well-known/oauth-protected-resource", protected_resource_metadata, methods=["GET"]),
        Route("/.well-known/oauth-protected-resource/mcp", protected_resource_metadata, methods=["GET"]),
        Route("/.well-known/oauth-authorization-server", authorization_server_metadata, methods=["GET"]),
        Route("/oauth/register", register_client, methods=["POST"]),
        Route("/oauth/authorize", authorize_get, methods=["GET"]),
        Route("/oauth/authorize", make_authorize_post(api_base_url), methods=["POST"]),
        Route("/oauth/token", token_endpoint, methods=["POST"]),
        Route("/oauth/revoke", revoke_endpoint, methods=["POST"]),
    ]

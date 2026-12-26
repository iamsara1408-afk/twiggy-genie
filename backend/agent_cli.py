"""Interactive terminal CLI for testing the Twiggy Genie AI Agent.

Starts a multi-turn chat against the live FastAPI backend and Streamable HTTP
MCP server. Passwords and JWTs are never printed, logged, or sent to Gemini.
"""

import asyncio
import getpass
import json
import os
from pathlib import Path
import urllib.error
import urllib.request

from dotenv import load_dotenv

from agent import AgentSession, TwiggyGenieAgent

PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")

API_BASE_URL = os.getenv("TWIGGY_API_BASE_URL", "http://127.0.0.1:8000").rstrip("/")


def _api_post(path: str, payload: dict) -> tuple[int, dict]:
    req = urllib.request.Request(
        f"{API_BASE_URL}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8")
        try:
            return exc.code, json.loads(body)
        except ValueError:
            return exc.code, {"detail": body}


def _authenticate_user() -> tuple[str, str]:
    """Register or log in via FastAPI and return (display_name, access_token)."""
    print("\n=== Twiggy Genie Sign In ===")
    mode = input("Do you want to (1) Log in or (2) Register? [1/2]: ").strip()

    if mode == "2":
        name = input("Name: ").strip()
        email = input("Email: ").strip()
        password = getpass.getpass("Password (min 8 chars, hidden): ")
        status, reg = _api_post(
            "/auth/register", {"name": name, "email": email, "password": password}
        )
        if status >= 400:
            raise RuntimeError(reg.get("detail", f"Registration failed (HTTP {status})"))
        print(f"Account created for {reg['name']} ({reg['email']}). Logging in...")
    else:
        email = input("Email: ").strip()
        password = getpass.getpass("Password (hidden): ")

    status, login = _api_post("/auth/login", {"email": email, "password": password})
    if status >= 400:
        raise RuntimeError(login.get("detail", f"Login failed (HTTP {status})"))

    return email, login["access_token"]


async def _run_cli() -> None:
    try:
        agent = TwiggyGenieAgent()
    except RuntimeError as exc:
        print(f"\nSetup required: {exc}")
        return

    try:
        display_email, user_token = _authenticate_user()
    except Exception as exc:
        print(f"\nAuthentication failed: {exc}")
        return

    session = AgentSession()
    print(f"\nSigned in as {display_email}. Model: {agent.model}")
    print("Type your food request, or type 'exit' to quit.\n")

    while True:
        try:
            user_message = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nGoodbye!")
            break

        if not user_message:
            continue
        if user_message.lower() in ("exit", "quit"):
            print("Goodbye!")
            break

        try:
            result = await agent.chat(session, user_message, user_token=user_token)
        except Exception as exc:
            print(f"\n[Error] {exc}\n")
            continue

        if result.tool_calls:
            print("\n[Tool Calls]")
            for call in result.tool_calls:
                tag = "BLOCKED" if call["blocked_by_guard"] else ("ERROR" if call["is_error"] else "OK")
                print(f"  - {call['tool']}({json.dumps(call['args'])}) [{tag}] -> {call['result_summary']}")

        print(f"\nGenie: {result.reply}\n")


if __name__ == "__main__":
    asyncio.run(_run_cli())

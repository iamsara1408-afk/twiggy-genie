# Twiggy Genie — Architecture

## 1. System Diagram

```mermaid
flowchart LR
    User["User Browser"] -->|HTTPS| FE["Frontend (Static HTML/CSS/JS)"]
    FE -->|REST + SSE| BE["Backend API (FastAPI + Genie)"]
    BE -->|SQLAlchemy / psycopg3| DB[("PostgreSQL (Supabase)")]
    BE -->|Gemini API| LLM["Google Gemini"]

    AI["External AI (ChatGPT / Claude)"] -->|Streamable HTTP + OAuth 2.1| MCP["MCP Server (mcp_server.py + mcp_oauth.py)"]
    MCP -->|Per-User Bearer JWT| BE
    MCP -->|OAuth Clients/Codes/Tokens| OAuthDB[("SQLite OAuth Store")]
```

---

## 2. Data Model

### PostgreSQL (`backend/database.py`)
- **`customers`**: `user_id` (PK), `name`, `email` (unique), `phone`, `password_hash` (`scrypt`), `created_at`
- **`addresses`**: `id` (PK), `user_id` (FK → `customers`), `label`, `line1`, `city`, `pincode`, `is_default`
- **`cart_items`**: `id` (PK), `user_id` (FK → `customers`), `dish_id`, `restaurant_id`, `quantity`
- **`orders`**: `order_id` (PK), `user_id` (FK → `customers`), `restaurant_id`, `items_json`, `subtotal`, `total`, `status`, `created_at`

### MCP OAuth Store (`backend/mcp_oauth.py`)
- **`oauth_clients`**: `client_id` (PK), `client_name`, `redirect_uris`, `created_at`
- **`oauth_codes`**: `code` (PK), `client_id`, `redirect_uri`, `code_challenge` (`S256`), `scope`, `user_email`, `backend_jwt`, `expires_at`
- **`oauth_tokens`**: `token_hash` (PK, SHA-256), `token_type` (`access`/`refresh`), `client_id`, `scope`, `user_email`, `backend_jwt`, `expires_at`, `revoked`

---

## 3. Key Design Decisions & Trade-offs

1. **3-Service Separation (Frontend / Backend API / MCP Server)**
   - *Decision:* Keep `mcp_server.py` as a standalone service rather than embedding it into `main.py`.
   - *Trade-off:* Adds one extra Render service to deploy, but isolates external AI traffic, keeps `main.py` untouched, and allows independent scaling.
2. **OAuth 2.1 Token Mapping vs. Direct Password Sharing**
   - *Decision:* `mcp_oauth.py` authenticates users via `POST /auth/login` during `/oauth/authorize` and issues scoped `tg_oauth_` tokens mapped to each user's backend JWT.
   - *Trade-off:* Requires a lightweight SQLite store (`/tmp/twiggy_mcp_oauth.db`) on the MCP service, but ensures external AI clients never see user passwords or raw backend JWTs.
3. **Stateless Streamable HTTP (`stateless_http=True`)**
   - *Decision:* Every `/mcp` request is stateless and authenticated per-request via `Authorization: Bearer <token>`.
   - *Trade-off:* No sticky-session requirement on Render, and zero risk of cross-user state leakage.
4. **Ordering Safety Guardrails**
   - *Decision:* `place_order` requires `confirmed=True`, and orders above ₹2,000 require `second_confirmed=True` enforced by both MCP and backend.

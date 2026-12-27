# Twiggy Genie 🍽️✨

**Twiggy Genie** is an AI-powered food ordering platform built with a 3-service architecture: a static web frontend, a FastAPI + PostgreSQL commerce backend with an integrated Genie assistant, and a standalone **OAuth 2.1–secured MCP (Model Context Protocol) server** for external AI assistants (**ChatGPT** and **Claude**).

---

## 🌐 Live Links

- **Backend API:** https://twiggy-genie-backend-service.onrender.com
- **MCP Server (Streamable HTTP):** https://twiggy-genie-mcp-kngs.onrender.com/mcp

---

## ✅ Feature Status

| Feature | Status | Notes |
| --- | --- | --- |
| User Registration & Login (`scrypt` + HS256 JWT) | ✅ Complete | Per-user auth, no shared tokens |
| Restaurant & Dish Search / Recommendations | ✅ Complete | Public catalog endpoints & MCP tools |
| Per-User Cart Management | ✅ Complete | Add, update, remove, clear |
| Order Preview & Placement | ✅ Complete | Explicit `confirmed=True` required; `second_confirmed=True` above ₹2,000 |
| Order History, Tracking & Cancellation | ✅ Complete | Strictly scoped to authenticated user |
| Delivery Address Management | ✅ Complete | Per-customer addresses with default flag |
| Built-in Genie Chat Assistant | ✅ Complete | SSE streaming via Gemini |
| External AI MCP Server (ChatGPT & Claude) | ✅ Complete | OAuth 2.1 + PKCE (`S256`) + Dynamic Client Registration |

---

## 🚀 Local Setup

### Prerequisites
- Python 3.12+
- PostgreSQL database (e.g. Supabase)

### 1. Install Dependencies
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the project root and fill in your values:
```bash
cp .env.example .env
```

### 3. Run the Backend API
```bash
cd backend
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Run the Standalone MCP Server
```bash
cd backend
TWIGGY_API_BASE_URL=http://127.0.0.1:8000 python mcp_server.py
```

### 5. Run the Frontend
Serve `frontend/` with any static file server (e.g., `python3 -m http.server 3000 --directory frontend`).

---

## 🧪 Test Logins

You can register a new account via the web UI or `POST /auth/register`, or use a test account:

- **Register endpoint:** `POST /auth/register` (`name`, `email`, `password` min 8 chars, optional `phone`)
- **Login endpoint:** `POST /auth/login` (`email`, `password`)
- **MCP OAuth Login:** Connect `https://twiggy-genie-mcp-kngs.onrender.com/mcp` in Claude or ChatGPT and sign in with any registered Twiggy Genie account.

---

## 🔌 Connect Twiggy Genie to External AI Assistants

Use the deployed MCP server URL below when connecting an AI assistant:

```text
https://twiggy-genie-mcp-kngs.onrender.com/mcp
```

### 1. ChatGPT

1. Open ChatGPT on the web and go to **Plugins**.
2. Select **+** → **Add custom MCP server**.
3. Enter **Twiggy Genie** as the name.
4. Paste the MCP server URL above as the server URL.
5. Complete the OAuth sign-in flow and log in with your Twiggy Genie account.
6. Create the connection, then enable/select Twiggy Genie in your chat.

Availability depends on your ChatGPT plan and workspace permissions. See the [official ChatGPT MCP connection guide](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

### 2. Claude

1. Open Claude and go to **Settings** → **Connectors**.
2. Select **Add custom connector** (or **Add** → **Custom** → **Web**, depending on the interface).
3. Enter **Twiggy Genie** as the connector name.
4. Paste the MCP server URL above.
5. Continue and complete the OAuth sign-in flow using your Twiggy Genie account.
6. In a chat, enable Twiggy Genie from the **+** menu → **Connectors**.

See the [official Claude remote MCP connector guide](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

### 3. Google Gemini

**Gemini Apps (web/mobile):** Gemini supports custom MCP apps through **Settings** → **Connected Apps** → **Add a custom app**. Paste the MCP server URL above and follow the authentication steps. However, Google's current custom-app availability is limited to users in the United States, so this option may not be available in other regions.

**Gemini CLI:** If you use Gemini CLI, add Twiggy Genie with:

```bash
gemini mcp add --transport http twiggy-genie https://twiggy-genie-mcp-kngs.onrender.com/mcp
```

Then restart Gemini CLI, complete any authentication prompt, and check the available MCP tools. See the [Gemini custom-app guide](https://support.google.com/gemini/answer/17209137) and [Gemini CLI MCP guide](https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md).

### Place an order from an AI assistant

After connecting, try a prompt such as:

> Find restaurants and dishes available on Twiggy Genie, show me the options, and help me add my choices to my cart.

To place an order, ask the assistant to show the order preview first. Review the items, total, and delivery details, then explicitly confirm the order when prompted. Orders are placed under your authenticated Twiggy Genie account; never share your password or OAuth tokens in chat.

---

## 🤖 AI Usage Log

- **Antigravity (AI Coding Assistant):** Used to inspect the existing 3-service codebase, design and implement OAuth 2.1 (`PKCE S256`, Dynamic Client Registration, `.well-known` metadata discovery, token exchange/revocation) in `backend/mcp_oauth.py`, wire per-request Bearer authentication middleware into `backend/mcp_server.py`, run local ASGI end-to-end tests, and draft documentation (`README.md`, `ARCHITECTURE.md`, `.env.example`).

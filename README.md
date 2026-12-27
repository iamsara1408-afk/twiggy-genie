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

## 🤖 AI Usage Log

- **Antigravity (AI Coding Assistant):** Used to inspect the existing 3-service codebase, design and implement OAuth 2.1 (`PKCE S256`, Dynamic Client Registration, `.well-known` metadata discovery, token exchange/revocation) in `backend/mcp_oauth.py`, wire per-request Bearer authentication middleware into `backend/mcp_server.py`, run local ASGI end-to-end tests, and draft documentation (`README.md`, `ARCHITECTURE.md`, `.env.example`).

# AI Copilot Studio

[![CI](https://github.com/Gagandeep254/ai-copilot-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Gagandeep254/ai-copilot-studio/actions/workflows/ci.yml)

**All-in-one AI assistant for developers & professionals.** Review and fix code, learn step by step with an AI mentor, write cold emails and simulate replies, generate LinkedIn posts, scaffold new projects, and track everything with history and analytics.

Runs **100% free**: the AI is a local open-source model served by [Ollama](https://ollama.com). No paid API keys needed.

## Screenshots

From the app running on my laptop (React frontend, FastAPI backend, MongoDB and `qwen2.5:1.5b` through Ollama), right after signing up and using two of the tools.

![Dashboard with recent activity and the analytics overview](docs/images/dashboard.png)

| Cold email generator with A/B variants | Analytics |
|---|---|
| ![Email simulator](docs/images/email.png) | ![Analytics](docs/images/analytics.png) |

## Features

| Module | What it does |
|---|---|
| **Coding Assistant** | Bug finder with severity and line numbers, code quality score (0-10), one-click code fixer, unit test generator, code explainer |
| **Mentor Mode** | Breaks a problem into steps, reveals hints on demand, starter code with TODOs, final solution, practice exercise, and a "ask your mentor" chat |
| **Email Simulator** | Cold email generator with two A/B variants, realistic reply simulator (positive / negative / neutral), success score, follow-up suggestions |
| **LinkedIn & Content** | LinkedIn posts, Twitter/X threads and newsletter drafts, improves your own drafts, hashtags and tips |
| **Project Builder** | Folder structure, real starter files, setup steps, download as ZIP |
| **Analytics Dashboard** | Requests over time, usage by module, average code quality, email success score, quality trend |
| **History & Timeline** | Saved history of everything, code evolution timeline, side-by-side version comparison (diff), restore old versions |
| **Authentication** | Sign up / log in with JWT, hashed passwords (bcrypt), per-user data and settings |

Extras: **Thinking mode** (shows the model's step-by-step reasoning), **personalised memory** (ChromaDB vector store remembers your past emails and posts to keep your voice consistent), dark mode.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Axios, Chart.js, Lucide icons
- **Backend:** FastAPI, Pydantic, PyMongo (async), PyJWT, bcrypt
- **AI:** Ollama (local LLM, OpenAI-compatible API). Groq free tier is supported as an optional cloud provider
- **Databases:** MongoDB (users, history, analytics) and ChromaDB (vector memory)

## Architecture

```
React + Tailwind  ──HTTP/JSON──▶  FastAPI  ──▶  Ollama (local LLM)
   (frontend)       JWT auth     (backend) ──▶  MongoDB   (users, history)
                                           ──▶  ChromaDB  (memory / context)
```

## Getting started

### 1. Requirements

- Python 3.11+
- Node.js 20+
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running on `localhost:27017`
- [Ollama](https://ollama.com/download) with a model pulled:

```bash
ollama pull qwen2.5:1.5b     # fast, works on 8 GB RAM laptops
# optional, better quality if you have 16 GB+ RAM:
ollama pull qwen3:4b
```

### 2. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env
# set a long random JWT_SECRET in .env
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173, create an account and start using the tools.

On Windows you can also double-click **`start.bat`** to start both.

## Configuration (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `LLM_PROVIDER` | `ollama` | `ollama` (local) or `groq` (free cloud tier) |
| `OLLAMA_MODEL` | `qwen2.5:1.5b` | Any model you pulled with Ollama |
| `GROQ_API_KEY` | | Only needed when `LLM_PROVIDER=groq` |
| `LLM_TIMEOUT` | `300` | Seconds to wait for one answer before giving up with a clear error |
| `LLM_MAX_TOKENS` | `2048` | Longest answer the model may write |
| `MONGO_URI` | `mongodb://localhost:27017` | MongoDB connection string |
| `JWT_SECRET` | | Secret used to sign login tokens. Use at least 32 random characters; if it is missing or a placeholder, the backend uses a random one for that run and logs a warning (everyone is logged out on restart) |

Each user can also choose a different installed model in **Settings**.

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | Create account / log in (returns JWT) |
| POST | `/api/coding/run` | `mode`: analyze, fix, tests, explain |
| POST | `/api/mentor/start`, `/api/mentor/ask` | Step-by-step lesson, follow-up questions |
| POST | `/api/email/generate`, `/api/email/simulate` | A/B cold emails, reply simulation |
| POST | `/api/content/generate` | LinkedIn / Twitter / email draft |
| POST | `/api/projects/generate` | Project scaffold; `GET /api/projects/{id}/download` for ZIP |
| GET | `/api/history`, `/api/history/thread/{id}` | History list, code version timeline |
| POST | `/api/history/compare` | Line-by-line diff of two versions |
| GET | `/api/analytics/summary` | Dashboard statistics |

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest -q          # 20 tests, no MongoDB or model needed
ruff check .
```

The tests cover password hashing, login tokens (including forged ones), the JWT secret check, the model client (JSON parsing, retries, the answer-length cap and timeouts), request validation, protected routes and the code diff. CI runs them on Python 3.11 to 3.13 and builds the frontend on every push.

Before publishing I also ran every feature end to end against a real MongoDB and `qwen2.5:1.5b` on Ollama: sign-up and login, all four coding modes, mentor, both email tools, a LinkedIn post, project generation with the ZIP download, history, the version timeline, compare, analytics and settings. All 23 checks passed; most AI answers took 6 to 60 seconds on a laptop CPU.

## Limitations

- With the small default model, answers are quick but not always right. In my run the code fixer returned the buggy code unchanged, and the cold email kept placeholders like `[Your Name]`. `qwen3:4b` or the Groq free tier gives noticeably better results.
- MongoDB must be running locally (or set `MONGO_URI` to a hosted one).

## License

[MIT](LICENSE)

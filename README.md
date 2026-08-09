# 🤖 Repository Copilot

Repository Copilot is an AI assistant for public Python GitHub repositories. It clones a repo, parses the code into semantic chunks, and answers questions about how the code works — grounded strictly in the actual source, so it describes what's really there instead of guessing.

> Runs on my own repo in the demo — works with any public Python repository.

🔗 **Live demo:** https://git-hub-repository-copilot-kd6w.vercel.app

<img width="100%" alt="Repository Copilot demo" src="https://github.com/user-attachments/assets/fe81a21f-7f83-4e5a-96c0-871e5c11e4a8" />

---

## ✨ Features

- Ask questions about any public Python repository in natural language
- Hybrid retrieval — semantic (vector) search combined with keyword (BM25) search, fused with Reciprocal Rank Fusion
- AST-based chunking that splits code along function, class, and method boundaries
- Grounded answers that refuse to invent APIs not present in the retrieved code
- Background indexing with live status, so large repos don't block the request
- Google & email sign-in, with private per-user chat history

---

## 🛠️ Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy
- **Retrieval:** Qdrant (vector search) + BM25, fused with RRF
- **AI:** Google Gemini (embeddings + generation)
- **Data & Auth:** PostgreSQL, Supabase Auth (Google OAuth)
- **Frontend:** React, TypeScript, Vite, TanStack Query
- **Deployment:** Render (backend), Vercel (frontend)

---

## 🧠 How It Works

**Indexing (when a repository is added)**
1. **Clone** the repository to disk
2. **Chunk** each file with Python's AST into functions, classes, and methods
3. **Embed** every chunk into a 768-dimensional vector
4. **Store** the vectors in a Qdrant collection unique to that repository

Indexing runs in the background — the clone request returns immediately and the client polls for status until the repo is ready.

**Answering a question**
1. **Rewrite** the question into a standalone query using recent chat context
2. **Retrieve** with hybrid search — vector + BM25, fused with RRF
3. **Expand** to functions the top chunks directly call
4. **Generate** an answer from the retrieved code, with instructions not to speculate

---

## 📁 Project Structure
```
├── app.py                        # FastAPI app — endpoints, auth, background indexing
├── backend.py                    # Orchestrates indexing and question-answering
├── chunker.py                    # AST-based code chunking
├── embeddings.py                 # Gemini embedding calls (batched)
├── vector_store.py               # Qdrant client + per-repo collections
├── auth.py                       # Supabase token verification
├── retrieval/                    # hybrid search, BM25, RRF, dependency expansion
├── llm/                          # provider layer + generation
├── database/                     # SQLAlchemy models and CRUD
└── repository-copilot-frontend/  # React + TypeScript frontend
```

---

## 🚀 Run Locally

**Backend**
```bash
pip install -r requirements.txt
# create a .env with DATABASE_URL, GEMINI_API_KEY, QDRANT_URL, etc.
uvicorn app:app --reload
```
API runs at `http://localhost:8000` (interactive docs at `/docs`).

**Frontend**
```bash
cd repository-copilot-frontend
npm install
# create a .env with VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run dev
```
App runs at `http://localhost:5173`.

---

## 💬 Try Asking

Once a Python repo is indexed:
- "What does this library do?"
- "How does the main class work?"
- "How does a query get executed?"

It answers from the retrieved code — and if something isn't in the code, it says so rather than making it up.

---

## ⚠️ Limitations

- **Python only** — chunking uses Python's AST, so non-Python repos produce no context to answer from
- **Free-tier quotas** — very large repositories can exhaust the daily embedding quota during indexing
- **No incremental re-indexing** — a repo indexed once doesn't pick up later commits without being re-added

---

## 🎯 Future Improvements

- Language-agnostic chunking with tree-sitter (support beyond Python)
- A persistent dependency graph in place of regex-based expansion
- Incremental re-indexing keyed on commit hash
- Streaming responses from the model

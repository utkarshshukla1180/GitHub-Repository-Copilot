# 🤖 Repository Copilot

Ask questions about any public Python GitHub repository in natural language. Paste a repository URL — it is cloned, parsed into semantic code chunks, embedded, and indexed — and then you can ask how the code works, what a function does, or how pieces fit together, and get answers grounded strictly in the retrieved source.

This is a **Retrieval-Augmented Generation (RAG)** system: rather than sending a whole repository to a language model, it retrieves only the code relevant to each question and asks the model to answer from that.

---

## 🔗 Live Demo

**https://git-hub-repository-copilot-3eth.vercel.app/#**

Sign in with **Google**, or use the demo account:

**Email:**

```
test@example.com
```

**Password:**

```bash
12345678
```

> The demo runs on free-tier infrastructure, so it is sized for small-to-medium Python repositories. If the backend has been idle it may take ~30–60 seconds to wake on the first request.

### A repository to try

Paste this in to see it work end to end (it is this project's own codebase):

```
https://github.com/utkarshshukla1180/GitHub-Repository-Copilot
```

Once it finishes indexing, try asking:

```
What does `app.py` do?
```

```
What does the `ask_question` function in backend.py do?
```

```
How does authentication work?
```

```
What happens when I clone a repository?
```

```
What does the chunker do?
```

Each answer is grounded strictly in the retrieved code — and if something isn't in the code, it says so rather than inventing it.

<img width="100%" alt="Repository Copilot demo" src="https://github.com/user-attachments/assets/fe81a21f-7f83-4e5a-96c0-871e5c11e4a8" />

---

## ✨ What It Does

- Clones a public GitHub repository and splits it into chunks along function, class, and method boundaries using Python's AST
- Embeds each chunk and stores it in a vector database, one collection per repository
- On each question, retrieves the most relevant chunks using a hybrid of semantic and keyword search, then expands to directly-referenced code
- Generates an answer constrained to the retrieved code, so it describes what is actually there rather than inventing plausible-sounding APIs
- Persists conversations per user, so chat history survives restarts and is private to each account

---

## 🧠 How It Works

### Indexing (when a repository is added)

1. **Clone** — the repository is cloned to local disk.
2. **Chunk** — each source file is parsed with Python's `ast` module and split into standalone functions, async functions, classes, and individual methods. Each chunk keeps its name, type, file path, and exact source.
3. **Embed** — every chunk is sent to the embedding API and turned into a 768-dimensional vector that captures its meaning. Chunks are embedded in batches to stay within API limits.
4. **Store** — the vectors are written to the repository's own collection in the vector store.

Indexing a real repository takes minutes, which is longer than a web request is allowed to run on most hosts. So the request that starts it returns immediately, indexing continues in the background, and the client polls a status endpoint until the repository is ready.

### Answering a question

1. **Rewrite** — the question is rewritten into a standalone query using recent conversation context, so follow-ups like "what does it call?" resolve correctly.
2. **Hybrid retrieval** — the query runs through two searches at once:
   - **Semantic search** finds chunks whose meaning matches the question, even when the wording differs.
   - **Keyword search (BM25)** finds chunks that share exact identifiers — function names, file names.

   The two ranked lists are merged with **Reciprocal Rank Fusion**, which rewards chunks that both methods agree on.

3. **Dependency expansion** — for the top chunks, functions they call are pulled in too, so an explanation can reference code the retrieved function depends on.
4. **Generate** — the retrieved code is assembled into context and sent to the language model with instructions to answer only from that code and never speculate about anything not shown.

Every question costs two model calls: one to rewrite, one to answer.

---

## 🏗️ Architecture

```
React frontend  ──►  FastAPI backend  ──►  Vector store (per-repo collections)
   (auth, chat)         (orchestration)  ──►  Language + embedding API
        |                     |
        +---- auth token -----+--►  PostgreSQL (repos, chats, messages)
```

Every external service is hosted, so the backend itself is **stateless** apart from short-lived caches. It can restart or run as multiple instances without losing anything — conversations live in Postgres, vectors live in the vector store.

### Key design decisions

- **One vector collection per repository.** A shared collection would let one repository's code surface in another's answers. Separate collections keep retrieval isolated.
- **Repositories are shared, conversations are private.** Repositories are public GitHub projects, so indexing one serves every user and avoids re-embedding the same code. Chats carry an owner and are only ever read back for that owner.
- **The vector store is the source of truth for code.** Chunks are read back out of it at query time rather than held in server memory, so a restart never requires re-cloning.
- **Answers are constrained to retrieved code.** The generation prompt forbids speculation and external examples, so the assistant states what is and isn't present rather than guessing.

---

## 🛠️ Tech Stack

| Layer           | Tools                                                            |
| --------------- | ---------------------------------------------------------------- |
| **Backend**     | Python, FastAPI, SQLAlchemy                                      |
| **Retrieval**   | Qdrant (vector search) + BM25, fused with Reciprocal Rank Fusion |
| **AI**          | Google Gemini (embeddings + generation)                          |
| **Data & Auth** | PostgreSQL, Supabase Auth (email/password + Google OAuth)        |
| **Frontend**    | React, TypeScript, Vite, TanStack Query                          |
| **Deployment**  | Render (backend), Vercel (frontend)                              |

---

## 🚀 Running Locally

### Prerequisites

- Python 3.11+
- Node.js 18+
- `git` on your PATH (the app shells out to it to clone repositories)
- Accounts for the vector store (Qdrant), database/auth provider (Supabase), and the AI API (Gemini)

### Backend

```bash
pip install -r requirements.txt
```

Create a `.env` in the project root:

```
DATABASE_URL=postgresql+psycopg://...
LLM_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-flash-latest
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIM=768
QDRANT_URL=...
QDRANT_API_KEY=...
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
ALLOWED_ORIGINS=http://localhost:5173
```

```bash
uvicorn app:app --reload
```

The API serves at `http://localhost:8000`, with interactive docs at `/docs`.

### Frontend

```bash
cd repository-copilot-frontend
npm install
```

Create a `.env` in the frontend folder:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

```bash
npm run dev
```

The app serves at `http://localhost:5173`.

---

## 📡 Endpoints

| Method | Path                        | Purpose                                          |
| ------ | --------------------------- | ------------------------------------------------ |
| `POST` | `/clone`                    | Start indexing a repository; returns immediately |
| `GET`  | `/repositories/{id}/status` | Poll indexing progress                           |
| `POST` | `/chat`                     | Ask a question about a repository                |
| `GET`  | `/chats/{id}/messages`      | Load a conversation transcript                   |
| `GET`  | `/sessions`                 | List the signed-in user's chats                  |
| `GET`  | `/health`                   | Liveness check                                   |

All except `/health` require a valid auth token.

---

## ⚠️ Limitations

- **Python only.** Chunking uses Python's AST, so non-Python repositories index to nothing and produce no context to answer from. Extending to other languages would mean a language-agnostic parser such as tree-sitter.
- **Free-tier quotas.** Large repositories can exhaust the daily embedding quota during indexing.
- **Module-level code isn't chunked.** Imports and top-level constants live outside functions and classes, so questions about them can't be answered from retrieval.
- **No incremental re-indexing.** A repository indexed once doesn't pick up later commits without being re-added.

---

## 🎯 Possible Next Steps

- Language-agnostic chunking with tree-sitter
- A persistent dependency graph in place of regex-based expansion
- Incremental re-indexing keyed on commit hash
- Streaming responses from the model

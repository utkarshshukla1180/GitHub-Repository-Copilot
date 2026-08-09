# Slim keeps the image small. Nothing here needs a compiler now that the
# local embedding model (and torch with it) is gone — embeddings come from
# the Gemini API instead.
FROM python:3.13-slim

# git is a runtime dependency, not a build one: clone_repo.py uses GitPython,
# which shells out to the actual git binary. Slim images don't include it, so
# without this every /clone fails in production while working fine locally.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first so this layer is cached and dependencies are only
# reinstalled when requirements.txt actually changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Repositories are cloned to disk during indexing. This is ephemeral storage —
# it's wiped on restart, which is fine: an already-indexed repository skips
# cloning entirely and reads its chunks from Qdrant.
RUN mkdir -p repos

# Render (and most platforms) assign a port via $PORT rather than letting the
# app choose. Binding 0.0.0.0 is required — 127.0.0.1 would only accept
# connections from inside the container.
ENV PORT=8000
EXPOSE 8000

CMD uvicorn app:app --host 0.0.0.0 --port $PORT
import os

from clone_repo import clone_repository
from read_files import get_source_files, read_file
from chunker import extract_chunks
from embeddings import get_embedding, get_embeddings_batch
from llm.generate import generate_answer
from retrieval.hybrid import hybrid_search
from retrieval.dependency import get_dependencies
from llm.rewrite import rewrite_question

from qdrant_client.models import PointStruct

from vector_store import (
    client,
    ensure_collection,
    collection_point_count,
)
import chunk_store
import repo_graph


def _relative_paths(files, repo_path):
    """Paths inside the repository, e.g. 'src/app.py', for storing on its row."""
    return repo_graph.relative_source_files(files, os.path.basename(repo_path))


def list_source_files(url):
    """
    Every source file in a repository, as paths inside it.

    Clones the repository if it is not already on disk. Used to fill in the
    list for repositories indexed before it was recorded.
    """
    repo_path = clone_repository(url)
    return _relative_paths(get_source_files(repo_path), repo_path)


def index_repository(url, collection_name):
    """
    Clone, chunk, and embed a repository into its OWN Qdrant collection.

    Returns (chunk_count, source_files). Chunks themselves are not handed
    back — Qdrant is the source of truth, and retrieval reads from it via
    chunk_store. source_files lists every source file, chunked or not, for
    the repository map; it is None when indexing was skipped.

    Cloning and chunking are skipped entirely when the collection is already
    populated, so re-opening an indexed repository does no filesystem work.
    """
    ensure_collection(collection_name)

    existing = collection_point_count(collection_name)
    if existing > 0:
        print(f"{collection_name} already indexed - skipping")
        return existing, None

    all_chunks = []

    repo_path = clone_repository(url)
    files = get_source_files(repo_path)

    for file in files:
        content = read_file(file)
        chunks = extract_chunks(content, file)
        all_chunks.extend(chunks)

    print(f"Indexing {len(all_chunks)} chunks into {collection_name}")

    # Build every input first, then embed in batches. One request per chunk
    # burned free-tier quota fast; batching cuts a 449-chunk repo from 449
    # requests to about 5.
    texts = [
        f"""
        File: {chunk['file']}
        Name: {chunk['name']}
        Type: {chunk['type']}

        Code:
        {chunk['code']}
        """
        for chunk in all_chunks
    ]

    embeddings = get_embeddings_batch(texts, task_type="RETRIEVAL_DOCUMENT")

    points = [
        PointStruct(
            id=i + 1,
            vector=embedding,
            payload={
                "name": chunk["name"],
                "type": chunk["type"],
                "file": chunk["file"],
                "code": chunk["code"],
            },
        )
        for i, (chunk, embedding) in enumerate(zip(all_chunks, embeddings))
    ]

    # Upsert in batches rather than one round-trip per point. Kept modest
    # because each point carries a 768-dim vector plus the full source code,
    # and the cluster may be in a distant region — oversized payloads time out.
    upsert_batch = int(os.getenv("QDRANT_UPSERT_BATCH", "64"))

    for start in range(0, len(points), upsert_batch):
        window = points[start:start + upsert_batch]
        client.upsert(collection_name=collection_name, points=window)
        print(f"Upserted {min(start + upsert_batch, len(points))}/{len(points)}")

    # Drop any cache built before this collection was populated.
    chunk_store.invalidate(collection_name)
    repo_graph.invalidate(collection_name)

    return len(all_chunks), _relative_paths(files, repo_path)


def ask_question(query, chat_history, collection_name):

    rewritten_query = rewrite_question(query, chat_history)

    print(f"\nRewritten Query: {rewritten_query}")

    rrf_results = hybrid_search(rewritten_query, collection_name)

    merged = []

    for item in rrf_results[:5]:
        merged.append(item["chunk"])

    dependency_chunks = get_dependencies(merged, collection_name)

    merged.extend(dependency_chunks)

    unique = {}

    for chunk in merged:
        key = chunk["file"] + chunk["name"]
        unique[key] = chunk

    merged = list(unique.values())

    context = ""

    for chunk in merged:
        context += f"""
        FILE: {chunk["file"]}
        TYPE: {chunk["type"]}
        NAME: {chunk["name"]}

        CODE:
        {chunk["code"]}

        ====================================
        """

    history_text = ""

    for item in chat_history[-5:]:
        history_text += f"""
        Previous User Question:
        {item["question"]}

        Relevant Functions:
        {", ".join(item["functions"])}

        ------------------------------------
        """

    prompt = f"""
        You are a repository code assistant.Explain the code what it is doing and how while keeping the answer related to question

        Answer ONLY using the retrieved code.
        If a function name is not present in the retrieved code,
        do not mention it.

        Do not speculate about behavior.

        Do not add examples.

        Do not add unknown behavior sections.

        Only describe functions, classes, and flows that appear
        in the retrieved code.
            Rules:
            - Prefer information from the retrieved code.
            - Mention exact function and class names.
            - Explain the flow between functions when possible.
            - If a function calls another function whose implementation is not shown,
            explain what can be inferred from the call.
            - Do not invent code that is not present.
            - If part of the behavior is missing, clearly state what is known and what is unknown.
            - Do not use external examples.
            - Do not generate sample code.

        Conversation History:
        Use this only to resolve references like "it", "this", "that", or "the function".

    {history_text}
        -------------------------------------------

        Current Retrieved Code:
    {context}
        -------------------------------------------

        current Question:
    {query}
        """

    print("Context length:", len(context))
    print("Prompt length:", len(prompt))

    answer = generate_answer(prompt)

    return answer
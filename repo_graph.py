"""
A file-level map of a repository: its folders, its files, and which files
call code defined in which other files.

Built from the chunks already stored for the repository, so it needs no
second pass over the source. Connections are a heuristic: a file is linked
to another when its code calls a function or class that the other file
defines. Names defined in many files (``get``, ``run``, ``__init__``) are too
ambiguous to say which file is meant, so they are left out.
"""

import os
import re
from collections import defaultdict
from typing import Dict, Iterable, List, Optional

from read_files import get_source_files

CALL_RE = re.compile(r"(?<![\w])(\w+)\s*\(")

# A name defined in more files than this says nothing about which one is used.
MAX_DEFINITIONS = 2

# Python keywords and builtins that look like calls but never refer to repo code.
NOT_CALLS = {
    "if", "elif", "while", "for", "return", "yield", "await", "assert", "not",
    "and", "or", "in", "is", "lambda", "with", "except", "print", "len", "str",
    "int", "float", "bool", "list", "dict", "set", "tuple", "range", "super",
    "isinstance", "issubclass", "getattr", "setattr", "hasattr", "type", "open",
    "enumerate", "zip", "map", "filter", "sorted", "min", "max", "sum", "any",
    "all", "repr", "iter", "next", "id", "object", "format", "def", "class",
}


def normalise_path(path: str, repo_name: str) -> str:
    """'repos\\flask\\src\\app.py' -> 'src/app.py' (path inside the repository)."""
    parts = [p for p in path.replace("\\", "/").split("/") if p and p != "."]
    if len(parts) >= 2 and parts[0] == "repos" and parts[1] == repo_name:
        parts = parts[2:]
    return "/".join(parts)


def folder_of(path: str) -> str:
    """Folder that holds a file; '' is the repository root."""
    return path.rsplit("/", 1)[0] if "/" in path else ""


def build_graph(chunks: Iterable[dict], repo_name: str, extra_files: Iterable[str] = ()) -> dict:
    symbols: Dict[str, List[str]] = defaultdict(list)   # file -> names it defines
    code: Dict[str, List[str]] = defaultdict(list)      # file -> its code
    defined_in: Dict[str, set] = defaultdict(set)       # name -> files defining it

    for chunk in chunks:
        raw = chunk.get("file")
        if not raw:
            continue
        path = normalise_path(raw, repo_name)
        name = chunk.get("name")
        if name:
            # Methods are listed as Class.method; they're still called by bare name.
            label = f'{chunk["class"]}.{name}' if chunk.get("class") else name
            symbols[path].append(label)
            if not name.startswith("__"):
                defined_in[name].add(path)
        code[path].append(chunk.get("code") or "")

    files = set(symbols) | set(code)
    for extra in extra_files:
        files.add(normalise_path(extra, repo_name))

    edges: Dict[tuple, set] = defaultdict(set)
    for source, blocks in code.items():
        called = set(CALL_RE.findall("\n".join(blocks)))
        for name in called - NOT_CALLS:
            targets = defined_in.get(name)
            if not targets or len(targets) > MAX_DEFINITIONS:
                continue
            for target in targets:
                if target != source:
                    edges[(source, target)].add(name)

    folder_counts: Dict[str, int] = defaultdict(int)
    for path in files:
        folder_counts[folder_of(path)] += 1

    return {
        "repo_name": repo_name,
        "folders": [
            {"path": folder, "file_count": count}
            for folder, count in sorted(folder_counts.items())
        ],
        "files": [
            {
                "path": path,
                "folder": folder_of(path),
                "symbols": sorted(set(symbols.get(path, []))),
            }
            for path in sorted(files)
        ],
        "edges": [
            {"source": source, "target": target, "names": sorted(names)}
            for (source, target), names in sorted(edges.items())
        ],
    }


def relative_source_files(files: Iterable[str], repo_name: str) -> List[str]:
    """Clone paths ('repos/flask/src/app.py') as paths inside the repository."""
    return sorted({normalise_path(f, repo_name) for f in files})


def local_source_files(repo_name: str) -> List[str]:
    """Source files from the local clone, if it is still on disk."""
    root = os.path.join("repos", repo_name)
    return get_source_files(root) if os.path.isdir(root) else []


_graph_cache: Dict[str, dict] = {}


def repository_graph(
    collection_name: str,
    repo_name: str,
    source_files: Optional[List[str]] = None,
    chunks: Optional[List[dict]] = None,
) -> dict:
    """
    The map for one repository. source_files is the list stored at indexing
    time; without it, files that hold no functions or classes only appear if
    the clone happens to still be on disk.
    """
    cached = _graph_cache.get(collection_name)
    if cached is not None:
        return cached
    if chunks is None:
        from chunk_store import load_chunks
        chunks = load_chunks(collection_name)
    extra = source_files if source_files is not None else local_source_files(repo_name)
    graph = build_graph(chunks, repo_name, extra)
    _graph_cache[collection_name] = graph
    return graph


def invalidate(collection_name: str) -> None:
    _graph_cache.pop(collection_name, None)

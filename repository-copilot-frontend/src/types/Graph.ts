/** File-level map of a repository, from GET /chats/{id}/graph. */
export interface RepoGraph {
  repo_name: string
  /** '' is the repository root. */
  folders: { path: string; file_count: number }[]
  files: { path: string; folder: string; symbols: string[] }[]
  /** `source` calls code that `target` defines; `names` are what it calls. */
  edges: { source: string; target: string; names: string[] }[]
}

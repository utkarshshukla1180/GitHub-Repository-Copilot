import { memo, useCallback, useMemo, useState } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/style.css'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, FileCode2, Folder, FolderOpen } from 'lucide-react'
import { fetchRepoGraph } from '@/services/api'
import type { RepoGraph } from '@/types/Graph'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Layout. Folders sit in fixed columns so opening one only pushes the folders
// below it down; nothing jumps sideways.
// ---------------------------------------------------------------------------
const FOLDER_W = 224
const HEADER_H = 40
const FILE_H = 28
const FILE_GAP = 4
const PAD = 8
const COL_GAP = 72
const ROW_GAP = 16

const MAX_BRACKET = 80
// Room on the left for the brackets drawn between folders in one column.
const FIT_PADDING = {
  top: '24px',
  bottom: '24px',
  right: '24px',
  left: `${MAX_BRACKET + 24}px`,
} as const

const OUT_COLOR = '#82C8C8' // accent-fg: files the selected file calls into
const IN_COLOR = '#A4A9A5' // fg-muted: files that call into the selected file

type FolderData = {
  label: string
  parent: string
  count: number
  expanded: boolean
  dimmed: boolean
}
type FileData = {
  label: string
  path: string
  role: 'selected' | 'uses' | 'usedBy' | 'both' | 'idle'
  dimmed: boolean
}
type FolderNode = Node<FolderData, 'folder'>
type FileNode = Node<FileData, 'file'>

const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1)

function folderHeight(fileCount: number, expanded: boolean) {
  return expanded ? HEADER_H + fileCount * (FILE_H + FILE_GAP) - FILE_GAP + PAD : HEADER_H
}

const hiddenHandle = '!h-1 !w-1 !min-w-0 !min-h-0 !border-0 !bg-transparent'

/** Edges pick a side per pair: arcs on the left within a column, straight across between columns. */
function Handles() {
  return (
    <>
      <Handle id="l-t" type="target" position={Position.Left} className={hiddenHandle} />
      <Handle id="l-s" type="source" position={Position.Left} className={hiddenHandle} />
      <Handle id="r-t" type="target" position={Position.Right} className={hiddenHandle} />
      <Handle id="r-s" type="source" position={Position.Right} className={hiddenHandle} />
    </>
  )
}

function route(fromCol: number, toCol: number, dy: number): Partial<Edge> {
  if (fromCol === toCol) {
    // A bracket out to the left whose depth grows with distance, so
    // longer links wrap around shorter ones.
    return {
      sourceHandle: 'l-s',
      targetHandle: 'l-t',
      type: 'smoothstep',
      pathOptions: {
        offset: Math.min(14 + Math.abs(dy) * 0.18, MAX_BRACKET),
        borderRadius: 10,
      },
    } as Partial<Edge>
  }
  return fromCol < toCol
    ? { sourceHandle: 'r-s', targetHandle: 'l-t' }
    : { sourceHandle: 'l-s', targetHandle: 'r-t' }
}

const FolderNodeView = memo(function FolderNodeView({ data }: NodeProps<FolderNode>) {
  const Icon = data.expanded ? FolderOpen : Folder
  return (
    <div
      className={cn(
        'h-full w-full rounded-lg border bg-surface transition-opacity',
        data.expanded ? 'border-line-strong' : 'border-line hover:border-line-strong',
        data.dimmed && 'opacity-40'
      )}
    >
      <Handles />
      <div className="flex h-10 cursor-pointer items-center gap-2 px-3">
        <ChevronRight
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-fg-subtle transition-transform',
            data.expanded && 'rotate-90'
          )}
        />
        <Icon className="h-3.5 w-3.5 shrink-0 text-accent-fg" />
        <span
          className="min-w-0 flex-1 truncate font-mono text-xs"
          title={data.parent + data.label}
        >
          {data.parent && <span className="text-fg-subtle">{data.parent}</span>}
          <span className="text-fg">{data.label}</span>
        </span>
        <span className="shrink-0 text-2xs tabular-nums text-fg-subtle">{data.count}</span>
      </div>
    </div>
  )
})

const FileNodeView = memo(function FileNodeView({ data }: NodeProps<FileNode>) {
  return (
    <div
      title={data.path}
      className={cn(
        'flex h-full w-full cursor-pointer items-center gap-2 rounded-md border px-2 font-mono text-xs transition-[opacity,background-color,border-color]',
        data.role === 'selected' && 'border-accent-fg bg-accent-wash text-fg',
        (data.role === 'uses' || data.role === 'both') && 'border-accent-fg/50 bg-raised text-fg',
        data.role === 'usedBy' && 'border-fg-muted/50 bg-raised text-fg',
        data.role === 'idle' &&
          'border-transparent bg-raised/60 text-fg-muted hover:bg-raised hover:text-fg',
        data.dimmed && 'opacity-35'
      )}
    >
      <Handles />
      <FileCode2
        className={cn(
          'h-3.5 w-3.5 shrink-0',
          data.role === 'idle' ? 'text-fg-subtle' : 'text-accent-fg'
        )}
      />
      <span className="min-w-0 truncate">{data.label}</span>
    </div>
  )
})

const nodeTypes = { folder: FolderNodeView, file: FileNodeView }

// ---------------------------------------------------------------------------

interface Selection {
  path: string
  uses: Map<string, string[]> // target -> names called
  usedBy: Map<string, string[]> // source -> names called
}

function selectionFor(graph: RepoGraph, path: string | null): Selection | null {
  if (!path) return null
  const uses = new Map<string, string[]>()
  const usedBy = new Map<string, string[]>()
  for (const e of graph.edges) {
    if (e.source === path) uses.set(e.target, e.names)
    if (e.target === path) usedBy.set(e.source, e.names)
  }
  return { path, uses, usedBy }
}

function buildFlow(
  graph: RepoGraph,
  expanded: Set<string>,
  selection: Selection | null
): { nodes: Node[]; edges: Edge[] } {
  const filesByFolder = new Map<string, string[]>()
  for (const f of graph.files) {
    const list = filesByFolder.get(f.folder) ?? []
    list.push(f.path)
    filesByFolder.set(f.folder, list)
  }
  const folderOf = new Map(graph.files.map((f) => [f.path, f.folder]))

  const involved = new Set<string>()
  if (selection) {
    involved.add(selection.path)
    selection.uses.forEach((_, p) => involved.add(p))
    selection.usedBy.forEach((_, p) => involved.add(p))
  }
  const involvedFolders = new Set([...involved].map((p) => folderOf.get(p) ?? ''))

  const columns = Math.max(1, Math.round(Math.sqrt(graph.folders.length / 2)))
  const columnY = new Array(columns).fill(0)
  const nodes: Node[] = []
  const columnOf = new Map(graph.folders.map((f, i) => [f.path, i % columns]))
  const col = (filePath: string) => columnOf.get(folderOf.get(filePath) ?? '') ?? 0
  const midY = new Map<string, number>() // node id -> vertical centre, for edge routing
  const dy = (a: string, b: string) => (midY.get(b) ?? 0) - (midY.get(a) ?? 0)

  graph.folders.forEach((folder, i) => {
    const col = i % columns
    const files = filesByFolder.get(folder.path) ?? []
    const isOpen = expanded.has(folder.path)
    const height = folderHeight(files.length, isOpen)
    const slash = folder.path.lastIndexOf('/')
    const id = `folder:${folder.path}`

    nodes.push({
      id,
      type: 'folder',
      position: { x: col * (FOLDER_W + COL_GAP), y: columnY[col] },
      width: FOLDER_W,
      height,
      data: {
        label: folder.path === '' ? `${graph.repo_name} (root)` : folder.path.slice(slash + 1),
        parent: slash >= 0 ? folder.path.slice(0, slash + 1) : '',
        count: folder.file_count,
        expanded: isOpen,
        dimmed: !!selection && !involvedFolders.has(folder.path),
      },
    } satisfies FolderNode)
    midY.set(id, columnY[col] + HEADER_H / 2)
    columnY[col] += height + ROW_GAP

    if (!isOpen) return
    const top = midY.get(id)! - HEADER_H / 2
    files.forEach((path, j) => {
      midY.set(`file:${path}`, top + HEADER_H + j * (FILE_H + FILE_GAP) + FILE_H / 2)
      let role: FileData['role'] = 'idle'
      if (selection) {
        if (path === selection.path) role = 'selected'
        else if (selection.uses.has(path) && selection.usedBy.has(path)) role = 'both'
        else if (selection.uses.has(path)) role = 'uses'
        else if (selection.usedBy.has(path)) role = 'usedBy'
      }
      nodes.push({
        id: `file:${path}`,
        type: 'file',
        parentId: id,
        extent: 'parent',
        position: { x: PAD, y: HEADER_H + j * (FILE_H + FILE_GAP) },
        width: FOLDER_W - PAD * 2,
        height: FILE_H,
        data: {
          label: basename(path),
          path,
          role,
          dimmed: !!selection && role === 'idle',
        },
      } satisfies FileNode)
    })
  })

  const edges: Edge[] = []
  if (selection) {
    // Only the selected file's connections, so the picture answers one question.
    selection.uses.forEach((names, target) =>
      edges.push({
        id: `out:${target}`,
        source: `file:${selection.path}`,
        target: `file:${target}`,
        ...route(col(selection.path), col(target), dy(`file:${selection.path}`, `file:${target}`)),
        style: { stroke: OUT_COLOR, strokeWidth: 1.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: OUT_COLOR,
          width: 16,
          height: 16,
        },
        ariaLabel: `${selection.path} calls ${names.join(', ')} in ${target}`,
      })
    )
    selection.usedBy.forEach((names, source) => {
      if (selection.uses.has(source)) return // already drawn the other way
      edges.push({
        id: `in:${source}`,
        source: `file:${source}`,
        target: `file:${selection.path}`,
        ...route(col(source), col(selection.path), dy(`file:${source}`, `file:${selection.path}`)),
        style: { stroke: IN_COLOR, strokeWidth: 1.25, strokeDasharray: '4 3' },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: IN_COLOR,
          width: 16,
          height: 16,
        },
        ariaLabel: `${source} calls ${names.join(', ')} in ${selection.path}`,
      })
    })
  } else {
    // Overview: one faint line per pair of folders that call into each other.
    const pairs = new Map<string, number>()
    for (const e of graph.edges) {
      const a = folderOf.get(e.source) ?? ''
      const b = folderOf.get(e.target) ?? ''
      if (a === b) continue
      const key = `${a}\u0000${b}`
      pairs.set(key, (pairs.get(key) ?? 0) + 1)
    }
    pairs.forEach((count, key) => {
      const [a, b] = key.split('\u0000')
      edges.push({
        id: `folders:${key}`,
        source: `folder:${a}`,
        target: `folder:${b}`,
        ...route(columnOf.get(a) ?? 0, columnOf.get(b) ?? 0, dy(`folder:${a}`, `folder:${b}`)),
        style: { stroke: '#4A504E', strokeWidth: Math.min(1 + count / 3, 3) },
      })
    })
  }

  return { nodes, edges }
}

// ---------------------------------------------------------------------------

function MapCanvas({ graph }: { graph: RepoGraph }) {
  const [expanded, setExpanded] = useState<Set<string>>(() =>
    // A repository with one folder opens straight onto its files.
    graph.folders.length === 1 ? new Set([graph.folders[0].path]) : new Set()
  )
  const [selectedPath, setSelectedPath] = useState<string | null>(null)

  const selection = useMemo(() => selectionFor(graph, selectedPath), [graph, selectedPath])
  const { nodes, edges } = useMemo(
    () => buildFlow(graph, expanded, selection),
    [graph, expanded, selection]
  )
  const folderOf = useMemo(() => new Map(graph.files.map((f) => [f.path, f.folder])), [graph])

  const selectFile = useCallback(
    (path: string | null) => {
      setSelectedPath(path)
      if (!path) return
      // Open every folder the connections lead into, so they can be drawn.
      const sel = selectionFor(graph, path)!
      const needed = [path, ...sel.uses.keys(), ...sel.usedBy.keys()].map(
        (p) => folderOf.get(p) ?? ''
      )
      setExpanded((prev) => {
        if (needed.every((f) => prev.has(f))) return prev
        return new Set([...prev, ...needed])
      })
    },
    [graph, folderOf]
  )

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.type === 'file') {
        const path = (node.data as FileData).path
        selectFile(selectedPath === path ? null : path)
        return
      }
      const folder = node.id.slice('folder:'.length)
      const closing = expanded.has(folder)
      if (closing && selectedPath && (folderOf.get(selectedPath) ?? '') === folder) {
        setSelectedPath(null)
      }
      setExpanded((prev) => {
        const next = new Set(prev)
        if (closing) next.delete(folder)
        else next.add(folder)
        return next
      })
    },
    [selectFile, selectedPath, folderOf, expanded]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          onPaneClick={() => setSelectedPath(null)}
          nodesDraggable={false}
          zoomOnDoubleClick={false}
          nodesConnectable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: FIT_PADDING, maxZoom: 1 }}
          minZoom={0.1}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          className="repo-map"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#2A2F2D" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>
      <SelectionDetails selection={selection} onSelect={selectFile} />
    </div>
  )
}

function ConnectionList({
  title,
  color,
  entries,
  onSelect,
}: {
  title: string
  color: string
  entries: [string, string[]][]
  onSelect: (path: string) => void
}) {
  if (entries.length === 0) return null
  return (
    <div>
      <h4 className="mb-1 flex items-center gap-2 text-2xs text-fg-subtle">
        <span aria-hidden className="h-px w-3" style={{ background: color }} />
        {title} {entries.length}
      </h4>
      <ul className="flex flex-col">
        {entries.map(([path, names]) => (
          <li key={path}>
            <button
              onClick={() => onSelect(path)}
              title={path}
              className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-baseline gap-2 rounded px-1.5 py-1 text-left hover:bg-surface"
            >
              <span className="min-w-0 shrink truncate font-mono text-xs text-fg">{path}</span>
              <span className="min-w-0 flex-1 truncate text-right font-mono text-2xs text-fg-subtle">
                {names.slice(0, 2).join(', ')}
                {names.length > 2 && ` +${names.length - 2}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SelectionDetails({
  selection,
  onSelect,
}: {
  selection: Selection | null
  onSelect: (path: string) => void
}) {
  // A fixed height, whatever it shows, so the canvas above never resizes
  // and the framing of the selection stays right.
  const frame = 'h-[34%] shrink-0 overflow-y-auto scrollbar-thin border-t px-4 py-3'

  if (!selection) {
    return (
      <div className={frame}>
        <p className="text-xs leading-relaxed text-fg-subtle">
          Open a folder to see its files. Select a file to see which files it calls and which call
          it.
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-2xs text-fg-subtle">
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-px w-5" style={{ background: OUT_COLOR }} />
            Calls into
          </li>
          <li className="flex items-center gap-2">
            <span
              aria-hidden
              className="h-0 w-5 border-t border-dashed"
              style={{ borderColor: IN_COLOR }}
            />
            Called from
          </li>
        </ul>
      </div>
    )
  }
  const uses = [...selection.uses.entries()]
  const usedBy = [...selection.usedBy.entries()]
  const isPython = selection.path.endsWith('.py')

  return (
    <div className={frame}>
      <p className="mb-2 break-all font-mono text-xs text-fg">{selection.path}</p>
      {uses.length === 0 && usedBy.length === 0 ? (
        <p className="text-xs leading-relaxed text-fg-subtle">
          {isPython
            ? 'No calls to or from other files were found.'
            : 'Connections are only traced for Python files.'}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <ConnectionList title="Calls into" color={OUT_COLOR} entries={uses} onSelect={onSelect} />
          <ConnectionList
            title="Called from"
            color={IN_COLOR}
            entries={usedBy}
            onSelect={onSelect}
          />
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

export function RepoMap({ chatId }: { chatId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['repo-graph', chatId],
    queryFn: () => fetchRepoGraph(chatId),
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-fg-subtle" role="status">
        Mapping the repository…
      </div>
    )
  }
  if (error || !data) {
    return (
      <p role="alert" className="px-5 py-4 text-xs leading-relaxed text-err">
        {(error as Error)?.message || 'The repository map could not be loaded.'}
      </p>
    )
  }
  if (data.files.length === 0) {
    return (
      <p className="px-5 py-4 text-xs leading-relaxed text-fg-subtle">
        No source files were found in this repository.
      </p>
    )
  }

  return (
    <ReactFlowProvider>
      <MapCanvas graph={data} />
    </ReactFlowProvider>
  )
}

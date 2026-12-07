import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface Options {
  storageKey: string
  defaultWidth: number
  min: number
  max: number
  /** Releasing the drag narrower than this calls onCollapse instead of resizing. */
  collapseBelow?: number
  onCollapse?: () => void
}

/**
 * Width for a panel whose right edge can be dragged. The width is kept in
 * localStorage so it survives a reload.
 */
export function useResizableWidth({
  storageKey,
  defaultWidth,
  min,
  max,
  collapseBelow,
  onCollapse,
}: Options) {
  const clamp = useCallback((w: number) => Math.min(max, Math.max(min, Math.round(w))), [min, max])

  const [width, setWidth] = useState<number>(() => {
    const stored = Number(localStorage.getItem(storageKey))
    return stored ? clamp(stored) : defaultWidth
  })
  const [dragging, setDragging] = useState(false)
  const startRef = useRef({ x: 0, width: 0 })

  useEffect(() => {
    localStorage.setItem(storageKey, String(width))
  }, [storageKey, width])

  // While dragging, the whole page shows the resize cursor and text can't be
  // selected by accident.
  useEffect(() => {
    if (!dragging) return
    const { style } = document.body
    const prev = { cursor: style.cursor, userSelect: style.userSelect }
    style.cursor = 'col-resize'
    style.userSelect = 'none'
    return () => {
      style.cursor = prev.cursor
      style.userSelect = prev.userSelect
    }
  }, [dragging])

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    startRef.current = { x: e.clientX, width }
    setDragging(true)
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!dragging) return
    setWidth(clamp(startRef.current.width + e.clientX - startRef.current.x))
  }

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!dragging) return
    setDragging(false)
    const raw = startRef.current.width + e.clientX - startRef.current.x
    if (collapseBelow && onCollapse && raw < collapseBelow) {
      // Restore the width it had before the drag, so expanding again brings
      // back the size the user chose.
      setWidth(startRef.current.width)
      onCollapse()
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = e.shiftKey ? 48 : 16
    if (e.key === 'ArrowLeft') setWidth((w) => clamp(w - step))
    else if (e.key === 'ArrowRight') setWidth((w) => clamp(w + step))
    else if (e.key === 'Home') setWidth(min)
    else if (e.key === 'End') setWidth(max)
    else return
    e.preventDefault()
  }

  const handleProps = {
    role: 'separator' as const,
    'aria-orientation': 'vertical' as const,
    'aria-valuenow': width,
    'aria-valuemin': min,
    'aria-valuemax': max,
    tabIndex: 0,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onKeyDown,
    onDoubleClick: () => setWidth(defaultWidth),
  }

  return { width, dragging, handleProps }
}

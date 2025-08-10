"use client"
import { useEffect, useRef, useState } from 'react'
import { shallow } from 'zustand/shallow'
import { useBoardStore } from '../store/boardStore'
import { useSocket } from '../lib/socket'

// Dynamic import to avoid SSR issues
const CanvasComponent = ({ boardId, connected }: { boardId: string, connected: boolean }) => {
  const [Stage, setStage] = useState<any>(null)
  const [Layer, setLayer] = useState<any>(null)
  const [Line, setLine] = useState<any>(null)
  const [Rect, setRect] = useState<any>(null)
  const [Ellipse, setEllipse] = useState<any>(null)
  const [ArrowShape, setArrowShape] = useState<any>(null)
  const [TextShape, setTextShape] = useState<any>(null)
  const [Transformer, setTransformer] = useState<any>(null)
  const stageRef = useRef<any>(null)
  const transformerRef = useRef<any>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0, scale: 1, x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const panRef = useRef<{ x: number; y: number } | null>(null)
  const [isMarquee, setIsMarquee] = useState(false)
  const marqueeRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const [marqueeRect, setMarqueeRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const { strokes, currentStroke, startStroke, continueStroke, endStroke, setRemoteStroke, setStrokes, tool, startElement, updateElement, finishElement, currentElement, elements, setRemoteElement, selectedIds, setSelected, setSelectedMultiple, updateElementById, updateElementsByIds } = useBoardStore(
    state => ({
      strokes: state.strokes,
      currentStroke: state.currentStroke,
      startStroke: state.startStroke,
      continueStroke: state.continueStroke,
      endStroke: state.endStroke,
      setRemoteStroke: state.setRemoteStroke,
      setStrokes: state.setStrokes,
      tool: state.tool,
      startElement: state.startElement,
      updateElement: state.updateElement,
      finishElement: state.finishElement,
      currentElement: state.currentElement,
      elements: state.elements,
      setRemoteElement: state.setRemoteElement,
      selectedIds: state.selectedIds,
      setSelected: state.setSelected,
      setSelectedMultiple: state.setSelectedMultiple,
      updateElementById: state.updateElementById,
      updateElementsByIds: state.updateElementsByIds,
    }), shallow
  )
  const { socket } = useSocket()

  // Helpers
  const snapPoint = (p: { x: number; y: number }) => {
    const { snap, gridSize } = useBoardStore.getState() as any
    if (!snap) return p
    const s = gridSize
    return { x: Math.round(p.x / s) * s, y: Math.round(p.y / s) * s }
  }

  useEffect(() => {
    // Dynamic import of react-konva components
    import('react-konva').then(({ Stage, Layer, Line, Rect, Ellipse, Arrow, Text, Transformer }) => {
      setStage(Stage)
      setLayer(Layer)
      setLine(Line)
      setRect(Rect)
      setEllipse(Ellipse)
      setArrowShape(Arrow)
      setTextShape(Text)
      setTransformer(Transformer)
    })
    const onResize = () => setViewport(v => ({ ...v, width: window.innerWidth, height: window.innerHeight }))
    if (typeof window !== 'undefined') {
      setViewport(v => ({ ...v, width: window.innerWidth, height: window.innerHeight }))
      window.addEventListener('resize', onResize)
    }
    return () => { if (typeof window !== 'undefined') window.removeEventListener('resize', onResize) }
  }, [])

  useEffect(() => {
    if (!socket) return
    // Fetch initial snapshot
    fetch(`/api/boards/${boardId}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.canvasData?.strokes) setStrokes(data.canvasData.strokes)
        if (data?.canvasData?.elements && Array.isArray(data.canvasData.elements)) useBoardStore.setState({ elements: data.canvasData.elements })
      })
      .catch(() => {})
    const onStart = (event: any) => setRemoteStroke(event)
    const onContinue = (event: any) => setRemoteStroke(event)
    const onEnd = (event: any) => setRemoteStroke(event)
    const onElement = (el: any) => setRemoteElement(el)
    const onElementDelete = ({ id }: any) => {
      useBoardStore.setState({ elements: useBoardStore.getState().elements.filter(e => e.id !== id) })
    }
    const onElementReorder = ({ order }: any) => {
      const map = new Map(useBoardStore.getState().elements.map(e => [e.id, e]))
      const reordered = order.map((id: string) => map.get(id)).filter(Boolean)
      useBoardStore.setState({ elements: reordered as any })
    }
    socket.on('draw-start', onStart)
    socket.on('draw-continue', onContinue)
    socket.on('draw-end', onEnd)
    socket.on('element:update', onElement)
    socket.on('element:delete', onElementDelete)
    socket.on('element:reorder', onElementReorder)
    return () => {
      socket.off('draw-start', onStart)
      socket.off('draw-continue', onContinue)
      socket.off('draw-end', onEnd)
      socket.off('element:update', onElement)
      socket.off('element:delete', onElementDelete)
      socket.off('element:reorder', onElementReorder)
    }
  }, [socket, setRemoteStroke, boardId, setStrokes, setRemoteElement])

  // Auto-save snapshot debounced
  useEffect(() => {
    if (!boardId) return
    const handle = setTimeout(() => {
      const { elements } = useBoardStore.getState()
      fetch(`/api/boards/${boardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canvasData: { strokes, elements } }),
      }).catch(() => {})
    }, 1500)
    return () => clearTimeout(handle)
  }, [strokes, elements, boardId])

  const handleMouseDown = (e: any) => {
    const pos = e.target.getStage().getPointerPosition()
    if (!pos) return
    // Background click clears selection
    if (tool === 'select' && e.target === e.target.getStage()) {
      setSelected(null)
      return
    }
    if (tool === 'hand') {
      setIsPanning(true)
      panRef.current = { x: e.evt.clientX, y: e.evt.clientY }
      return
    }
    if (tool === 'pen' || tool === 'eraser') {
      startStroke({ x: pos.x, y: pos.y })
      const started = useBoardStore.getState().currentStroke
      if (started) socket?.emit('draw-start', { boardId, event: started })
    } else if (tool === 'rect' || tool === 'ellipse') {
      const p = snapPoint({ x: pos.x, y: pos.y })
      startElement(tool, p)
    } else if (tool === 'line' || tool === 'arrow') {
      const p = snapPoint({ x: pos.x, y: pos.y })
      startElement(tool, p)
    } else if (tool === 'text') {
      const p = snapPoint({ x: pos.x, y: pos.y })
      startElement('text', p)
    } else if (tool === 'select') {
      // Start marquee selection if background
      if (e.target === e.target.getStage()) {
        marqueeRef.current = { x: pos.x, y: pos.y, w: 0, h: 0 }
        setIsMarquee(true)
      }
    }
  }
  const handleMouseMove = (e: any) => {
    const pos = e.target.getStage().getPointerPosition()
    if (!pos) return
    if (isPanning && tool === 'hand') {
      if (!panRef.current) return
      const dx = e.evt.clientX - panRef.current.x
      const dy = e.evt.clientY - panRef.current.y
      panRef.current = { x: e.evt.clientX, y: e.evt.clientY }
      setViewport(v => ({ ...v, x: v.x + dx, y: v.y + dy }))
      return
    }
    if (tool === 'pen' || tool === 'eraser') {
      continueStroke({ x: pos.x, y: pos.y })
      const last = useBoardStore.getState().currentStroke
      if (last) socket?.emit('draw-continue', { boardId, event: last })
    } else if ((tool === 'rect' || tool === 'ellipse' || tool === 'line' || tool === 'arrow' || tool === 'text') && currentElement) {
      const p = snapPoint({ x: pos.x, y: pos.y })
      const updated = updateElement({ width: p.x - currentElement.x, height: p.y - currentElement.y })
      if (updated) socket?.emit('element:update', { boardId, element: updated })
    } else if (tool === 'select' && isMarquee && marqueeRef.current) {
      const r = marqueeRef.current
      r.w = pos.x - r.x
      r.h = pos.y - r.y
      setMarqueeRect({ ...r })
    }
  }
  const handleMouseUp = () => {
    if (tool === 'hand') {
      setIsPanning(false)
      panRef.current = null
      return
    }
    if (tool === 'pen' || tool === 'eraser') {
      const finished = endStroke()
      if (finished) socket?.emit('draw-end', { boardId, event: finished })
    } else if (tool === 'rect' || tool === 'ellipse' || tool === 'line' || tool === 'arrow') {
      const final = finishElement()
      if (final) socket?.emit('element:update', { boardId, element: final })
    } else if (tool === 'text') {
      const final = finishElement()
      if (final) {
        const value = window.prompt('Enter text', '') || ''
        const updated = updateElementById(final.id, { text: value })
        if (updated) socket?.emit('element:update', { boardId, element: updated })
      }
    } else if (tool === 'select' && isMarquee && marqueeRef.current) {
      const r = marqueeRef.current
      setIsMarquee(false)
      marqueeRef.current = null
      const x1 = Math.min(r.x, r.x + r.w)
      const y1 = Math.min(r.y, r.y + r.h)
      const x2 = Math.max(r.x, r.x + r.w)
      const y2 = Math.max(r.y, r.y + r.h)
      const inside = elements.filter(el => {
        const ex1 = el.x, ey1 = el.y, ex2 = el.x + el.width, ey2 = el.y + el.height
        return ex1 >= x1 && ey1 >= y1 && ex2 <= x2 && ey2 <= y2
      }).map(el => el.id)
      setSelectedMultiple(inside)
    }
  }

  // Shape selection and transform binding
  useEffect(() => {
    if (!Transformer || !transformerRef.current || !stageRef.current) return
    if (!selectedIds || selectedIds.length === 0) {
      transformerRef.current.nodes([])
      return
    }
    const nodes = selectedIds
      .map(id => stageRef.current.findOne(`[name="${id}"]`))
      .filter(Boolean)
    if (nodes.length) {
      transformerRef.current.nodes(nodes)
      transformerRef.current.getLayer()?.batchDraw()
    }
  }, [Transformer, selectedIds])

  const onShapeClick = (id: string, e?: any) => {
    if (tool !== 'select') return
    const isMulti = e?.evt?.shiftKey || e?.evt?.metaKey || e?.evt?.ctrlKey
    if (isMulti) {
      const current = useBoardStore.getState().selectedIds
      const next = current.includes(id) ? current.filter(x => x !== id) : [...current, id]
      setSelectedMultiple(next)
    } else {
      setSelected(id)
    }
  }

  const onDragEnd = (id: string, e: any) => {
    const { x, y } = e.target.position()
    const updated = updateElementById(id, { x, y })
    if (updated) socket?.emit('element:update', { boardId, element: updated })
  }

  const onTransformEndRect = (id: string, e: any) => {
    const node = e.target
    const scaleX = node.scaleX()
    const scaleY = node.scaleY()
    const newWidth = Math.max(2, node.width() * scaleX)
    const newHeight = Math.max(2, node.height() * scaleY)
    node.scaleX(1)
    node.scaleY(1)
    const updated = updateElementById(id, {
      x: node.x(),
      y: node.y(),
      width: newWidth,
      height: newHeight,
      rotation: node.rotation(),
    })
    if (updated) socket?.emit('element:update', { boardId, element: updated })
  }

  const onTransformEndEllipse = (id: string, e: any) => {
    const node = e.target
    const scaleX = node.scaleX()
    const scaleY = node.scaleY()
    const radiusX = Math.max(2, node.radiusX() * scaleX)
    const radiusY = Math.max(2, node.radiusY() * scaleY)
    node.scaleX(1)
    node.scaleY(1)
    const newWidth = radiusX * 2
    const newHeight = radiusY * 2
    const updated = updateElementById(id, {
      x: node.x() - radiusX,
      y: node.y() - radiusY,
      width: newWidth,
      height: newHeight,
      rotation: node.rotation(),
    })
    if (updated) socket?.emit('element:update', { boardId, element: updated })
  }

  // Forward toolbar operations to socket via window events
  useEffect(() => {
    const onDelete = (e: any) => { const id = e.detail?.id; if (id) socket?.emit('element:delete', { boardId, id }) }
    const onReorder = (e: any) => { const order = e.detail?.order; if (Array.isArray(order)) socket?.emit('element:reorder', { boardId, order }) }
    window.addEventListener('emit-element-delete', onDelete as any)
    window.addEventListener('emit-element-reorder', onReorder as any)
    return () => { window.removeEventListener('emit-element-delete', onDelete as any); window.removeEventListener('emit-element-reorder', onReorder as any) }
  }, [socket, boardId])

  // Zoom with wheel
  const handleWheel = (e: any) => {
    e.evt.preventDefault()
    const scaleBy = 1.1
    const oldScale = viewport.scale
    const pointer = stageRef.current.getPointerPosition()
    const mousePointTo = {
      x: (pointer.x - viewport.x) / oldScale,
      y: (pointer.y - viewport.y) / oldScale,
    }
    const direction = e.evt.deltaY > 0 ? -1 : 1
    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy
    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    }
    setViewport(v => ({ ...v, scale: Math.max(0.2, Math.min(5, newScale)), x: newPos.x, y: newPos.y }))
  }

  // Grid lines
  const gridLines: any[] = []
  const { gridSize, snap } = useBoardStore.getState() as any
  if (snap && viewport.width && viewport.height) {
    const step = gridSize
    for (let x = 0; x < viewport.width / viewport.scale; x += step) {
      gridLines.push(<Line key={`gx-${x}`} points={[x, 0, x, viewport.height / viewport.scale]} stroke="#f1f5f9" strokeWidth={1 / viewport.scale} />)
    }
    for (let y = 0; y < viewport.height / viewport.scale; y += step) {
      gridLines.push(<Line key={`gy-${y}`} points={[0, y, viewport.width / viewport.scale, y]} stroke="#f1f5f9" strokeWidth={1 / viewport.scale} />)
    }
  }

  // Touch support
  const handleTouchStart = (e: any) => {
    const stage = e.target.getStage()
    const touch = stage.getPointerPosition()
    if (!touch) return
    startStroke({ x: touch.x, y: touch.y })
    const started = useBoardStore.getState().currentStroke
    if (started) socket?.emit('draw-start', { boardId, event: started })
  }
  const handleTouchMove = (e: any) => {
    const stage = e.target.getStage()
    const touch = stage.getPointerPosition()
    if (!touch) return
    continueStroke({ x: touch.x, y: touch.y })
    const last = useBoardStore.getState().currentStroke
    if (last) socket?.emit('draw-continue', { boardId, event: last })
  }
  const handleTouchEnd = () => {
    const finished = endStroke()
    if (finished) socket?.emit('draw-end', { boardId, event: finished })
  }

  // Don't render until components are loaded
  if (!Stage || !Layer || !Line || !Rect || !Ellipse || !ArrowShape || !TextShape || !Transformer) {
    return <div>Loading canvas...</div>
  }

  return (
    <Stage
      width={viewport.width}
      height={viewport.height}
      scaleX={viewport.scale}
      scaleY={viewport.scale}
      x={viewport.x}
      y={viewport.y}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      ref={stageRef}
    >
      <Layer listening={false}>
        {gridLines}
      </Layer>
      <Layer>
        {strokes.map(stroke => (
          <Line key={stroke.id} points={stroke.coordinates.flatMap(p => [p.x, p.y])} stroke={stroke.properties.color} strokeWidth={stroke.properties.thickness} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={stroke.type === 'eraser' ? 'destination-out' : 'source-over'} />
        ))}
        {currentStroke && (
          <Line points={currentStroke.coordinates.flatMap(p => [p.x, p.y])} stroke={currentStroke.properties.color} strokeWidth={currentStroke.properties.thickness} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={currentStroke.type === 'eraser' ? 'destination-out' : 'source-over'} />
        )}
        {elements.map(el => (
          el.type === 'rect' ? (
            <Rect
              key={el.id}
              name={el.id}
              x={el.x}
              y={el.y}
              width={el.width}
              height={el.height}
              rotation={el.rotation}
              stroke={el.style.stroke}
              strokeWidth={el.style.strokeWidth}
              fill={el.style.fill || undefined}
              draggable={tool==='select' && !el.locked}
              onClick={(e:any) => onShapeClick(el.id, e)}
              onDragEnd={(e:any)=> onDragEnd(el.id, e)}
              onTransformEnd={(e:any)=> onTransformEndRect(el.id, e)}
            />
          ) : el.type === 'ellipse' ? (
            <Ellipse
              key={el.id}
              name={el.id}
              x={el.x + el.width/2}
              y={el.y + el.height/2}
              radiusX={Math.abs(el.width/2)}
              radiusY={Math.abs(el.height/2)}
              rotation={el.rotation}
              stroke={el.style.stroke}
              strokeWidth={el.style.strokeWidth}
              fill={el.style.fill || undefined}
              draggable={tool==='select' && !el.locked}
              onClick={(e:any) => onShapeClick(el.id, e)}
              onDragEnd={(e:any)=> onDragEnd(el.id, e)}
              onTransformEnd={(e:any)=> onTransformEndEllipse(el.id, e)}
            />
          ) : el.type === 'line' ? (
            <Line
              key={el.id}
              name={el.id}
              points={[el.x, el.y, el.x + el.width, el.y + el.height]}
              stroke={el.style.stroke}
              strokeWidth={el.style.strokeWidth}
              lineCap="round"
              lineJoin="round"
              draggable={tool==='select' && !el.locked}
              onClick={(e:any) => onShapeClick(el.id, e)}
              onDragEnd={(e:any)=> onDragEnd(el.id, e)}
              onTransformEnd={(e:any)=> {
                const node = e.target
                const pts = node.points()
                const updated = updateElementById(el.id, {
                  x: pts[0], y: pts[1], width: pts[2] - pts[0], height: pts[3] - pts[1], rotation: node.rotation()
                })
                if (updated) socket?.emit('element:update', { boardId, element: updated })
              }}
            />
          ) : el.type === 'arrow' ? (
            <ArrowShape
              key={el.id}
              name={el.id}
              points={[el.x, el.y, el.x + el.width, el.y + el.height]}
              stroke={el.style.stroke}
              strokeWidth={el.style.strokeWidth}
              pointerLength={12}
              pointerWidth={12}
              lineCap="round"
              lineJoin="round"
              draggable={tool==='select' && !el.locked}
              onClick={(e:any) => onShapeClick(el.id, e)}
              onDragEnd={(e:any)=> onDragEnd(el.id, e)}
              onTransformEnd={(e:any)=> {
                const node = e.target
                const pts = node.points()
                const updated = updateElementById(el.id, {
                  x: pts[0], y: pts[1], width: pts[2] - pts[0], height: pts[3] - pts[1], rotation: node.rotation()
                })
                if (updated) socket?.emit('element:update', { boardId, element: updated })
              }}
            />
          ) : (
            <TextShape
              key={el.id}
              name={el.id}
              x={el.x}
              y={el.y}
              text={el.text || ''}
              fontSize={16}
              fill={el.style.stroke}
              draggable={tool==='select' && !el.locked}
              onClick={(e:any) => onShapeClick(el.id, e)}
              onDblClick={() => {
                const value = window.prompt('Edit text', el.text || '')
                if (value !== null) {
                  const updated = updateElementById(el.id, { text: value })
                  if (updated) socket?.emit('element:update', { boardId, element: updated })
                }
              }}
              onDragEnd={(e:any)=> onDragEnd(el.id, e)}
              onTransformEnd={(e:any)=> {
                const node = e.target
                const updated = updateElementById(el.id, {
                  x: node.x(), y: node.y(), width: node.width(), height: node.height(), rotation: node.rotation()
                })
                if (updated) socket?.emit('element:update', { boardId, element: updated })
              }}
            />
          )
        ))}
        {currentElement && (
          currentElement.type === 'rect' ?
            <Rect x={currentElement.x} y={currentElement.y} width={currentElement.width} height={currentElement.height} rotation={currentElement.rotation} stroke={currentElement.style.stroke} strokeWidth={currentElement.style.strokeWidth} fill={currentElement.style.fill || undefined} /> :
            <Ellipse x={currentElement.x + currentElement.width/2} y={currentElement.y + currentElement.height/2} radiusX={Math.abs(currentElement.width/2)} radiusY={Math.abs(currentElement.height/2)} rotation={currentElement.rotation} stroke={currentElement.style.stroke} strokeWidth={currentElement.style.strokeWidth} fill={currentElement.style.fill || undefined} />
        )}
        {isMarquee && marqueeRect && (
          <Rect
            x={Math.min(marqueeRect.x, marqueeRect.x + marqueeRect.w)}
            y={Math.min(marqueeRect.y, marqueeRect.y + marqueeRect.h)}
            width={Math.abs(marqueeRect.w)}
            height={Math.abs(marqueeRect.h)}
            stroke="#3b82f6"
            dash={[4, 4]}
            strokeWidth={1 / viewport.scale}
            listening={false}
          />
        )}
        <Transformer ref={transformerRef} rotateEnabled={true} enabledAnchors={['top-left','top-right','bottom-left','bottom-right']} />
      </Layer>
    </Stage>
  )
}

export default function Canvas(props: { boardId: string, connected: boolean }) {
  return <CanvasComponent {...props} />
}

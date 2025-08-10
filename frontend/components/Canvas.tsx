"use client"
import { useEffect, useRef } from 'react'
import Konva from 'konva'
import { Stage, Layer, Line } from 'react-konva'
import { shallow } from 'zustand/shallow'
import { useBoardStore } from '../store/boardStore'
import { useSocket } from '../lib/socket'

export default function Canvas({ boardId, connected }: { boardId: string, connected: boolean }) {
  const stageRef = useRef<any>(null)
  const { strokes, currentStroke, startStroke, continueStroke, endStroke, setRemoteStroke } = useBoardStore(
    state => ({
      strokes: state.strokes,
      currentStroke: state.currentStroke,
      startStroke: state.startStroke,
      continueStroke: state.continueStroke,
      endStroke: state.endStroke,
      setRemoteStroke: state.setRemoteStroke,
    }), shallow
  )
  const { socket } = useSocket()

  useEffect(() => {
    if (!socket) return
    const onDrawingUpdate = (event: any) => {
      setRemoteStroke(event)
    }
    socket.on('drawing-update', onDrawingUpdate)
    return () => {
      socket.off('drawing-update', onDrawingUpdate)
    }
  }, [socket, setRemoteStroke])

  const handleMouseDown = (e: any) => {
    const pos = e.target.getStage().getPointerPosition()
    if (!pos) return
    startStroke({ x: pos.x, y: pos.y })
    socket?.emit('draw-start', { boardId, event: currentStroke })
  }
  const handleMouseMove = (e: any) => {
    const pos = e.target.getStage().getPointerPosition()
    if (!pos) return
    continueStroke({ x: pos.x, y: pos.y })
    const last = useBoardStore.getState().currentStroke
    if (last) socket?.emit('draw-continue', { boardId, event: last })
  }
  const handleMouseUp = () => {
    const finished = endStroke()
    if (finished) socket?.emit('draw-end', { boardId, event: finished })
  }

  return (
    <Stage
      width={typeof window !== 'undefined' ? window.innerWidth : 0}
      height={typeof window !== 'undefined' ? window.innerHeight : 0}
      onMouseDown={handleMouseDown}
      onMousemove={handleMouseMove}
      onMouseup={handleMouseUp}
      ref={stageRef}
    >
      <Layer>
        {strokes.map(stroke => (
          <Line key={stroke.id} points={stroke.coordinates.flatMap(p => [p.x, p.y])} stroke={stroke.properties.color} strokeWidth={stroke.properties.thickness} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={stroke.type === 'eraser' ? 'destination-out' : 'source-over'} />
        ))}
        {currentStroke && (
          <Line points={currentStroke.coordinates.flatMap(p => [p.x, p.y])} stroke={currentStroke.properties.color} strokeWidth={currentStroke.properties.thickness} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={currentStroke.type === 'eraser' ? 'destination-out' : 'source-over'} />
        )}
      </Layer>
    </Stage>
  )
}

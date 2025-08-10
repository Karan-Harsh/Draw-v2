export interface DrawingEvent {
  id: string
  type: 'pen' | 'eraser' | 'undo' | 'redo'
  coordinates: Array<{ x: number; y: number }>
  properties: {
    color: string
    thickness: number
    timestamp: number
  }
  userId: string
}

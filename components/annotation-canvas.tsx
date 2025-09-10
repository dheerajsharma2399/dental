"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Square, Circle, ArrowRight, Pencil, Eraser, Save, Undo, Palette, Download } from "lucide-react"

interface AnnotationTool {
  id: string
  name: string
  icon: React.ComponentType<{ className?: string, style?: { color: string } }>
  color: string
  description: string
}

interface AnnotationData {
  type: string
  x: number
  y: number
  width?: number
  height?: number
  radius?: number
  points?: number[]
  color: string
  label: string
}

interface AnnotationCanvasProps {
  imageUrl: string
  existingAnnotations?: AnnotationData[]
  onSave: (annotations: AnnotationData[], imageDataUrl: string) => void
}

const annotationTools: AnnotationTool[] = [
  {
    id: "rectangle",
    name: "Rectangle",
    icon: Square,
    color: "#ef4444",
    description: "Inflamed/Red gums",
  },
  {
    id: "circle",
    name: "Circle",
    icon: Circle,
    color: "#f59e0b",
    description: "Malaligned teeth",
  },
  {
    id: "arrow",
    name: "Arrow",
    icon: ArrowRight,
    color: "#10b981",
    description: "Receded gums",
  },
  {
    id: "freehand",
    name: "Freehand",
    icon: Pencil,
    color: "#8b5cf6",
    description: "Stains",
  },
  {
    id: "attrition",
    name: "Attrition",
    icon: Square,
    color: "#06b6d4",
    description: "Attrition/Wear",
  },
  {
    id: "crown",
    name: "Crown",
    icon: Circle,
    color: "#f97316",
    description: "Crown issues",
  },
]

export function AnnotationCanvas({ imageUrl, existingAnnotations = [], onSave }: AnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [selectedTool, setSelectedTool] = useState<string>("rectangle")
  const [annotations, setAnnotations] = useState<AnnotationData[]>(existingAnnotations)
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [currentPath, setCurrentPath] = useState<number[]>([])
  const [imageLoaded, setImageLoaded] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 })
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const image = useRef<HTMLImageElement>(new Image())

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageLoaded) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw image
    ctx.drawImage(image.current, 0, 0, canvas.width, canvas.height)

    // Draw annotations
    annotations.forEach((annotation) => {
      ctx.strokeStyle = annotation.color
      ctx.fillStyle = annotation.color + "40" // Add transparency
      ctx.lineWidth = 3

      switch (annotation.type) {
        case "rectangle":
          ctx.strokeRect(annotation.x, annotation.y, annotation.width!, annotation.height!)
          ctx.fillRect(annotation.x, annotation.y, annotation.width!, annotation.height!)
          break
        case "circle":
          ctx.beginPath()
          ctx.arc(annotation.x, annotation.y, annotation.radius!, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.fill()
          break
        case "arrow":
          drawArrow(ctx, annotation.x, annotation.y, annotation.width!, annotation.height!, annotation.color)
          break
        case "freehand":
        case "attrition":
        case "crown":
          if (annotation.points && annotation.points.length > 2) {
            ctx.beginPath()
            ctx.moveTo(annotation.points[0], annotation.points[1])
            for (let i = 2; i < annotation.points.length; i += 2) {
              ctx.lineTo(annotation.points[i], annotation.points[i + 1])
            }
            ctx.stroke()
          }
          break
      }
    })
  }, [annotations, imageLoaded])

  useEffect(() => {
    const img = image.current
    img.onload = () => {
      setImageLoaded(true)
      // Calculate canvas size maintaining aspect ratio
      const maxWidth = 800
      const maxHeight = 600
      const aspectRatio = img.width / img.height

      let newWidth = maxWidth
      let newHeight = maxWidth / aspectRatio

      if (newHeight > maxHeight) {
        newHeight = maxHeight
        newWidth = maxHeight * aspectRatio
      }

      setCanvasSize({ width: newWidth, height: newHeight })
      drawCanvas()
    }
    img.src = imageUrl
  }, [imageUrl, drawCanvas])

  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
  ) => {
    const endX = x + width
    const endY = y + height

    ctx.strokeStyle = color
    ctx.lineWidth = 3

    // Draw line
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.stroke()

    // Draw arrowhead
    const angle = Math.atan2(height, width)
    const arrowLength = 20

    ctx.beginPath()
    ctx.moveTo(endX, endY)
    ctx.lineTo(endX - arrowLength * Math.cos(angle - Math.PI / 6), endY - arrowLength * Math.sin(angle - Math.PI / 6))
    ctx.moveTo(endX, endY)
    ctx.lineTo(endX - arrowLength * Math.cos(angle + Math.PI / 6), endY - arrowLength * Math.sin(angle + Math.PI / 6))
    ctx.stroke()
  }

  useEffect(() => {
    drawCanvas()
  }, [drawCanvas])

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e)
    setIsDrawing(true)
    setStartPos(pos)

    if (selectedTool === "freehand" || selectedTool === "attrition" || selectedTool === "crown") {
      setCurrentPath([pos.x, pos.y])
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const pos = getMousePos(e)

    if (selectedTool === "freehand" || selectedTool === "attrition" || selectedTool === "crown") {
      setCurrentPath((prev) => [...prev, pos.x, pos.y])

      // Draw current path
      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (ctx && currentPath.length > 2) {
        const tool = annotationTools.find((t) => t.id === selectedTool)
        ctx.strokeStyle = tool?.color || "#000000"
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(currentPath[currentPath.length - 4], currentPath[currentPath.length - 3])
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
      }
    }
  }

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const pos = getMousePos(e)
    const tool = annotationTools.find((t) => t.id === selectedTool)
    if (!tool) return

    let newAnnotation: AnnotationData

    switch (selectedTool) {
      case "rectangle":
        newAnnotation = {
          type: "rectangle",
          x: Math.min(startPos.x, pos.x),
          y: Math.min(startPos.y, pos.y),
          width: Math.abs(pos.x - startPos.x),
          height: Math.abs(pos.y - startPos.y),
          color: tool.color,
          label: tool.description,
        }
        break
      case "circle":
        const radius = Math.sqrt(Math.pow(pos.x - startPos.x, 2) + Math.pow(pos.y - startPos.y, 2))
        newAnnotation = {
          type: "circle",
          x: startPos.x,
          y: startPos.y,
          radius,
          color: tool.color,
          label: tool.description,
        }
        break
      case "arrow":
        newAnnotation = {
          type: "arrow",
          x: startPos.x,
          y: startPos.y,
          width: pos.x - startPos.x,
          height: pos.y - startPos.y,
          color: tool.color,
          label: tool.description,
        }
        break
      default:
        newAnnotation = {
          type: selectedTool,
          x: startPos.x,
          y: startPos.y,
          points: currentPath,
          color: tool.color,
          label: tool.description,
        }
    }

    setAnnotations((prev) => [...prev, newAnnotation])
    setIsDrawing(false)
    setCurrentPath([])
  }

  const clearAnnotations = () => {
    setAnnotations([])
    drawCanvas()
  }

  const undoLastAnnotation = () => {
    setAnnotations((prev) => prev.slice(0, -1))
  }

  const handleSave = async () => {
    const canvas = canvasRef.current
    if (!canvas) return

    setIsSaving(true)
    try {
      // Get the canvas as image data
      const imageDataUrl = canvas.toDataURL("image/png")

      // Call the parent save function
      await onSave(annotations, imageDataUrl)

      toast({
        title: "Annotations saved",
        description: "Your annotations have been saved successfully",
      })
    } catch (error) {
      console.error("Save failed:", error)
      toast({
        title: "Save failed",
        description: "Failed to save annotations",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Annotation Tools */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Annotation Tools
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {annotationTools.map((tool) => {
              const Icon = tool.icon
              return (
                <Button
                  key={tool.id}
                  variant={selectedTool === tool.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedTool(tool.id)}
                  className="flex flex-col h-16 p-2 bg-transparent"
                  style={{
                    borderColor: selectedTool === tool.id ? tool.color : undefined,
                    backgroundColor: selectedTool === tool.id ? tool.color + "20" : undefined,
                  }}
                >
                  <Icon className="h-4 w-4 mb-1" style={{ color: tool.color }} />
                  <span className="text-xs">{tool.name}</span>
                </Button>
              )
            })}
          </div>

          <Separator className="my-4" />

          {/* Legend */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Annotation Legend:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              {annotationTools.map((tool) => (
                <div key={tool.id} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border"
                    style={{ backgroundColor: tool.color + "40", borderColor: tool.color }}
                  />
                  <span>{tool.description}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Canvas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Image Annotation</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {annotations.length} annotation{annotations.length !== 1 ? "s" : ""}
              </Badge>
              <Button variant="outline" size="sm" onClick={undoLastAnnotation} disabled={annotations.length === 0}>
                <Undo className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={clearAnnotations} disabled={annotations.length === 0}>
                <Eraser className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <canvas
              ref={canvasRef}
              width={canvasSize.width}
              height={canvasSize.height}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className="border border-gray-300 rounded-lg cursor-crosshair"
              style={{ maxWidth: "100%", height: "auto" }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Button onClick={handleSave} disabled={isSaving || annotations.length === 0} className="flex-1">
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "Saving..." : "Save Annotations"}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Download className="h-4 w-4 mr-2" />
              Export Image
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState, type FC, type KeyboardEvent, type PointerEvent } from 'react'
import type { Point } from '@shared/lib/geometry'
import { clamp } from '@shared/lib/math'
import { cn } from '@shared/lib/utils'

type CornerEditorProps = {
    image: HTMLCanvasElement
    imageWidth: number
    imageHeight: number
    points: readonly Point[]
    onChange: (points: Point[]) => void
}

const HANDLE_RADIUS = 8
const ACTIVE_HANDLE_RADIUS = 10
const HANDLE_HIT_RADIUS = 24
const HANDLE_ACCENT = '#4f46e5'
const HANDLE_FILL = '#ffffff'
const DIM_COLOR = 'rgba(20, 17, 14, 0.62)'
const LINE_WIDTH = 2
const LINE_HALO_WIDTH = 4
const MAX_DEVICE_PIXEL_RATIO = 2
const MAX_EDITOR_HEIGHT = 680
const MAX_EDITOR_VIEWPORT_RATIO = 0.62
const NUDGE_STEP = 1
const FAST_NUDGE_STEP = 10

const KEY_DELTAS: Record<string, { x: number; y: number }> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
}

export const CornerEditor: FC<CornerEditorProps> = ({ image, imageWidth, imageHeight, points, onChange }) => {
    const wrapperRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const dragIndexRef = useRef<number | null>(null)
    const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 })
    const [activeIndex, setActiveIndex] = useState<number | null>(null)

    const findHandle = (clientX: number, clientY: number) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return null
        }

        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) {
            return null
        }

        let closestIndex: number | null = null
        let closestDistance = HANDLE_HIT_RADIUS

        points.forEach((point, index) => {
            const screenX = (point.x / imageWidth) * rect.width
            const screenY = (point.y / imageHeight) * rect.height
            const distance = Math.hypot(clientX - rect.left - screenX, clientY - rect.top - screenY)

            if (distance <= closestDistance) {
                closestIndex = index
                closestDistance = distance
            }
        })

        return closestIndex
    }

    const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return
        }

        const index = findHandle(event.clientX, event.clientY)
        if (index === null) {
            return
        }

        event.preventDefault()
        dragIndexRef.current = index
        setActiveIndex(index)
        canvas.focus({ preventScroll: true })
        canvas.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        if (!canvas) {
            return
        }

        const dragIndex = dragIndexRef.current

        if (dragIndex === null) {
            canvas.style.cursor = findHandle(event.clientX, event.clientY) === null ? 'crosshair' : 'grab'
            return
        }

        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) {
            return
        }

        event.preventDefault()
        const nextPoint = {
            x: clamp(((event.clientX - rect.left) / rect.width) * imageWidth, 0, Math.max(0, imageWidth - 1)),
            y: clamp(((event.clientY - rect.top) / rect.height) * imageHeight, 0, Math.max(0, imageHeight - 1)),
        }
        const nextPoints = points.map((point, index) => (index === dragIndex ? nextPoint : point))
        canvas.style.cursor = 'grabbing'
        onChange(nextPoints)
    }

    const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current
        dragIndexRef.current = null

        if (canvas) {
            if (canvas.hasPointerCapture(event.pointerId)) {
                canvas.releasePointerCapture(event.pointerId)
            }
            canvas.style.cursor = 'crosshair'
        }
    }

    const handlePointerLeave = () => {
        if (dragIndexRef.current !== null) {
            return
        }

        const canvas = canvasRef.current
        if (canvas) {
            canvas.style.cursor = 'crosshair'
        }
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
        if (activeIndex === null) {
            return
        }

        const direction = KEY_DELTAS[event.key]
        if (!direction) {
            return
        }

        const point = points[activeIndex]
        if (!point) {
            return
        }

        event.preventDefault()
        const step = event.shiftKey ? FAST_NUDGE_STEP : NUDGE_STEP
        const nextPoint = {
            x: clamp(point.x + direction.x * step, 0, Math.max(0, imageWidth - 1)),
            y: clamp(point.y + direction.y * step, 0, Math.max(0, imageHeight - 1)),
        }

        onChange(points.map((current, index) => (index === activeIndex ? nextPoint : current)))
    }

    useEffect(() => {
        const wrapper = wrapperRef.current
        if (!wrapper) {
            return
        }

        const updateSize = () => {
            const availableWidth = wrapper.clientWidth
            if (availableWidth === 0) {
                return
            }

            const maxHeight = Math.min(window.innerHeight * MAX_EDITOR_VIEWPORT_RATIO, MAX_EDITOR_HEIGHT)
            const scale = Math.min(availableWidth / imageWidth, maxHeight / imageHeight)
            const width = Math.max(1, Math.floor(imageWidth * scale))
            const height = Math.max(1, Math.floor(imageHeight * scale))
            setDisplaySize((previous) => (previous.width === width && previous.height === height ? previous : { width, height }))
        }

        const observer = new ResizeObserver(updateSize)
        observer.observe(wrapper)
        window.addEventListener('resize', updateSize)
        updateSize()

        return () => {
            observer.disconnect()
            window.removeEventListener('resize', updateSize)
        }
    }, [imageWidth, imageHeight])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || displaySize.width === 0 || displaySize.height === 0) {
            return
        }

        const ratio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)
        const pixelWidth = Math.round(displaySize.width * ratio)
        const pixelHeight = Math.round(displaySize.height * ratio)

        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth
            canvas.height = pixelHeight
        }

        canvas.style.width = `${displaySize.width}px`
        canvas.style.height = `${displaySize.height}px`

        const context = canvas.getContext('2d')
        if (!context) {
            return
        }

        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.clearRect(0, 0, displaySize.width, displaySize.height)
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, 0, 0, displaySize.width, displaySize.height)

        const scaleX = displaySize.width / imageWidth
        const scaleY = displaySize.height / imageHeight
        const screenPoints = points.map((point) => ({ x: point.x * scaleX, y: point.y * scaleY }))

        if (screenPoints.length === 4) {
            context.beginPath()
            context.rect(0, 0, displaySize.width, displaySize.height)
            screenPoints.forEach((point, index) => {
                if (index === 0) {
                    context.moveTo(point.x, point.y)
                } else {
                    context.lineTo(point.x, point.y)
                }
            })
            context.closePath()
            context.fillStyle = DIM_COLOR
            context.fill('evenodd')

            context.beginPath()
            screenPoints.forEach((point, index) => {
                if (index === 0) {
                    context.moveTo(point.x, point.y)
                } else {
                    context.lineTo(point.x, point.y)
                }
            })
            context.closePath()
            context.lineJoin = 'round'
            context.strokeStyle = 'rgba(255, 255, 255, 0.9)'
            context.lineWidth = LINE_HALO_WIDTH
            context.stroke()
            context.strokeStyle = HANDLE_ACCENT
            context.lineWidth = LINE_WIDTH
            context.stroke()
        }

        screenPoints.forEach((point, index) => {
            const isActive = index === activeIndex
            const radius = isActive ? ACTIVE_HANDLE_RADIUS : HANDLE_RADIUS

            context.save()
            context.beginPath()
            context.arc(point.x, point.y, radius, 0, Math.PI * 2)
            context.fillStyle = isActive ? HANDLE_ACCENT : HANDLE_FILL
            context.shadowColor = 'rgba(0, 0, 0, 0.35)'
            context.shadowBlur = 6
            context.shadowOffsetY = 1
            context.fill()
            context.shadowColor = 'transparent'
            context.shadowBlur = 0
            context.shadowOffsetY = 0
            context.lineWidth = 3
            context.strokeStyle = isActive ? HANDLE_FILL : HANDLE_ACCENT
            context.stroke()
            context.restore()
        })
    }, [activeIndex, displaySize, image, imageHeight, imageWidth, points])

    return (
        <div className='relative rounded-2xl bg-[#14110f] p-2'>
            <div ref={wrapperRef} className='flex min-h-52 w-full items-center justify-center'>
                {displaySize.width > 0 && (
                    <canvas
                        ref={canvasRef}
                        tabIndex={0}
                        role='application'
                        aria-label='문서 꼭짓점 편집. 핸들을 드래그하거나 선택한 뒤 방향키로 미세 조정합니다.'
                        className={cn(
                            'cursor-crosshair touch-none rounded-lg outline-none select-none',
                            'focus-visible:ring-2 focus-visible:ring-scan/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#14110f]',
                        )}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        onPointerLeave={handlePointerLeave}
                        onKeyDown={handleKeyDown}
                    />
                )}
            </div>
        </div>
    )
}

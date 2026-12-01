'use client'

import { useRef, useState, type DragEvent, type FC } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { MAX_UPLOAD_MB } from '@shared/constants/scanner'
import { IMAGE_FORMATS_LABEL } from '@shared/lib/image-format'
import { cn } from '@shared/lib/utils'
import { Button } from '@shared/ui/button'

type PhotoDropzoneProps = {
    onFile: (file: File) => void
    onPick: () => void
    isLoading: boolean
}

const CORNER_CLASSES = [
    'left-4 top-4 rounded-tl-lg border-l-2 border-t-2',
    'right-4 top-4 rounded-tr-lg border-r-2 border-t-2',
    'right-4 bottom-4 rounded-br-lg border-r-2 border-b-2',
    'bottom-4 left-4 rounded-bl-lg border-b-2 border-l-2',
]

export const PhotoDropzone: FC<PhotoDropzoneProps> = ({ onFile, onPick, isLoading }) => {
    const dragDepthRef = useRef(0)
    const [isDragging, setIsDragging] = useState(false)

    const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()

        if (isLoading) {
            return
        }

        dragDepthRef.current += 1
        setIsDragging(true)
    }

    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()

        if (isLoading) {
            return
        }

        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)

        if (dragDepthRef.current === 0) {
            setIsDragging(false)
        }
    }

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = isLoading ? 'none' : 'copy'
    }

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        dragDepthRef.current = 0
        setIsDragging(false)

        if (isLoading) {
            return
        }

        const file = event.dataTransfer.files.item(0)

        if (file) {
            onFile(file)
        }
    }

    return (
        <div
            aria-busy={isLoading}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={cn(
                'relative overflow-hidden rounded-[28px] border border-dashed bg-card p-7 shadow-[0_30px_80px_-50px_rgba(28,25,23,0.5)] transition-colors sm:p-10',
                isDragging ? 'border-scan bg-scan/[0.06]' : 'border-border',
            )}>
            {CORNER_CLASSES.map((corner) => (
                <span
                    key={corner}
                    aria-hidden='true'
                    className={cn('pointer-events-none absolute size-6 transition-colors', corner, isDragging ? 'border-scan/70' : 'border-scan/25')}
                />
            ))}
            <div className='flex flex-col items-center text-center'>
                <div className='relative grid size-20 place-items-center'>
                    <span aria-hidden='true' className='absolute inset-2 rounded-full bg-scan/15 blur-2xl' />
                    <span className='relative grid size-16 place-items-center rounded-2xl border border-scan/20 bg-card text-scan shadow-sm'>
                        {isLoading ? <Loader2 className='size-6 animate-spin' /> : <Upload className='size-6' />}
                    </span>
                </div>
                <p className='mt-6 text-lg font-semibold tracking-tight'>{isLoading ? '사진을 준비하는 중입니다' : '스캔할 사진을 올려 주세요'}</p>
                <p className='mt-1.5 text-sm leading-6 text-muted-foreground'>
                    {isLoading ? 'HEIC·TIFF는 변환에 잠시 걸릴 수 있습니다.' : '여기로 끌어다 놓거나 버튼을 눌러 선택하세요.'}
                </p>
                <Button className='mt-6' size='lg' onClick={onPick} disabled={isLoading}>
                    {isLoading ? <Loader2 className='size-4 animate-spin' /> : <Upload className='size-4' />}
                    {isLoading ? '사진 준비 중' : '사진 선택'}
                </Button>
                <p className='mt-5 text-center text-[11px] leading-5 tracking-wide text-muted-foreground'>
                    {IMAGE_FORMATS_LABEL}
                    <span className='mx-1 text-muted-foreground/60'>·</span>
                    <span className='whitespace-nowrap'>최대 {MAX_UPLOAD_MB}MB</span>
                </p>
            </div>
        </div>
    )
}

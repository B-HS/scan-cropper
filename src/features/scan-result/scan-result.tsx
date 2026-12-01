'use client'

import { useEffect, useRef, type FC } from 'react'
import { Download, Loader2, ScanLine } from 'lucide-react'
import { EXPORT_FORMAT_OPTIONS, SCAN_MODE_LABEL, type ExportFormat, type ScanMode } from '@shared/constants/scanner'
import type { RgbaImage } from '@shared/types/image'
import { Button } from '@shared/ui/button'
import { SegmentedControl } from '@shared/ui/segmented-control'

type ScanResultProps = {
    result: RgbaImage | null
    mode: ScanMode
    format: ExportFormat
    isProcessing: boolean
    isSourceLoading: boolean
    isDownloading: boolean
    isStale: boolean
    onScan: () => void
    onFormatChange: (format: ExportFormat) => void
    onDownload: () => void
}

export const ScanResult: FC<ScanResultProps> = ({
    result,
    mode,
    format,
    isProcessing,
    isSourceLoading,
    isDownloading,
    isStale,
    onScan,
    onFormatChange,
    onDownload,
}) => {
    const previewRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = previewRef.current
        if (!canvas || !result) {
            return
        }

        canvas.width = result.width
        canvas.height = result.height

        const context = canvas.getContext('2d')
        if (!context) {
            return
        }

        context.putImageData(new ImageData(result.data, result.width, result.height), 0, 0)
    }, [result])

    return (
        <aside className='rounded-2xl border border-border/80 bg-card p-4 shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto'>
            <div className='flex items-center justify-between gap-2'>
                <h2 className='text-sm font-semibold'>스캔 결과</h2>
                {result &&
                    (isStale ? (
                        <span className='inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700'>
                            <span aria-hidden='true' className='size-1.5 rounded-full bg-amber-500' />
                            변경됨
                        </span>
                    ) : (
                        <span className='inline-flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            <span aria-hidden='true' className='size-1.5 rounded-full bg-emerald-500' />
                            최신
                        </span>
                    ))}
            </div>

            <div className='relative mt-3 flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/40 p-3'>
                {result && (
                    <canvas
                        ref={previewRef}
                        role='img'
                        aria-label='스캔 결과 미리보기'
                        className='mx-auto block h-auto max-h-[400px] w-auto max-w-full rounded-md bg-white shadow-sm'
                    />
                )}
                {!result && !isProcessing && (
                    <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center'>
                        <span className='grid size-12 place-items-center rounded-2xl border border-border bg-card text-muted-foreground shadow-sm'>
                            <ScanLine className='size-5' />
                        </span>
                        <div>
                            <p className='text-sm font-medium'>아직 스캔본이 없습니다</p>
                            <p className='mt-1 max-w-56 text-xs leading-5 text-muted-foreground'>
                                꼭짓점을 문서 모서리에 맞춘 뒤 스캔하기를 눌러 주세요.
                            </p>
                        </div>
                        <Button variant='outline' size='sm' onClick={onScan} disabled={isProcessing || isSourceLoading}>
                            <ScanLine className='size-3.5' />
                            스캔하기
                        </Button>
                    </div>
                )}
                {isProcessing && (
                    <div className='absolute inset-0 z-10 grid place-items-center bg-background/75 backdrop-blur-[1px]'>
                        <div
                            role='status'
                            className='flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-sm'>
                            <Loader2 className='size-3.5 animate-spin text-scan' />
                            스캔하는 중
                        </div>
                    </div>
                )}
            </div>

            {result && (
                <div className='mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                    <span>
                        {SCAN_MODE_LABEL[mode]} · {result.width} × {result.height}px
                    </span>
                    <span>브라우저 처리</span>
                </div>
            )}

            <div className='mt-4 space-y-3'>
                <div className='flex items-center justify-between gap-3'>
                    <span className='text-xs font-medium text-muted-foreground'>저장 형식</span>
                    <SegmentedControl
                        options={EXPORT_FORMAT_OPTIONS}
                        value={format}
                        onChange={onFormatChange}
                        ariaLabel='저장 형식'
                        disabled={!result || isProcessing}
                    />
                </div>
                <Button size='lg' className='w-full' onClick={onDownload} disabled={!result || isProcessing || isDownloading}>
                    {isDownloading ? <Loader2 className='size-4 animate-spin' /> : <Download className='size-4' />}
                    {format === 'png' ? 'PNG로 저장' : 'JPG로 저장'}
                </Button>
                <p className='text-center text-[11px] leading-5 text-muted-foreground'>이미지는 서버로 전송되지 않습니다.</p>
            </div>
        </aside>
    )
}

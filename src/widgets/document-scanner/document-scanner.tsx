'use client'

import { useRef, useState, type ChangeEvent, type FC } from 'react'
import { ArrowUpRight, Crop, ImagePlus, Info, Loader2, RotateCcw, ScanLine, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { CornerEditor } from '@features/corner-editor/corner-editor'
import { PhotoDropzone } from '@features/photo-dropzone/photo-dropzone'
import { ScanResult } from '@features/scan-result/scan-result'
import { INITIAL_INSET_RATIO, SCAN_MODE_OPTIONS, type ExportFormat, type ScanMode } from '@shared/constants/scanner'
import type { Point } from '@shared/lib/geometry'
import { buildExportFileName, canvasToBlob, downloadBlob, imageToCanvas, loadImageFile, readCanvasImage } from '@shared/lib/image'
import { IMAGE_FILE_ACCEPT } from '@shared/lib/image-format'
import { scanImage } from '@shared/lib/scan'
import type { LoadedImage, RgbaImage } from '@shared/types/image'
import { Button } from '@shared/ui/button'
import { SegmentedControl } from '@shared/ui/segmented-control'

const SCAN_PAINT_DELAY_MS = 30

const createInitialPoints = (width: number, height: number): Point[] => {
    const shortestSide = Math.min(width, height)
    const inset = Math.max(1, Math.round(shortestSide * INITIAL_INSET_RATIO))
    const right = width - inset - 1
    const bottom = height - inset - 1

    return [
        { x: inset, y: inset },
        { x: right, y: inset },
        { x: right, y: bottom },
        { x: inset, y: bottom },
    ]
}

const signatureOf = (points: readonly Point[], mode: ScanMode) =>
    `${mode}:${points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join('|')}`

export const DocumentScanner: FC = () => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const scanIdRef = useRef(0)
    const loadIdRef = useRef(0)
    const [source, setSource] = useState<LoadedImage | null>(null)
    const [points, setPoints] = useState<Point[]>([])
    const [mode, setMode] = useState<ScanMode>('color')
    const [format, setFormat] = useState<ExportFormat>('png')
    const [result, setResult] = useState<RgbaImage | null>(null)
    const [resultMode, setResultMode] = useState<ScanMode>('color')
    const [scannedSignature, setScannedSignature] = useState<string | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [isDownloading, setIsDownloading] = useState(false)
    const [isLoadingFile, setIsLoadingFile] = useState(false)

    const isStale = result !== null && scannedSignature !== signatureOf(points, mode)
    const idleScanLabel = isStale ? '다시 스캔' : '스캔하기'
    const isScanBusy = isLoadingFile || isProcessing
    const getScanButtonLabel = () => {
        if (isLoadingFile) {
            return '사진 준비 중'
        }

        if (isProcessing) {
            return '스캔 중'
        }

        return idleScanLabel
    }
    const scanButtonLabel = getScanButtonLabel()

    const handlePick = () => {
        if (isLoadingFile) {
            return
        }

        fileInputRef.current?.click()
    }

    const runScan = async (options?: { mode?: ScanMode }) => {
        if (!source || points.length !== 4 || isLoadingFile) {
            return
        }

        const scanMode = options?.mode ?? mode
        const pointsSnapshot = points
        const scanId = scanIdRef.current + 1
        scanIdRef.current = scanId
        setIsProcessing(true)

        await new Promise<void>((resolve) => window.setTimeout(resolve, SCAN_PAINT_DELAY_MS))

        try {
            const image = readCanvasImage(source.canvas)
            const scanned = scanImage(image, pointsSnapshot, scanMode)

            if (scanIdRef.current !== scanId) {
                return
            }

            setResult(scanned)
            setResultMode(scanMode)
            setScannedSignature(signatureOf(pointsSnapshot, scanMode))
        } catch (error) {
            if (scanIdRef.current !== scanId) {
                return
            }

            toast.error(error instanceof Error ? error.message : '스캔하지 못했습니다.')
        } finally {
            if (scanIdRef.current === scanId) {
                setIsProcessing(false)
            }
        }
    }

    const handleFile = async (file: File) => {
        const loadId = loadIdRef.current + 1
        loadIdRef.current = loadId
        scanIdRef.current += 1
        setIsProcessing(false)
        setIsLoadingFile(true)

        try {
            const loaded = await loadImageFile(file)

            if (loadIdRef.current !== loadId) {
                return
            }

            setSource(loaded)
            setPoints(createInitialPoints(loaded.width, loaded.height))
            setResult(null)
            setScannedSignature(null)
        } catch (error) {
            if (loadIdRef.current !== loadId) {
                return
            }

            toast.error(error instanceof Error ? error.message : '사진을 불러오지 못했습니다.')
        } finally {
            if (loadIdRef.current === loadId) {
                setIsLoadingFile(false)
            }
        }
    }

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.item(0)
        event.target.value = ''

        if (file) {
            void handleFile(file)
        }
    }

    const handleModeChange = (nextMode: ScanMode) => {
        if (isScanBusy) {
            return
        }

        setMode(nextMode)

        if (result) {
            void runScan({ mode: nextMode })
        }
    }

    const handleResetPoints = () => {
        if (!source || isLoadingFile) {
            return
        }

        setPoints(createInitialPoints(source.width, source.height))
    }

    const handleDownload = async () => {
        if (!source || !result) {
            return
        }

        const fileName = buildExportFileName(source.fileName, format)
        setIsDownloading(true)

        try {
            const blob = await canvasToBlob(imageToCanvas(result), format)
            downloadBlob(blob, fileName)
            toast.success('스캔본을 저장했습니다.', { description: fileName })
        } catch (error) {
            toast.error(error instanceof Error ? error.message : '이미지를 저장하지 못했습니다.')
        } finally {
            setIsDownloading(false)
        }
    }

    return (
        <div className='flex min-h-dvh flex-col'>
            <input
                ref={fileInputRef}
                type='file'
                accept={IMAGE_FILE_ACCEPT}
                tabIndex={-1}
                aria-label='사진 선택'
                className='sr-only'
                onChange={handleInputChange}
            />

            <header className='sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl'>
                <div className='mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5'>
                    <div className='flex items-center gap-2.5'>
                        <span className='grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm'>
                            <svg
                                viewBox='0 0 24 24'
                                aria-hidden='true'
                                className='size-4'
                                fill='none'
                                stroke='currentColor'
                                strokeWidth='1.9'
                                strokeLinecap='round'
                                strokeLinejoin='round'>
                                <path d='M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4' />
                                <rect x='9' y='9' width='6' height='6' rx='1' />
                            </svg>
                        </span>
                        <span className='text-[15px] font-semibold tracking-tight'>스캔프레임</span>
                        <span className='hidden text-[10px] font-medium tracking-[0.16em] text-muted-foreground sm:inline'>DOCUMENT SCANNER</span>
                    </div>
                    {source && (
                        <Button variant='outline' size='sm' onClick={handlePick} disabled={isLoadingFile}>
                            {isLoadingFile ? <Loader2 className='size-3.5 animate-spin' /> : <ImagePlus className='size-3.5' />}
                            {isLoadingFile ? '불러오는 중' : '사진 바꾸기'}
                        </Button>
                    )}
                </div>
            </header>

            {source ? (
                <main className='mx-auto w-full max-w-6xl flex-1 px-5 pt-7 pb-12 sm:pt-10'>
                    <div className='mb-5 flex flex-wrap items-end justify-between gap-4'>
                        <div>
                            <p className='text-[10px] font-semibold tracking-[0.2em] text-scan uppercase'>Corners</p>
                            <h1 className='mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl'>꼭짓점을 맞춰 주세요</h1>
                            <p className='mt-1.5 text-sm text-muted-foreground'>문서의 네 모서리에 핸들을 놓으면 원근이 보정됩니다.</p>
                        </div>
                        <div className='flex items-center gap-2'>
                            <Button variant='ghost' size='sm' onClick={handleResetPoints} disabled={isLoadingFile}>
                                <RotateCcw className='size-3.5' />
                                초기화
                            </Button>
                            <Button aria-busy={isScanBusy} className='min-w-32' onClick={() => void runScan()} disabled={isScanBusy}>
                                {isScanBusy ? <Loader2 className='size-4 animate-spin' /> : <ScanLine className='size-4' />}
                                {scanButtonLabel}
                            </Button>
                        </div>
                    </div>

                    <div className='grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]'>
                        <section className='min-w-0 rounded-2xl border border-border/80 bg-card p-3 shadow-sm'>
                            <div className='mb-3 flex flex-col gap-2.5 px-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3'>
                                <div className='flex min-w-0 items-center gap-2'>
                                    <span className='truncate text-sm font-medium'>{source.fileName}</span>
                                    <span className='shrink-0 text-[11px] text-muted-foreground'>
                                        {source.width} × {source.height}
                                    </span>
                                </div>
                                <div className='flex shrink-0 items-center gap-2'>
                                    <span className='text-[11px] font-medium text-muted-foreground'>보정</span>
                                    <SegmentedControl
                                        options={SCAN_MODE_OPTIONS}
                                        value={mode}
                                        onChange={handleModeChange}
                                        ariaLabel='스캔 보정 모드'
                                        disabled={isScanBusy}
                                    />
                                </div>
                            </div>

                            <CornerEditor
                                image={source.canvas}
                                imageWidth={source.width}
                                imageHeight={source.height}
                                points={points}
                                onChange={setPoints}
                            />

                            <p className='mt-3 flex items-start gap-1.5 px-1 text-xs leading-5 text-muted-foreground'>
                                <Info className='mt-0.5 size-3.5 shrink-0 text-scan/70' />
                                <span>
                                    핸들을 드래그해 문서의 네 모서리에 맞춰 주세요.{' '}
                                    <span className='hidden sm:inline'>선택한 핸들은 방향키로 미세 조정할 수 있습니다.</span>
                                </span>
                            </p>
                        </section>

                        <ScanResult
                            result={result}
                            mode={resultMode}
                            format={format}
                            isProcessing={isProcessing}
                            isSourceLoading={isLoadingFile}
                            isDownloading={isDownloading}
                            isStale={isStale}
                            onScan={() => void runScan()}
                            onFormatChange={setFormat}
                            onDownload={() => void handleDownload()}
                        />
                    </div>
                </main>
            ) : (
                <main className='mx-auto w-full max-w-6xl flex-1 px-5 pt-10 pb-16 sm:pt-16'>
                    <div className='grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16'>
                        <section>
                            <span className='inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur'>
                                <span aria-hidden='true' className='size-1.5 rounded-full bg-scan' />
                                100% 브라우저 처리 · 서버 업로드 없음
                            </span>
                            <h1 className='mt-5 text-[2rem] leading-[1.16] font-semibold tracking-[-0.035em] sm:text-5xl sm:leading-[1.12]'>
                                비스듬히 찍은 문서도,
                                <br />
                                <span className='text-scan'>네 점</span>이면 반듯하게.
                            </h1>
                            <p className='mt-5 max-w-lg text-[15px] leading-7 text-muted-foreground'>
                                사진을 올리고 문서의 네 꼭짓점을 드래그하세요. 원근 변환으로 평평한 사각형 스캔본을 만들고 PNG 또는 JPG로 저장합니다.
                            </p>
                            <ul className='mt-9 grid gap-5 sm:grid-cols-3'>
                                <li className='flex gap-3 sm:flex-col'>
                                    <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-card text-scan shadow-xs'>
                                        <Crop className='size-4' />
                                    </span>
                                    <div>
                                        <p className='text-[13px] font-medium'>4점 원근 보정</p>
                                        <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                                            문서 스캐너의 변환 방식을 브라우저로 옮겼습니다.
                                        </p>
                                    </div>
                                </li>
                                <li className='flex gap-3 sm:flex-col'>
                                    <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-card text-scan shadow-xs'>
                                        <SlidersHorizontal className='size-4' />
                                    </span>
                                    <div>
                                        <p className='text-[13px] font-medium'>컬러 · 그레이 · 흑백</p>
                                        <p className='mt-1 text-xs leading-5 text-muted-foreground'>흑백은 적응형 임계값으로 종이처럼 보정합니다.</p>
                                    </div>
                                </li>
                                <li className='flex gap-3 sm:flex-col'>
                                    <span className='grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-card text-scan shadow-xs'>
                                        <ShieldCheck className='size-4' />
                                    </span>
                                    <div>
                                        <p className='text-[13px] font-medium'>기기 안에서만 처리</p>
                                        <p className='mt-1 text-xs leading-5 text-muted-foreground'>이미지를 서버로 보내지 않습니다.</p>
                                    </div>
                                </li>
                            </ul>
                        </section>
                        <PhotoDropzone onFile={(file) => void handleFile(file)} onPick={handlePick} isLoading={isLoadingFile} />
                    </div>
                </main>
            )}

            <footer className='border-t border-border/60'>
                <div className='mx-auto flex w-full max-w-6xl flex-col gap-1.5 px-5 py-6 text-[11px] leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between'>
                    <p>이미지는 브라우저 안에서만 처리됩니다.</p>
                    <p>
                        참고 구현{' '}
                        <a
                            className='inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground'
                            href='https://github.com/andrewdcampbell/OpenCV-Document-Scanner'
                            target='_blank'
                            rel='noreferrer'>
                            OpenCV-Document-Scanner
                            <ArrowUpRight className='size-3' />
                        </a>
                    </p>
                </div>
            </footer>
        </div>
    )
}

'use client'

import { useRef, useState, type ChangeEvent, type FC, type MouseEvent } from 'react'
import { ImagePlus, Loader2, RotateCcw, ScanLine } from 'lucide-react'
import { toast } from 'sonner'
import { CornerEditor } from '@features/corner-editor/corner-editor'
import { PhotoDropzone } from '@features/photo-dropzone/photo-dropzone'
import { SavePanel } from '@features/save-panel/save-panel'
import { INITIAL_INSET_RATIO, MAX_UPLOAD_MB, SCAN_MODES, type ScanMode } from '@shared/constants/scanner'
import { IMAGE_LOAD_ERROR_KEY, SCAN_ERROR_KEY } from '@shared/i18n/error-keys'
import { LOCALE_PATH, type Locale } from '@shared/i18n/locale'
import type { TranslationKey } from '@shared/i18n/messages/en'
import { SCAN_MODE_KEY } from '@shared/i18n/scan-mode-keys'
import { useI18n } from '@shared/i18n/use-i18n'
import { ImageLoadError, ScanError } from '@shared/lib/errors'
import type { Point } from '@shared/lib/geometry'
import { loadImageFile, readCanvasImage } from '@shared/lib/image'
import { IMAGE_FILE_ACCEPT } from '@shared/lib/image-format'
import { scanImage } from '@shared/lib/scan'
import { REPOSITORY_URL } from '@shared/seo/site'
import type { LoadedImage, RgbaImage } from '@shared/types/image'
import { Button } from '@shared/ui/button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { LanguageSwitcher } from '@shared/ui/language-switcher'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SeoContent } from '@widgets/seo-content/seo-content'

const SCAN_PAINT_DELAY_MS = 30

const FEATURES = [
    { titleKey: 'hero.feature1.title', bodyKey: 'hero.feature1.body' },
    { titleKey: 'hero.feature2.title', bodyKey: 'hero.feature2.body' },
    { titleKey: 'hero.feature3.title', bodyKey: 'hero.feature3.body' },
] as const satisfies readonly { titleKey: TranslationKey; bodyKey: TranslationKey }[]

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
    const { locale, setLocale, t } = useI18n()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const scanIdRef = useRef(0)
    const loadIdRef = useRef(0)
    const [source, setSource] = useState<LoadedImage | null>(null)
    const [points, setPoints] = useState<Point[]>([])
    const [mode, setMode] = useState<ScanMode>('color')
    const [result, setResult] = useState<RgbaImage | null>(null)
    const [resultMode, setResultMode] = useState<ScanMode>('color')
    const [resultVersion, setResultVersion] = useState(0)
    const [scannedSignature, setScannedSignature] = useState<string | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [isLoadingFile, setIsLoadingFile] = useState(false)
    const [isHomeDialogOpen, setIsHomeDialogOpen] = useState(false)

    const isStale = result !== null && scannedSignature !== signatureOf(points, mode)
    const isScanBusy = isLoadingFile || isProcessing
    const modeOptions = SCAN_MODES.map((value) => ({ value, label: t(SCAN_MODE_KEY[value]) }))
    const getScanButtonLabel = () => {
        if (isLoadingFile) {
            return t('editor.preparingScan')
        }

        if (isProcessing) {
            return t('editor.scanning')
        }

        return isStale ? t('editor.scanAgain') : t('editor.scan')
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
            setResultVersion((value) => value + 1)
            setScannedSignature(signatureOf(pointsSnapshot, scanMode))
        } catch (error) {
            if (scanIdRef.current !== scanId) {
                return
            }

            toast.error(error instanceof ScanError ? t(SCAN_ERROR_KEY[error.code]) : t('errors.scanFailed'))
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

            toast.error(error instanceof ImageLoadError ? t(IMAGE_LOAD_ERROR_KEY[error.code], { size: MAX_UPLOAD_MB }) : t('errors.fileLoad'))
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

    const handleBrandClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (!source) {
            return
        }

        event.preventDefault()
        setIsHomeDialogOpen(true)
    }

    const handleHomeConfirm = () => {
        scanIdRef.current += 1
        loadIdRef.current += 1
        setIsProcessing(false)
        setIsLoadingFile(false)
        setIsHomeDialogOpen(false)
        setSource(null)
        setPoints([])
        setResult(null)
        setScannedSignature(null)
    }

    const handleLocaleChange = (nextLocale: Locale) => {
        if (nextLocale === locale) {
            return
        }

        setLocale(nextLocale)

        if (!source) {
            window.location.assign(LOCALE_PATH[nextLocale])
        }
    }

    return (
        <div className='flex min-h-dvh flex-col'>
            <input
                ref={fileInputRef}
                type='file'
                accept={IMAGE_FILE_ACCEPT}
                tabIndex={-1}
                aria-label={t('dropzone.select')}
                className='sr-only'
                onChange={handleInputChange}
            />

            <header className='sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md'>
                <div className='mx-auto flex h-12 w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-4 wide-flush-left wide-flush-right'>
                    <a
                        href={LOCALE_PATH[locale]}
                        aria-label={t('brand.name')}
                        onClick={handleBrandClick}
                        className='flex min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-scan'>
                        <span className='grid size-6 shrink-0 place-items-center rounded-[2px] bg-foreground text-background'>
                            <svg
                                viewBox='0 0 24 24'
                                aria-hidden='true'
                                className='size-3.5'
                                fill='none'
                                stroke='currentColor'
                                strokeWidth='1.9'
                                strokeLinecap='round'
                                strokeLinejoin='round'>
                                <path d='M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4' />
                                <rect x='9' y='9' width='6' height='6' rx='1' />
                            </svg>
                        </span>
                        <span className='max-w-[9rem] text-[10px] leading-[1.15] font-semibold tracking-[0.16em] text-foreground uppercase sm:max-w-none'>
                            Photo Scanner <span className='text-scan'>&</span> Cropper
                        </span>
                        <span className='hidden text-[9px] tracking-[0.16em] text-muted-foreground uppercase md:inline'>{t('brand.tagline')}</span>
                    </a>

                    <div className='flex shrink-0 items-center gap-1'>
                        <LanguageSwitcher onLocaleChange={handleLocaleChange} />
                        <a
                            href={REPOSITORY_URL}
                            target='_blank'
                            rel='noopener noreferrer'
                            aria-label={t('header.repository')}
                            className='grid size-7 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-scan'>
                            <svg viewBox='0 0 24 24' aria-hidden='true' className='size-3.5' fill='currentColor'>
                                <path d='M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.16-.02-2.1-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z' />
                            </svg>
                        </a>
                        {source && (
                            <>
                                <span aria-hidden='true' className='mx-1 h-4 w-px bg-border' />
                                <Button variant='outline' size='sm' onClick={handlePick} disabled={isLoadingFile}>
                                    {isLoadingFile ? <Loader2 className='size-3 animate-spin' /> : <ImagePlus className='size-3' />}
                                    {isLoadingFile ? t('header.loadingPhoto') : t('header.replacePhoto')}
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {source ? (
                <main className='mx-auto flex w-full max-w-[1600px] flex-1 flex-col border-x border-border'>
                    <div className='relative flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 sm:px-4 lg:grid lg:h-14 lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:py-0 xl:h-16'>
                        <div className='flex min-w-0 flex-col items-start gap-0.5 lg:col-start-2 lg:items-center lg:whitespace-nowrap lg:text-center'>
                            <span className='text-[9px] leading-none font-medium tracking-[0.16em] text-muted-foreground uppercase'>
                                {t('editor.eyebrow')}
                            </span>
                            <h1 className='text-sm leading-tight font-medium tracking-tight sm:text-base'>{t('editor.title')}</h1>
                            <p className='hidden text-[10px] leading-none text-muted-foreground xl:block'>{t('editor.subtitle')}</p>
                        </div>
                        <div className='flex items-center gap-1.5 lg:col-start-3 lg:justify-self-end'>
                            <Button variant='ghost' size='sm' onClick={handleResetPoints} disabled={isLoadingFile}>
                                <RotateCcw className='size-3' />
                                {t('editor.reset')}
                            </Button>
                            <Button aria-busy={isScanBusy} className='min-w-24' onClick={() => void runScan()} disabled={isScanBusy}>
                                {isScanBusy ? <Loader2 className='size-3.5 animate-spin' /> : <ScanLine className='size-3.5' />}
                                {scanButtonLabel}
                            </Button>
                        </div>
                    </div>

                    <div className='grid flex-1 lg:grid-cols-[minmax(0,1fr)_360px]'>
                        <section className='flex min-w-0 flex-col border-b border-border lg:border-r lg:border-b-0'>
                            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2'>
                                <div className='flex min-w-0 items-center gap-2'>
                                    <span className='max-w-[44vw] truncate font-mono text-[11px] sm:max-w-none'>{source.fileName}</span>
                                    <span className='shrink-0 font-mono text-[10px] text-muted-foreground'>
                                        {source.width} × {source.height}
                                    </span>
                                </div>
                                <div className='flex shrink-0 items-center gap-2'>
                                    <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                        {t('editor.modeLabel')}
                                    </span>
                                    <SegmentedControl
                                        options={modeOptions}
                                        value={mode}
                                        onChange={handleModeChange}
                                        ariaLabel={t('editor.modeLabel')}
                                        disabled={isScanBusy}
                                        className='w-[182px]'
                                    />
                                </div>
                            </div>

                            <div className='flex flex-1 flex-col bg-[#14110f] p-2 sm:p-3'>
                                <CornerEditor
                                    image={source.canvas}
                                    imageWidth={source.width}
                                    imageHeight={source.height}
                                    points={points}
                                    onChange={setPoints}
                                />
                            </div>

                            <div className='flex items-start gap-2 border-t border-border px-3 py-2 text-[10px] leading-4 text-muted-foreground'>
                                <span aria-hidden='true' className='mt-1.5 size-1 shrink-0 bg-scan' />
                                <span>
                                    {t('editor.hint')} <span className='hidden sm:inline'>{t('editor.hintKeyboard')}</span>
                                </span>
                            </div>
                        </section>

                        <SavePanel
                            result={result}
                            resultVersion={resultVersion}
                            mode={resultMode}
                            sourceFileName={source.fileName}
                            isProcessing={isProcessing}
                            isSourceLoading={isLoadingFile}
                            isStale={isStale}
                            onScan={() => void runScan()}
                        />
                    </div>
                </main>
            ) : (
                <main className='mx-auto flex w-full max-w-[1600px] flex-1 flex-col border-x border-border'>
                    <div className='grid w-full lg:min-h-[calc(100dvh-3rem)] lg:grid-cols-[1.06fr_0.94fr]'>
                        <section className='flex flex-col justify-between border-b border-border px-4 py-8 sm:px-6 lg:border-r lg:border-b-0 lg:px-8 lg:py-10'>
                            <div>
                                <span className='inline-flex items-center gap-2 text-[9px] font-medium tracking-[0.16em] text-muted-foreground uppercase'>
                                    <span aria-hidden='true' className='size-1.5 bg-scan' />
                                    {t('hero.badge')}
                                </span>
                                <h1 className='mt-8 max-w-[20ch] text-[2rem] leading-[1.02] font-medium tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[2.8rem] xl:text-[3.8rem]'>
                                    <span className='block'>{t('hero.titleLine1')}</span>
                                    <span className='block'>
                                        <span className='text-scan'>{t('hero.titleAccent')}</span>
                                        {t('hero.titleRest')}
                                    </span>
                                </h1>
                                <p className='mt-6 max-w-[48ch] text-[13px] leading-6 text-muted-foreground'>{t('hero.description')}</p>
                            </div>

                            <ul className='mt-12 grid border-t border-border sm:grid-cols-3'>
                                {FEATURES.map((feature, index) => (
                                    <li
                                        key={feature.titleKey}
                                        className='flex flex-col gap-2 border-b border-border py-3 sm:border-b-0 sm:border-r sm:px-3 sm:first:pl-0 sm:last:border-r-0 sm:last:pr-0'>
                                        <span className='font-mono text-[9px] text-scan'>0{index + 1}</span>
                                        <span className='text-[11px] font-medium'>{t(feature.titleKey)}</span>
                                        <span className='text-[10px] leading-4 text-muted-foreground'>{t(feature.bodyKey)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <PhotoDropzone onFile={(file) => void handleFile(file)} onPick={handlePick} isLoading={isLoadingFile} />
                    </div>
                    <SeoContent />
                </main>
            )}

            <ConfirmDialog
                open={isHomeDialogOpen}
                onOpenChange={setIsHomeDialogOpen}
                title={t('home.dialogTitle')}
                description={t('home.dialogBody')}
                cancelLabel={t('home.dialogCancel')}
                confirmLabel={t('home.dialogConfirm')}
                onConfirm={handleHomeConfirm}
            />
        </div>
    )
}

import type { ExportFormat } from '@shared/constants/scanner'
import { JPEG_QUALITY, MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from '@shared/constants/scanner'
import { convertHeicToJpeg } from '@shared/lib/decode-heic'
import { decodeTiff } from '@shared/lib/decode-tiff'
import { detectImageFormat, IMAGE_FORMATS_LABEL, isSupportedImageFormat } from '@shared/lib/image-format'
import type { LoadedImage, RgbaImage } from '@shared/types/image'

const URL_REVOKE_DELAY_MS = 1000
const WHITE = '#ffffff'

const createLoadedImage = (
    sourceWidth: number,
    sourceHeight: number,
    fileName: string,
    draw: (context: CanvasRenderingContext2D, width: number, height: number) => void,
): LoadedImage => {
    if (sourceWidth <= 0 || sourceHeight <= 0) {
        throw new Error('이미지 크기를 읽을 수 없습니다.')
    }

    const longestEdge = Math.max(sourceWidth, sourceHeight)
    const scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge)
    const width = Math.max(1, Math.round(sourceWidth * scale))
    const height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d', { willReadFrequently: true })

    if (!context) {
        throw new Error('이미지를 준비할 수 없습니다.')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    draw(context, width, height)

    return { canvas, width, height, fileName }
}

const decodeWithImageElement = async (blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob)

    try {
        const image = new Image()
        image.src = objectUrl
        await image.decode()
        return image
    } finally {
        URL.revokeObjectURL(objectUrl)
    }
}

const decodeWithImageElementOrNull = async (blob: Blob) => {
    try {
        return await decodeWithImageElement(blob)
    } catch {
        return null
    }
}

const createLoadedImageFromElement = (image: HTMLImageElement, fileName: string) =>
    createLoadedImage(image.naturalWidth, image.naturalHeight, fileName, (context, width, height) => {
        context.drawImage(image, 0, 0, width, height)
    })

const createLoadedImageFromRgba = (image: RgbaImage, fileName: string) =>
    createLoadedImage(image.width, image.height, fileName, (context, width, height) => {
        if (width === image.width && height === image.height) {
            context.putImageData(new ImageData(image.data, image.width, image.height), 0, 0)
            return
        }

        const fullCanvas = document.createElement('canvas')
        fullCanvas.width = image.width
        fullCanvas.height = image.height

        const fullContext = fullCanvas.getContext('2d')

        if (!fullContext) {
            throw new Error('이미지를 준비할 수 없습니다.')
        }

        fullContext.putImageData(new ImageData(image.data, image.width, image.height), 0, 0)
        context.drawImage(fullCanvas, 0, 0, width, height)
    })

export const loadImageFile = async (file: File): Promise<LoadedImage> => {
    const format = detectImageFormat(file)

    if (!isSupportedImageFormat(format)) {
        throw new Error(`지원하지 않는 이미지 형식입니다. ${IMAGE_FORMATS_LABEL} 파일을 사용해 주세요.`)
    }

    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`이미지가 너무 큽니다. ${MAX_UPLOAD_MB}MB 이하 파일을 사용해 주세요.`)
    }

    const nativeImage = await decodeWithImageElementOrNull(file)

    if (nativeImage) {
        return createLoadedImageFromElement(nativeImage, file.name)
    }

    if (format === 'heic') {
        const converted = await convertHeicToJpeg(file)
        const convertedImage = await decodeWithImageElementOrNull(converted)

        if (convertedImage) {
            return createLoadedImageFromElement(convertedImage, file.name)
        }

        throw new Error('HEIC/HEIF 이미지를 변환하지 못했습니다. JPG로 변환해 주세요.')
    }

    if (format === 'tiff') {
        const decoded = await decodeTiff(file)
        return createLoadedImageFromRgba(decoded, file.name)
    }

    throw new Error(`이 브라우저에서 이미지를 열 수 없습니다. ${IMAGE_FORMATS_LABEL} 파일을 사용해 주세요.`)
}

export const readCanvasImage = (canvas: HTMLCanvasElement): RgbaImage => {
    const context = canvas.getContext('2d', { willReadFrequently: true })

    if (!context) {
        throw new Error('이미지를 읽을 수 없습니다.')
    }

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)

    return { width: imageData.width, height: imageData.height, data: imageData.data }
}

export const imageToCanvas = (image: RgbaImage) => {
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height

    const context = canvas.getContext('2d')

    if (!context) {
        throw new Error('이미지를 만들 수 없습니다.')
    }

    const imageData = new ImageData(image.data, image.width, image.height)
    context.putImageData(imageData, 0, 0)

    return canvas
}

const withWhiteBackground = (canvas: HTMLCanvasElement) => {
    const target = document.createElement('canvas')
    target.width = canvas.width
    target.height = canvas.height

    const context = target.getContext('2d')

    if (!context) {
        throw new Error('이미지를 변환할 수 없습니다.')
    }

    context.fillStyle = WHITE
    context.fillRect(0, 0, target.width, target.height)
    context.drawImage(canvas, 0, 0)

    return target
}

export const canvasToBlob = async (canvas: HTMLCanvasElement, format: ExportFormat) => {
    const source = format === 'jpeg' ? withWhiteBackground(canvas) : canvas
    const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png'

    return new Promise<Blob>((resolve, reject) => {
        source.toBlob(
            (blob) => {
                if (blob) {
                    resolve(blob)
                    return
                }

                reject(new Error('이미지를 변환하지 못했습니다.'))
            },
            mimeType,
            JPEG_QUALITY,
        )
    })
}

export const buildExportFileName = (fileName: string, format: ExportFormat) => {
    const baseName = fileName
        .replace(/\.[^./\\]+$/, '')
        .replace(/[\\/:*?"<>|]/g, '-')
        .trim()
        .slice(0, 80)
    const extension = format === 'jpeg' ? 'jpg' : 'png'

    return `${baseName || 'scan'}-scan.${extension}`
}

export const downloadBlob = (blob: Blob, fileName: string) => {
    const objectUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = fileName
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), URL_REVOKE_DELAY_MS)
}

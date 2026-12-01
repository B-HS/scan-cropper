import type { ExportFormat } from '@shared/constants/scanner'
import { JPEG_QUALITY, MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from '@shared/constants/scanner'
import type { LoadedImage, RgbaImage } from '@shared/types/image'

const UNSUPPORTED_IMAGE_TYPE = 'image/svg+xml'
const URL_REVOKE_DELAY_MS = 1000
const WHITE = '#ffffff'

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

export const loadImageFile = async (file: File): Promise<LoadedImage> => {
    if (file.type === UNSUPPORTED_IMAGE_TYPE || !file.type.startsWith('image/')) {
        throw new Error('이미지 파일만 불러올 수 있습니다. JPG, PNG, WEBP를 사용해 주세요.')
    }

    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`이미지가 너무 큽니다. ${MAX_UPLOAD_MB}MB 이하 파일을 사용해 주세요.`)
    }

    const objectUrl = URL.createObjectURL(file)

    try {
        const image = new Image()
        image.src = objectUrl

        try {
            await image.decode()
        } catch {
            throw new Error('이 브라우저에서 열 수 없는 이미지입니다. JPG 또는 PNG로 변환해 주세요.')
        }

        const longestEdge = Math.max(image.naturalWidth, image.naturalHeight)
        const scale = Math.min(1, MAX_IMAGE_EDGE / longestEdge)
        const width = Math.max(1, Math.round(image.naturalWidth * scale))
        const height = Math.max(1, Math.round(image.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const context = canvas.getContext('2d', { willReadFrequently: true })

        if (!context) {
            throw new Error('이미지를 준비할 수 없습니다.')
        }

        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, 0, 0, width, height)

        return { canvas, width, height, fileName: file.name }
    } finally {
        URL.revokeObjectURL(objectUrl)
    }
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

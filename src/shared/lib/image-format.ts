export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'avif' | 'heic' | 'tiff' | 'gif' | 'bmp' | 'ico' | 'svg' | 'other' | 'unknown'

const FORMAT_BY_EXTENSION: Record<string, ImageFormat> = {
    jpg: 'jpeg',
    jpeg: 'jpeg',
    jpe: 'jpeg',
    png: 'png',
    webp: 'webp',
    avif: 'avif',
    heic: 'heic',
    heif: 'heic',
    heics: 'heic',
    heifs: 'heic',
    hif: 'heic',
    tif: 'tiff',
    tiff: 'tiff',
    gif: 'gif',
    bmp: 'bmp',
    dib: 'bmp',
    ico: 'ico',
    svg: 'svg',
}

const FORMAT_BY_MIME: Record<string, ImageFormat> = {
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpeg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heic',
    'image/heic-sequence': 'heic',
    'image/heif-sequence': 'heic',
    'image/tiff': 'tiff',
    'image/x-tiff': 'tiff',
    'image/gif': 'gif',
    'image/bmp': 'bmp',
    'image/x-bmp': 'bmp',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
    'image/svg+xml': 'svg',
}

export const IMAGE_FORMATS_LABEL = 'JPG · PNG · WEBP · AVIF · HEIC · TIFF · BMP · GIF · ICO'

export const IMAGE_FILE_ACCEPT = 'image/*,.heic,.heif,.heics,.heifs,.hif,.tif,.tiff,.avif'

export const detectImageFormat = (file: Pick<File, 'name' | 'type'>): ImageFormat => {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    const byExtension = FORMAT_BY_EXTENSION[extension]
    const byMime = FORMAT_BY_MIME[file.type]

    if (byMime === 'svg' || byExtension === 'svg') {
        return 'svg'
    }

    if (byMime) {
        return byMime
    }

    if (byExtension) {
        return byExtension
    }

    return file.type.startsWith('image/') ? 'other' : 'unknown'
}

export const isSupportedImageFormat = (format: ImageFormat) => format !== 'svg' && format !== 'unknown'

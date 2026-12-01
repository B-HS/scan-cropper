import type { IFD } from 'utif'
import type { RgbaImage } from '@shared/types/image'

const MAX_TIFF_PIXELS = 40_000_000
const CHANNEL_COUNT = 4

type UtifApi = {
    decode: typeof import('utif').decode
    decodeImage: typeof import('utif').decodeImage
    toRGBA8: typeof import('utif').toRGBA8
}

const isUtifApi = (value: unknown): value is UtifApi => {
    if (typeof value !== 'object' || value === null) {
        return false
    }

    if (!('decode' in value) || typeof value.decode !== 'function') {
        return false
    }

    if (!('decodeImage' in value) || typeof value.decodeImage !== 'function') {
        return false
    }

    if (!('toRGBA8' in value) || typeof value.toRGBA8 !== 'function') {
        return false
    }

    return true
}

const loadUtif = async (): Promise<UtifApi> => {
    const loaded: unknown = await import('utif')

    if (isUtifApi(loaded)) {
        return loaded
    }

    if (typeof loaded === 'object' && loaded !== null && 'default' in loaded && isUtifApi(loaded.default)) {
        return loaded.default
    }

    throw new Error('TIFF 디코더를 불러오지 못했습니다.')
}

const pickLargestIfd = (ifds: IFD[]) =>
    ifds.reduce((largest, current) => (current.width * current.height > largest.width * largest.height ? current : largest))

export const decodeTiff = async (file: File): Promise<RgbaImage> => {
    try {
        const UTIF = await loadUtif()
        const buffer = await file.arrayBuffer()
        const ifds = UTIF.decode(buffer)

        if (ifds.length === 0) {
            throw new Error('TIFF 이미지에 페이지가 없습니다.')
        }

        const ifd = pickLargestIfd(ifds)

        if (ifd.width * ifd.height > MAX_TIFF_PIXELS) {
            throw new Error('TIFF 이미지가 너무 큽니다.')
        }

        UTIF.decodeImage(buffer, ifd)
        const rgba = UTIF.toRGBA8(ifd)

        if (ifd.width <= 0 || ifd.height <= 0 || rgba.length !== ifd.width * ifd.height * CHANNEL_COUNT) {
            throw new Error('TIFF 픽셀 데이터를 읽을 수 없습니다.')
        }

        return {
            width: ifd.width,
            height: ifd.height,
            data: new Uint8ClampedArray(rgba),
        }
    } catch {
        throw new Error('TIFF 이미지를 변환하지 못했습니다. JPG 또는 PNG로 변환해 주세요.')
    }
}

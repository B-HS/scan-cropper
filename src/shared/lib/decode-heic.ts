const HEIC_CONVERSION_QUALITY = 0.95

export const convertHeicToJpeg = async (file: File) => {
    try {
        const { default: heic2any } = await import('heic2any')
        const converted = await heic2any({
            blob: file,
            toType: 'image/jpeg',
            quality: HEIC_CONVERSION_QUALITY,
        })
        const blob = Array.isArray(converted) ? converted[0] : converted

        if (!blob) {
            throw new Error('HEIC 이미지를 변환하지 못했습니다. JPG로 변환해 주세요.')
        }

        return blob
    } catch {
        throw new Error('HEIC/HEIF 이미지를 변환하지 못했습니다. JPG로 변환해 주세요.')
    }
}

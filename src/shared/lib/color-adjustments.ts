export type ColorAdjustments = {
    exposure: number
    contrast: number
    highlights: number
    shadows: number
    whites: number
    blacks: number
    brightness: number
    gamma: number
    temperature: number
    tint: number
    vibrance: number
    saturation: number
    hue: number
    sharpen: number
    clarity: number
    vignette: number
    grain: number
    fade: number
}

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
    exposure: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    brightness: 0,
    gamma: 1,
    temperature: 0,
    tint: 0,
    vibrance: 0,
    saturation: 0,
    hue: 0,
    sharpen: 0,
    clarity: 0,
    vignette: 0,
    grain: 0,
    fade: 0,
}

const ADJUSTMENT_KEYS = Object.keys(DEFAULT_COLOR_ADJUSTMENTS) as (keyof ColorAdjustments)[]
const TONE_LUT_SIZE = 256
const TONE_LUT_LENGTH = TONE_LUT_SIZE * TONE_LUT_SIZE

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)
const clamp255 = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value)

const smoothstep = (edge0: number, edge1: number, value: number) => {
    const t = clamp01((value - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
}

export const isDefaultColorAdjustments = (adjustments: ColorAdjustments) =>
    ADJUSTMENT_KEYS.every((key) => adjustments[key] === DEFAULT_COLOR_ADJUSTMENTS[key])

const buildToneLut = (adjustments: ColorAdjustments) => {
    const lut = new Uint8ClampedArray(TONE_LUT_LENGTH)
    const contrast = adjustments.contrast / 100
    const highlights = adjustments.highlights / 100
    const shadows = adjustments.shadows / 100
    const whites = adjustments.whites / 100
    const blacks = adjustments.blacks / 100
    const brightness = adjustments.brightness / 100
    const gamma = adjustments.gamma
    const fade = adjustments.fade / 100

    for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
        const channel = value / 255

        for (let luma = 0; luma < TONE_LUT_SIZE; luma += 1) {
            const luminance = luma / 255
            let adjusted = channel
            adjusted += shadows * 0.35 * (1 - smoothstep(0, 0.55, luminance))
            adjusted += highlights * 0.35 * smoothstep(0.45, 1, luminance)
            adjusted += whites * 0.35 * smoothstep(0.65, 1, luminance)
            adjusted += blacks * 0.35 * (1 - smoothstep(0, 0.35, luminance))
            adjusted = (adjusted - 0.5) * (1 + contrast) + 0.5
            adjusted += brightness * 0.25
            adjusted = Math.pow(clamp01(adjusted), gamma)
            adjusted += (0.5 - adjusted) * fade * 0.6
            lut[value * TONE_LUT_SIZE + luma] = clamp01(adjusted) * 255
        }
    }

    return lut
}

const boxBlurRgba = (source: Uint8ClampedArray<ArrayBuffer>, width: number, height: number) => {
    const temp = new Uint8ClampedArray(source.length)
    const output = new Uint8ClampedArray(source.length)

    for (let y = 0; y < height; y += 1) {
        const row = y * width

        for (let x = 0; x < width; x += 1) {
            const left = x === 0 ? 0 : x - 1
            const right = x === width - 1 ? width - 1 : x + 1
            const target = (row + x) * 4

            for (let channel = 0; channel < 3; channel += 1) {
                temp[target + channel] = (source[(row + left) * 4 + channel] + source[target + channel] + source[(row + right) * 4 + channel]) / 3
            }

            temp[target + 3] = source[target + 3]
        }
    }

    for (let y = 0; y < height; y += 1) {
        const top = y === 0 ? 0 : y - 1
        const bottom = y === height - 1 ? height - 1 : y + 1

        for (let x = 0; x < width; x += 1) {
            const target = (y * width + x) * 4

            for (let channel = 0; channel < 3; channel += 1) {
                output[target + channel] =
                    (temp[(top * width + x) * 4 + channel] + temp[target + channel] + temp[(bottom * width + x) * 4 + channel]) / 3
            }

            output[target + 3] = source[target + 3]
        }
    }

    return output
}

export const adjustRgba = (data: Uint8ClampedArray<ArrayBuffer>, width: number, height: number, adjustments: ColorAdjustments) => {
    if (width <= 0 || height <= 0 || data.length < width * height * 4 || isDefaultColorAdjustments(adjustments)) {
        return
    }

    const detailAmount = (adjustments.sharpen / 100) * 0.8 + (adjustments.clarity / 100) * 0.5

    if (detailAmount > 0) {
        const original = new Uint8ClampedArray(data)
        const blurred = boxBlurRgba(original, width, height)
        const strength = Math.min(1.4, detailAmount)

        for (let index = 0; index < data.length; index += 4) {
            data[index] = original[index] + (original[index] - blurred[index]) * strength
            data[index + 1] = original[index + 1] + (original[index + 1] - blurred[index + 1]) * strength
            data[index + 2] = original[index + 2] + (original[index + 2] - blurred[index + 2]) * strength
            data[index + 3] = original[index + 3]
        }
    }

    const toneLut = buildToneLut(adjustments)
    const exposureFactor = 2 ** adjustments.exposure
    const temperature = adjustments.temperature / 100
    const tint = adjustments.tint / 100
    const whiteBalanceR = (1 + temperature * 0.25) * (1 + tint * 0.05)
    const whiteBalanceG = 1 - tint * 0.1
    const whiteBalanceB = (1 - temperature * 0.25) * (1 + tint * 0.05)
    const saturation = adjustments.saturation / 100
    const vibrance = adjustments.vibrance / 100
    const hasSaturation = saturation !== 0 || vibrance !== 0
    const hueRadians = (adjustments.hue * Math.PI) / 180
    const hueCos = Math.cos(hueRadians)
    const hueSin = Math.sin(hueRadians)
    const hasHue = Math.abs(adjustments.hue) > 0.001
    const hueRR = 0.213 + hueCos * 0.787 - hueSin * 0.213
    const hueRG = 0.715 - hueCos * 0.715 - hueSin * 0.715
    const hueRB = 0.072 - hueCos * 0.072 + hueSin * 0.928
    const hueGR = 0.213 - hueCos * 0.213 + hueSin * 0.143
    const hueGG = 0.715 + hueCos * 0.285 + hueSin * 0.14
    const hueGB = 0.072 - hueCos * 0.072 - hueSin * 0.283
    const hueBR = 0.213 - hueCos * 0.213 - hueSin * 0.787
    const hueBG = 0.715 - hueCos * 0.715 + hueSin * 0.715
    const hueBB = 0.072 + hueCos * 0.928 + hueSin * 0.072
    const vignette = adjustments.vignette / 100
    const grain = adjustments.grain / 100
    const halfWidth = width / 2
    const halfHeight = height / 2

    for (let y = 0; y < height; y += 1) {
        const normalizedY = halfHeight === 0 ? 0 : (y - halfHeight) / halfHeight

        for (let x = 0; x < width; x += 1) {
            const index = (y * width + x) * 4
            let r = clamp255(data[index] * whiteBalanceR * exposureFactor)
            let g = clamp255(data[index + 1] * whiteBalanceG * exposureFactor)
            let b = clamp255(data[index + 2] * whiteBalanceB * exposureFactor)
            const luma = Math.min(255, Math.max(0, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)))
            r = toneLut[Math.round(r) * TONE_LUT_SIZE + luma]
            g = toneLut[Math.round(g) * TONE_LUT_SIZE + luma]
            b = toneLut[Math.round(b) * TONE_LUT_SIZE + luma]

            if (hasSaturation) {
                const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
                const max = Math.max(r, g, b)
                const min = Math.min(r, g, b)
                const currentSaturation = max <= 0 ? 0 : (max - min) / max
                const vibranceAmount = vibrance * (1 - currentSaturation) * 0.8
                const factor = Math.max(0, 1 + saturation + vibranceAmount)
                r = clamp255(luminance + (r - luminance) * factor)
                g = clamp255(luminance + (g - luminance) * factor)
                b = clamp255(luminance + (b - luminance) * factor)
            }

            if (hasHue) {
                const rotatedR = hueRR * r + hueRG * g + hueRB * b
                const rotatedG = hueGR * r + hueGG * g + hueGB * b
                const rotatedB = hueBR * r + hueBG * g + hueBB * b
                r = clamp255(rotatedR)
                g = clamp255(rotatedG)
                b = clamp255(rotatedB)
            }

            if (vignette !== 0) {
                const normalizedX = halfWidth === 0 ? 0 : (x - halfWidth) / halfWidth
                const distanceSquared = Math.min(1, normalizedX * normalizedX + normalizedY * normalizedY)
                const factor = Math.max(0, 1 - vignette * distanceSquared * 0.85)
                r *= factor
                g *= factor
                b *= factor
            }

            if (grain > 0) {
                const seed = Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263)
                const noise = ((((seed ^ (seed >>> 13)) >>> 0) % 1000) / 1000 - 0.5) * grain * 40
                r += noise
                g += noise
                b += noise
            }

            data[index] = r
            data[index + 1] = g
            data[index + 2] = b
        }
    }
}

export const applyColorAdjustments = (context: CanvasRenderingContext2D, width: number, height: number, adjustments: ColorAdjustments) => {
    if (width <= 0 || height <= 0 || isDefaultColorAdjustments(adjustments)) {
        return
    }

    const imageData = context.getImageData(0, 0, width, height)
    adjustRgba(imageData.data, width, height, adjustments)
    context.putImageData(imageData, 0, 0)
}

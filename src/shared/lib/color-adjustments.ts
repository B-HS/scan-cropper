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

export type CurveChannel = 'rgb' | 'red' | 'green' | 'blue'
export type CurvePoint = { x: number; y: number }
export type CurvePoints = CurvePoint[]
export type CurveAdjustments = Record<CurveChannel, CurvePoints>

const createDefaultCurvePoints = (): CurvePoints => [
    { x: 0, y: 0 },
    { x: 0.25, y: 0.25 },
    { x: 0.5, y: 0.5 },
    { x: 0.75, y: 0.75 },
    { x: 1, y: 1 },
]

export const DEFAULT_CURVE_ADJUSTMENTS: CurveAdjustments = {
    rgb: createDefaultCurvePoints(),
    red: createDefaultCurvePoints(),
    green: createDefaultCurvePoints(),
    blue: createDefaultCurvePoints(),
}

export const CURVE_CHANNELS: CurveChannel[] = ['rgb', 'red', 'green', 'blue']

export type ColorMixerRange = 'red' | 'orange' | 'yellow' | 'green' | 'aqua' | 'blue' | 'purple' | 'magenta'
export type ColorMixerValue = {
    hue: number
    saturation: number
    luminance: number
}
export type ColorMixerAdjustments = Record<ColorMixerRange, ColorMixerValue>

export const COLOR_MIXER_RANGES: ColorMixerRange[] = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta']

const createMixerValue = (): ColorMixerValue => ({ hue: 0, saturation: 0, luminance: 0 })

export const DEFAULT_COLOR_MIXER_ADJUSTMENTS: ColorMixerAdjustments = {
    red: createMixerValue(),
    orange: createMixerValue(),
    yellow: createMixerValue(),
    green: createMixerValue(),
    aqua: createMixerValue(),
    blue: createMixerValue(),
    purple: createMixerValue(),
    magenta: createMixerValue(),
}

const isSameCurvePoints = (left: CurvePoints, right: CurvePoints) =>
    left.length === right.length &&
    left.every((point, index) => Math.abs(point.x - right[index].x) < 1e-3 && Math.abs(point.y - right[index].y) < 1e-3)

export const isDefaultCurveAdjustments = (curves: CurveAdjustments) =>
    CURVE_CHANNELS.every((channel) => isSameCurvePoints(curves[channel], DEFAULT_CURVE_ADJUSTMENTS[channel]))

export const isDefaultColorMixer = (mixer: ColorMixerAdjustments) =>
    COLOR_MIXER_RANGES.every((range) => {
        const value = mixer[range]
        return value.hue === 0 && value.saturation === 0 && value.luminance === 0
    })

const ADJUSTMENT_KEYS = Object.keys(DEFAULT_COLOR_ADJUSTMENTS) as (keyof ColorAdjustments)[]
const TONE_LUT_SIZE = 256
const TONE_LUT_LENGTH = TONE_LUT_SIZE * TONE_LUT_SIZE

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)
const clamp255 = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value)

const smoothstep = (edge0: number, edge1: number, value: number) => {
    const t = clamp01((value - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
}

export const createCurveLut = (points: CurvePoints) => {
    const lut = new Uint8ClampedArray(TONE_LUT_SIZE)
    const sorted = [...points].sort((left, right) => left.x - right.x)
    const count = sorted.length

    if (count < 2) {
        for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
            lut[value] = value
        }

        return lut
    }

    const xs = sorted.map((point) => point.x)
    const ys = sorted.map((point) => clamp01(point.y))
    const slopes = new Array<number>(count - 1)

    for (let index = 0; index < count - 1; index += 1) {
        const span = xs[index + 1] - xs[index]
        slopes[index] = span <= 0 ? 0 : (ys[index + 1] - ys[index]) / span
    }

    const tangents = new Array<number>(count)
    tangents[0] = slopes[0] ?? 0
    tangents[count - 1] = slopes[count - 2] ?? 0

    for (let index = 1; index < count - 1; index += 1) {
        const before = slopes[index - 1]
        const after = slopes[index]
        tangents[index] = before * after <= 0 ? 0 : (before + after) / 2
    }

    for (let index = 0; index < count - 1; index += 1) {
        const slope = slopes[index]

        if (slope === 0) {
            tangents[index] = 0
            tangents[index + 1] = 0
            continue
        }

        const alpha = tangents[index] / slope
        const beta = tangents[index + 1] / slope
        const magnitude = alpha * alpha + beta * beta

        if (magnitude > 9) {
            const scale = 3 / Math.sqrt(magnitude)
            tangents[index] = scale * alpha * slope
            tangents[index + 1] = scale * beta * slope
        }
    }

    for (let value = 0; value < TONE_LUT_SIZE; value += 1) {
        const x = value / 255
        let segment = 0

        while (segment < count - 2 && x > xs[segment + 1]) {
            segment += 1
        }

        const start = xs[segment]
        const end = xs[segment + 1]
        const span = end - start
        const t = span <= 0 ? 0 : clamp01((x - start) / span)
        const t2 = t * t
        const t3 = t2 * t
        const startWeight = 2 * t3 - 3 * t2 + 1
        const startTangent = t3 - 2 * t2 + t
        const endWeight = -2 * t3 + 3 * t2
        const endTangent = t3 - t2
        const interpolated =
            startWeight * ys[segment] +
            startTangent * span * tangents[segment] +
            endWeight * ys[segment + 1] +
            endTangent * span * tangents[segment + 1]

        lut[value] = clamp01(interpolated) * 255
    }

    return lut
}

const buildCurveLuts = (curves: CurveAdjustments) => ({
    rgb: createCurveLut(curves.rgb),
    red: createCurveLut(curves.red),
    green: createCurveLut(curves.green),
    blue: createCurveLut(curves.blue),
})

const MIXER_INTERVALS: { left: ColorMixerRange; right: ColorMixerRange; start: number; end: number }[] = [
    { left: 'red', right: 'orange', start: 0, end: 30 },
    { left: 'orange', right: 'yellow', start: 30, end: 60 },
    { left: 'yellow', right: 'green', start: 60, end: 120 },
    { left: 'green', right: 'aqua', start: 120, end: 180 },
    { left: 'aqua', right: 'blue', start: 180, end: 240 },
    { left: 'blue', right: 'purple', start: 240, end: 280 },
    { left: 'purple', right: 'magenta', start: 280, end: 320 },
    { left: 'magenta', right: 'red', start: 320, end: 360 },
]

const MIXER_WEIGHTS = Array.from({ length: 360 }, (_, hue) => {
    const interval = MIXER_INTERVALS.find((candidate) => hue >= candidate.start && hue < candidate.end) ?? MIXER_INTERVALS[0]
    const t = clamp01((hue - interval.start) / (interval.end - interval.start))

    return {
        left: interval.left,
        right: interval.right,
        leftWeight: 1 - t,
        rightWeight: t,
    }
})

const rgbToHsl = (r: number, g: number, b: number) => {
    const red = r / 255
    const green = g / 255
    const blue = b / 255
    const max = Math.max(red, green, blue)
    const min = Math.min(red, green, blue)
    const lightness = (max + min) / 2
    const delta = max - min
    const denominator = 1 - Math.abs(2 * lightness - 1)
    const saturation = delta === 0 || denominator === 0 ? 0 : delta / denominator

    if (delta === 0) {
        return { hue: 0, saturation: 0, lightness }
    }

    let hue: number

    if (max === red) {
        hue = ((green - blue) / delta) % 6
    } else if (max === green) {
        hue = (blue - red) / delta + 2
    } else {
        hue = (red - green) / delta + 4
    }

    hue *= 60

    if (hue < 0) {
        hue += 360
    }

    return { hue, saturation, lightness }
}

const hslToRgb = (hue: number, saturation: number, lightness: number) => {
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
    const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
    const offset = lightness - chroma / 2
    let red = 0
    let green = 0
    let blue = 0

    if (hue < 60) {
        red = chroma
        green = secondary
    } else if (hue < 120) {
        red = secondary
        green = chroma
    } else if (hue < 180) {
        green = chroma
        blue = secondary
    } else if (hue < 240) {
        green = secondary
        blue = chroma
    } else if (hue < 300) {
        red = secondary
        blue = chroma
    } else {
        red = chroma
        blue = secondary
    }

    return {
        red: (red + offset) * 255,
        green: (green + offset) * 255,
        blue: (blue + offset) * 255,
    }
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

export const adjustRgba = (
    data: Uint8ClampedArray<ArrayBuffer>,
    width: number,
    height: number,
    adjustments: ColorAdjustments,
    curves: CurveAdjustments = DEFAULT_CURVE_ADJUSTMENTS,
    mixer: ColorMixerAdjustments = DEFAULT_COLOR_MIXER_ADJUSTMENTS,
) => {
    if (
        width <= 0 ||
        height <= 0 ||
        data.length < width * height * 4 ||
        (isDefaultColorAdjustments(adjustments) && isDefaultCurveAdjustments(curves) && isDefaultColorMixer(mixer))
    ) {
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

    const hasMixer = !isDefaultColorMixer(mixer)
    const hasCurve = !isDefaultCurveAdjustments(curves)
    const curveLuts = hasCurve ? buildCurveLuts(curves) : null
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

            if (hasMixer) {
                const hsl = rgbToHsl(r, g, b)

                if (hsl.saturation > 0.01) {
                    const weights = MIXER_WEIGHTS[Math.min(359, Math.max(0, Math.round(hsl.hue)))]
                    const left = mixer[weights.left]
                    const right = mixer[weights.right]
                    const hueShift = (left.hue * weights.leftWeight + right.hue * weights.rightWeight) * 0.4
                    const saturationShift = (left.saturation * weights.leftWeight + right.saturation * weights.rightWeight) / 100
                    const luminanceShift = (left.luminance * weights.leftWeight + right.luminance * weights.rightWeight) / 100
                    const mixed = hslToRgb(
                        (hsl.hue + hueShift + 360) % 360,
                        clamp01(hsl.saturation * (1 + saturationShift)),
                        clamp01(hsl.lightness + luminanceShift * 0.35),
                    )
                    r = mixed.red
                    g = mixed.green
                    b = mixed.blue
                }
            }

            if (curveLuts) {
                r = curveLuts.rgb[Math.min(255, Math.max(0, Math.round(r)))]
                g = curveLuts.rgb[Math.min(255, Math.max(0, Math.round(g)))]
                b = curveLuts.rgb[Math.min(255, Math.max(0, Math.round(b)))]
                r = curveLuts.red[Math.min(255, Math.max(0, Math.round(r)))]
                g = curveLuts.green[Math.min(255, Math.max(0, Math.round(g)))]
                b = curveLuts.blue[Math.min(255, Math.max(0, Math.round(b)))]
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

export const applyColorAdjustments = (
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    adjustments: ColorAdjustments,
    curves: CurveAdjustments = DEFAULT_CURVE_ADJUSTMENTS,
    mixer: ColorMixerAdjustments = DEFAULT_COLOR_MIXER_ADJUSTMENTS,
) => {
    if (width <= 0 || height <= 0 || (isDefaultColorAdjustments(adjustments) && isDefaultCurveAdjustments(curves) && isDefaultColorMixer(mixer))) {
        return
    }

    const imageData = context.getImageData(0, 0, width, height)
    adjustRgba(imageData.data, width, height, adjustments, curves, mixer)
    context.putImageData(imageData, 0, 0)
}

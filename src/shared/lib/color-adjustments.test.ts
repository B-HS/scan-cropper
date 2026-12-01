import { describe, expect, test } from 'bun:test'
import {
    adjustRgba,
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    DEFAULT_CURVE_ADJUSTMENTS,
    isDefaultColorAdjustments,
    isDefaultColorMixer,
    isDefaultCurveAdjustments,
    type ColorAdjustments,
    type ColorMixerAdjustments,
    type CurveAdjustments,
} from './color-adjustments'

const withAdjustments = (overrides: Partial<ColorAdjustments>): ColorAdjustments => ({ ...DEFAULT_COLOR_ADJUSTMENTS, ...overrides })

const cloneCurves = (): CurveAdjustments => ({
    rgb: DEFAULT_CURVE_ADJUSTMENTS.rgb.map((point) => ({ ...point })),
    red: DEFAULT_CURVE_ADJUSTMENTS.red.map((point) => ({ ...point })),
    green: DEFAULT_CURVE_ADJUSTMENTS.green.map((point) => ({ ...point })),
    blue: DEFAULT_CURVE_ADJUSTMENTS.blue.map((point) => ({ ...point })),
})

const withMixer = (
    range: keyof ColorMixerAdjustments,
    overrides: Partial<ColorMixerAdjustments[keyof ColorMixerAdjustments]>,
): ColorMixerAdjustments => ({
    ...DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    [range]: { ...DEFAULT_COLOR_MIXER_ADJUSTMENTS[range], ...overrides },
})

describe('color adjustments', () => {
    test('기본값은 픽셀을 바꾸지 않는다', () => {
        const data = new Uint8ClampedArray([100, 50, 25, 255])
        adjustRgba(data, 1, 1, DEFAULT_COLOR_ADJUSTMENTS)

        expect([...data]).toEqual([100, 50, 25, 255])
        expect(isDefaultColorAdjustments(DEFAULT_COLOR_ADJUSTMENTS)).toBe(true)
        expect(isDefaultColorAdjustments(withAdjustments({ exposure: 1 }))).toBe(false)
    })

    test('exposure는 픽셀을 2^EV만큼 밝힌다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, withAdjustments({ exposure: 1 }))

        expect(data[0]).toBe(200)
        expect(data[1]).toBe(200)
        expect(data[2]).toBe(200)
        expect(data[3]).toBe(255)
    })

    test('temperature는 R을 올리고 B를 내린다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, withAdjustments({ temperature: 100 }))

        expect(data[0]).toBeGreaterThan(data[1])
        expect(data[1]).toBeGreaterThan(data[2])
    })

    test('saturation -100은 회색으로 만든다', () => {
        const data = new Uint8ClampedArray([200, 50, 50, 255])
        adjustRgba(data, 1, 1, withAdjustments({ saturation: -100 }))

        expect(data[0]).toBe(data[1])
        expect(data[1]).toBe(data[2])
    })

    test('vignette는 모서리를 중앙보다 어둡게 한다', () => {
        const data = new Uint8ClampedArray(3 * 3 * 4).fill(255)
        adjustRgba(data, 3, 3, withAdjustments({ vignette: 100 }))

        expect(data[0]).toBeLessThan(data[(1 * 3 + 1) * 4])
    })

    test('fade는 블랙을 들어 올린다', () => {
        const data = new Uint8ClampedArray([0, 0, 0, 255])
        adjustRgba(data, 1, 1, withAdjustments({ fade: 100 }))

        expect(data[0]).toBeGreaterThan(0)
        expect(data[3]).toBe(255)
    })

    test('grain은 결정적인 노이즈를 더한다', () => {
        const data = new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255])
        adjustRgba(data, 2, 1, withAdjustments({ grain: 100 }))

        expect(data[0] !== 100 || data[4] !== 100).toBe(true)
    })
    test('curve 기본값은 픽셀을 바꾸지 않고, 중간점을 올리면 밝아진다', () => {
        const identity = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(identity, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, DEFAULT_CURVE_ADJUSTMENTS)

        expect([...identity]).toEqual([128, 128, 128, 255])

        const curves = cloneCurves()
        curves.rgb[2] = { x: 0.5, y: 0.75 }
        const lifted = new Uint8ClampedArray([128, 128, 128, 255])
        adjustRgba(lifted, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, curves)

        expect(lifted[0]).toBeGreaterThan(150)
        expect(isDefaultCurveAdjustments(curves)).toBe(false)
        expect(isDefaultCurveAdjustments(cloneCurves())).toBe(true)
    })

    test('red curve는 R 채널만 바꾼다', () => {
        const curves = cloneCurves()
        curves.red[2] = { x: 0.5, y: 0.8 }
        const data = new Uint8ClampedArray([100, 100, 100, 255])
        adjustRgba(data, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, curves)

        expect(data[0]).toBeGreaterThan(data[1])
        expect(data[1]).toBe(100)
        expect(data[2]).toBe(100)
    })

    test('mixer saturation -100은 선택 범위를 회색으로 만든다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, DEFAULT_CURVE_ADJUSTMENTS, withMixer('red', { saturation: -100 }))

        expect(data[0]).toBe(data[1])
        expect(data[1]).toBe(data[2])
    })

    test('mixer luminance는 선택 범위를 밝힌다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, DEFAULT_CURVE_ADJUSTMENTS, withMixer('red', { luminance: 100 }))

        expect(data[0]).toBeGreaterThan(200)
        expect(data[1]).toBeGreaterThan(40)
    })

    test('mixer hue는 선택 범위의 색상을 회전한다', () => {
        const data = new Uint8ClampedArray([200, 40, 40, 255])
        adjustRgba(data, 1, 1, DEFAULT_COLOR_ADJUSTMENTS, DEFAULT_CURVE_ADJUSTMENTS, withMixer('red', { hue: 100 }))

        expect(data[1]).toBeGreaterThan(40)
        expect(isDefaultColorMixer(withMixer('red', { hue: 100 }))).toBe(false)
        expect(isDefaultColorMixer(DEFAULT_COLOR_MIXER_ADJUSTMENTS)).toBe(true)
    })
})

import { describe, expect, test } from 'bun:test'
import { adjustRgba, DEFAULT_COLOR_ADJUSTMENTS, isDefaultColorAdjustments, type ColorAdjustments } from './color-adjustments'

const withAdjustments = (overrides: Partial<ColorAdjustments>): ColorAdjustments => ({ ...DEFAULT_COLOR_ADJUSTMENTS, ...overrides })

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
})

export type ImageLoadErrorCode =
    'unsupported-format' | 'too-large' | 'unreadable' | 'heic-failed' | 'tiff-failed' | 'canvas-unavailable' | 'empty-image'

export class ImageLoadError extends Error {
    readonly code: ImageLoadErrorCode

    constructor(code: ImageLoadErrorCode) {
        super(code)
        this.name = 'ImageLoadError'
        this.code = code
    }
}

export type ScanErrorCode = 'too-small' | 'not-convex' | 'invalid'

export class ScanError extends Error {
    readonly code: ScanErrorCode

    constructor(code: ScanErrorCode) {
        super(code)
        this.name = 'ScanError'
        this.code = code
    }
}

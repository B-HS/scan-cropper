import type { ImageLoadErrorCode, ScanErrorCode } from '@shared/lib/errors'
import type { TranslationKey } from './messages/en'

export const IMAGE_LOAD_ERROR_KEY: Record<ImageLoadErrorCode, TranslationKey> = {
    'unsupported-format': 'errors.loadUnsupported',
    'too-large': 'errors.loadTooLarge',
    unreadable: 'errors.loadUnreadable',
    'heic-failed': 'errors.loadHeicFailed',
    'tiff-failed': 'errors.loadTiffFailed',
    'canvas-unavailable': 'errors.loadCanvas',
    'empty-image': 'errors.loadEmpty',
}

export const SCAN_ERROR_KEY: Record<ScanErrorCode, TranslationKey> = {
    'too-small': 'errors.scanTooSmall',
    'not-convex': 'errors.scanNotConvex',
    invalid: 'errors.scanInvalid',
}

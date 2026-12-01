import type { Metadata, Viewport } from 'next'
import { AppToaster } from '@shared/ui/app-toaster'
import './globals.css'

export const metadata: Metadata = {
    title: 'Photo Scanner & Cropper — Four-point document scan',
    description: 'Turn a tilted photo into a flat scan. Drag four corners, correct perspective, and save a local PNG or JPG. No upload.',
    applicationName: 'Photo Scanner & Cropper',
    keywords: ['document scanner', 'perspective correction', 'photo crop', 'scan', 'HEIC', 'TIFF'],
}

export const viewport: Viewport = {
    themeColor: '#f4f2ec',
    width: 'device-width',
    initialScale: 1,
}

const RootLayout = ({ children }: LayoutProps<'/'>) => (
    <html lang='en'>
        <body className='min-h-dvh'>
            {children}
            <AppToaster />
        </body>
    </html>
)

export default RootLayout

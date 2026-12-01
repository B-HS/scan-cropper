import type { Metadata, Viewport } from 'next'
import { AppToaster } from '@shared/ui/app-toaster'
import './globals.css'

export const metadata: Metadata = {
    title: '스캔프레임 — 4점 문서 스캐너',
    description: '사진 속 문서의 네 꼭짓점을 지정하면 원근을 보정해 평평한 스캔본으로 저장합니다. 모든 처리는 브라우저에서 실행됩니다.',
    applicationName: '스캔프레임',
    keywords: ['문서 스캐너', '원근 보정', '사진 스캔', '스캔 앱', 'perspective crop'],
}

export const viewport: Viewport = {
    themeColor: '#fbfaf7',
    width: 'device-width',
    initialScale: 1,
}

const RootLayout = ({ children }: LayoutProps<'/'>) => (
    <html lang='ko'>
        <body className='min-h-dvh'>
            {children}
            <AppToaster />
        </body>
    </html>
)

export default RootLayout

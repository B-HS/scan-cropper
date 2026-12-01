import { I18nProvider } from '@shared/i18n/i18n-provider'
import { DocumentScanner } from '@widgets/document-scanner/document-scanner'

const Home = () => (
    <I18nProvider>
        <DocumentScanner />
    </I18nProvider>
)

export default Home

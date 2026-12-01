# PWA와 오프라인

## 대상 파일

- `src/app/manifest.ts`
- `src/shared/ui/pwa-registration.tsx`
- `scripts/generate-assets.ts`
- `scripts/build-pwa.ts`
- `scripts/sw-template.js`
- `src/app/[locale]/layout.tsx`
- `src/instrumentation.ts`
- `next.config.ts`
- `vercel.json`
- `public/icons/*`
- `public/apple-touch-icon.png`
- `public/screenshots/*`

## Manifest

- `src/app/manifest.ts`가 `/manifest.webmanifest`를 만든다.
- `name: Photo Scanner & Cropper`, `short_name: Photo Scanner`, `start_url: /`, `scope: /`, `display: standalone`, `display_override: [standalone, minimal-ui]`, `orientation: any`.
- 아이콘: 192×192 any, 512×512 any, 512×512 maskable, apple-touch-icon 180×180.
- 스크린샷: `home-wide.png` 1200×630(wide), `home-mobile.png` 390×844(narrow).
- shortcut: `Scan a photo` → `/`.
- `theme_color`/`background_color`는 warm paper `#f4f2ec`.

## 자산 생성

`bun run assets`가 `scripts/generate-assets.ts`를 실행한다.

- `src/app/icon.svg`와 `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/apple-touch-icon.png`를 만든다.
- `public/og/photo-scanner-og.png` 1200×630을 만든다.
- 아이콘은 dark ink 배경, warm frame, vermilion center rect 디자인이다.
- OG 이미지는 sharp로 SVG를 PNG로 렌더링한다. 폰트는 Helvetica Neue/Arial 계열이다.
- `public/screenshots/home-wide.png`와 `home-mobile.png`는 Playwright E2E에서 실제 화면을 캡처해 커밋한다.

## 서비스 워커

`bun run build`는 `next build` 뒤 `scripts/build-pwa.ts`를 실행한다.

1. `.next/BUILD_ID`를 읽는다.
2. `.next/static` 아래 모든 파일을 `/_next/static/...` 경로로 수집한다.
3. `public/icons`, `apple-touch-icon`, OG, 스크린샷, `/icon.svg`, `/manifest.webmanifest`를 추가한다.
4. `public/sw-assets.json`에 `{ version, assets }`를 쓴다.
5. `scripts/sw-template.js`의 `__BUILD_ID__`를 BUILD_ID로 바꿔 `public/sw.js`를 쓴다.

`public/sw.js`와 `public/sw-assets.json`은 빌드 산출물이라 Git에 커밋하지 않는다. Vercel은 `bun run build` 중에 이 파일을 만들고 `public/`에서 서빙한다.

## 캐시 전략

- 캐시 이름: `photo-scanner-static-${BUILD_ID}`, `photo-scanner-html-${BUILD_ID}`.
- install: `sw-assets.json`의 모든 자산을 static 캐시에 넣고 `/`, `/ko`, `/ja` HTML을 html 캐시에 넣는다. `skipWaiting`으로 즉시 활성화한다.
- activate: 이전 `photo-scanner-*` 캐시를 삭제하고 `clients.claim`으로 현재 페이지를 제어한다.
- navigation: network-first. 성공 응답은 html 캐시에 갱신하고, 실패하면 `ignoreSearch`로 요청 URL을 찾고 없으면 `/`를 반환한다.
- `/_next/static/`, `/icons/`, `/og/`, `/screenshots/`, `/icon.svg`, `/manifest.webmanifest`, `/apple-touch-icon.png`: cache-first, 없으면 네트워크 요청 후 캐시.
- `/_vercel/` 요청은 가로채지 않는다. Vercel Analytics/Speed Insights는 온라인에서만 동작한다.
- 새 배포는 BUILD_ID가 바뀌어 `sw.js`가 갱신되고, 다음 온라인 방문에서 새 자산을 precache한다.

## 등록과 오프라인 범위

- `PwaRegistration`은 production에서만 `navigator.serviceWorker.register('/sw.js', { scope: '/' })`를 호출한다. dev HMR과 충돌하지 않게 하기 위해서다.
- 첫 방문에서 `navigator.serviceWorker.ready`가 끝난 뒤부터 오프라인 reload와 스캔이 가능하다.
- HEIC/TIFF 디코더 청크도 `.next/static` 전체 precache에 포함되므로 오프라인에서도 HEIC/TIFF 입력을 처리할 수 있다.
- 오프라인 스캔은 PNG 샘플로 E2E 검증했다. 업로드·워프·보정·인코딩은 모두 브라우저 안에서 실행되고 네트워크를 쓰지 않는다.

## Vercel 분석·관측성

- 설치 패키지: `@vercel/analytics@2.0.1`, `@vercel/speed-insights@2.1.1`, `@vercel/otel@2.3.0`.
- `src/app/[locale]/layout.tsx`는 `process.env.VERCEL === '1'`일 때 `<Analytics />`와 `<SpeedInsights />`를 렌더링한다.
- `src/instrumentation.ts`는 Vercel에서만 `registerOTel({ serviceName: 'photo-scanner' })`를 실행한다.
- 로컬 프로덕션 E2E에서는 Vercel 스크립트가 없어 `/_vercel/...` 404와 불필요한 콘솔 오류가 생기지 않는다.
- `vercel.json`은 `framework: nextjs`, `installCommand: bun install`, `buildCommand: bun run build`를 지정한다.

## 배포 확인

- Vercel 프로덕션 배포 `scan-cropper-mllu6kc6f-b-hs-projects.vercel.app`에서 `vercel curl`로 확인했다.
- `/` 200 HTML, `/sw.js` 200 4082B, `/manifest.webmanifest` 200 1214B, `/sitemap.xml`·`/robots.txt`·OG·512 아이콘 200.
- CSP에 `upgrade-insecure-requests`, HSTS `max-age=31536000; includeSubDomains`, X-Frame-Options DENY, X-Content-Type-Options nosniff가 포함된다.
- `/_vercel/insights/script.js`와 `/_vercel/speed-insights/script.js`가 200이다.
- 프로젝트 protection은 `all_except_custom_domains`다. `scan-cropper-zeta.vercel.app` preview alias는 보호되고, `photo.hyns.dev` 커스텀 도메인은 공개된다.
- `public/sw.js`는 Vercel 빌드 산출물에 포함되어 정상 서빙된다.

## 검증

- `test-pwa-seo.ts`가 manifest, 3개 아이콘, OG 63KB, 스크린샷 200, `sw.js`/`sw-assets.json` 200을 확인한다.
- 같은 테스트가 `navigator.serviceWorker.ready`와 controller를 기다린 뒤 `context.setOffline(true)`로 새로고침하고, PNG 업로드·스캔·다운로드 버튼 활성화까지 확인한다.
- 콘솔·페이지 오류 0건.

## 남은 위험

- 서비스 워커 업데이트는 다음 온라인 방문에서 적용된다. 즉시 강제 업데이트 UI는 아직 없다.
- Safari/iOS의 standalone 설치와 SW 동작은 실제 기기에서 추가 QA가 필요하다.
- `sw-assets.json`은 모든 청크를 precache하므로 첫 설치 네트워크 사용량이 증가한다. 현재 앱은 작아서 허용 범위다.
- Vercel preview alias는 SSO protection으로 보호된다. 커스텀 도메인 연결 후 `/sw.js`·manifest·offline을 다시 확인한다.

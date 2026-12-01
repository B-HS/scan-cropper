# Photo Scanner & Cropper

사진 한 장에서 문서의 네 꼭짓점을 잡아 평평한 스캔본으로 만드는 브라우저 앱입니다. 서버 업로드 없이 모든 변환과 저장이 기기 안에서 실행됩니다.

![Photo Scanner & Cropper 편집 화면](./docs/assets/photo-scanner-preview.png)

## 기능

- 네 꼭짓점 드래그, 드래그 중 3배 확대경, 방향키 미세 조정, 초기화
- OpenCV-Document-Scanner의 `order_points` / `four_point_transform` 방식을 TypeScript로 옮긴 원근 보정
- 컬러, 그레이스케일, 참조 레포의 적응형 임계값 흑백 보정
- 저장 옵션: 해상도 프리셋(원본/75/50/25%), PNG/JPG, JPG 품질, 정확한 예상 용량, 출력 미리보기
- 고급 설정: 사용자 너비, 0/90/180/270도 회전, 좌우·상하 반전, 파일 이름
- EN/KO/JA 3개 언어. `/`, `/ko`, `/ja` 서버 렌더링 경로와 hreflang·canonical·OG locale
- 헤더 워드마크 링크로 홈 이동. 편집 중이면 내용 손실 확인 모달 표시
- 중앙 정렬된 에디터 타이틀, 히어로 내부 패딩, 1600px 이상에서 헤더·footer의 flush-left/right 레이아웃
- 01/02/03 feature 카드의 1px 구분선과 하단 정렬, SCAN RESULT 단일 구분선, PNG 선택 시 품질 슬라이더 숨김
- PWA 설치, 서비스 워커 precache, 첫 방문 후 오프라인 스캔
- SEO metadata, OG/Twitter 1200×630 이미지, JSON-LD `@graph`, sitemap, robots, 보안 헤더
- Vercel Analytics·Speed Insights·OpenTelemetry 패키지와 Vercel 배포 설정
- 에지 디자인: 1px 구분선, 최대 2px radius, 그림자 최소, 큰 타이포그래피와 그리드 기반 여백
- HEIC/HEIF·TIFF·AVIF·WEBP·GIF·BMP·ICO·JPG·PNG 입력

## 저장 옵션

저장 패널은 결과 미리보기와 함께 다음을 제공합니다.

- `Resolution` — 원본, 75%, 50%, 25% 프리셋. 실제 출력 픽셀 크기를 함께 표시합니다.
- `Format` — PNG 또는 JPG. 파일 이름 확장자도 함께 바뀝니다.
- `Quality` — JPG 품질 40–100%. PNG는 무손실이라 비활성화됩니다.
- `Estimated size` — 선택한 설정으로 실제 인코딩한 Blob의 용량을 표시합니다. 다운로드도 같은 Blob을 사용합니다.
- 미리보기 — 해상도·회전·반전이 적용된 출력 결과를 표시합니다.
- `Advanced settings` — 사용자 너비(스캔 결과 너비 이하), 회전, 좌우·상하 반전, 파일 이름, 고급 설정 초기화.

출력 인코딩은 설정 변경 후 짧게 디바운스되어 메인 스레드에서 실행됩니다. 큰 PNG에서는 잠시 `Calculating` 상태가 표시될 수 있습니다.

## 언어와 SEO URL

- `/`는 EN, `/ko`는 KO, `/ja`는 JA를 서버 렌더링한다. 세 경로 모두 고유 title·description·canonical을 가진다.
- 언어 전환은 홈에서 해당 로케일 경로로 이동한다. 편집 중에는 작업을 잃지 않도록 클라이언트에서 문구만 바꾼다.
- 각 페이지는 self-canonical, `hreflang`(en/ko/ja/x-default), OG locale을 가진다.
- 마지막 언어는 `localStorage`에 저장한다. `/`에 EN이 아닌 언어가 저장되어 있으면 클라이언트에서 해당 경로로 이동한다.
- UI 문구와 오류 메시지는 세 언어 사전을 사용한다. 브랜드 이름은 모든 언어에서 동일하다.

## PWA와 오프라인

- `src/app/manifest.ts`가 `/manifest.webmanifest`를 만들고 192/512/maskable 아이콘, 1200×630·390×844 스크린샷, shortcut을 제공합니다.
- `bun run build`가 `.next/static` 자산 목록과 BUILD_ID로 `public/sw.js`·`public/sw-assets.json`을 생성합니다.
- 서비스 워커는 install에서 앱 청크·아이콘·manifest와 `/`, `/ko`, `/ja` HTML을 precache합니다. navigation은 network-first + 캐시 fallback, `/_next/static`은 cache-first로 처리합니다.
- 첫 방문의 precache가 끝난 뒤에는 오프라인에서도 JPG/PNG/HEIC/TIFF 스캔과 PNG/JPG 저장이 동작합니다. HEIC/TIFF 디코더 청크도 오프라인용으로 함께 저장됩니다.
- `public/sw.js`와 `public/sw-assets.json`은 빌드 산출물이라 Git에 커밋하지 않습니다.

## SEO

- `src/shared/seo`에서 사이트 상수, metadata, JSON-LD를 만듭니다.
- title/description, canonical, EN/KO/JA hreflang, OG/Twitter, robots, icons, manifest를 설정합니다.
- JSON-LD `@graph`는 WebSite, WebPage, WebApplication, Person, ImageObject를 포함합니다. 작성자는 Hyunseok Byun, 이메일은 hs@gumyo.net, 무료 WebApplication입니다.
- `src/app/sitemap.ts`는 세 로케일 URL과 hreflang alternates를, `src/app/robots.ts`는 sitemap과 host를 제공합니다.
- `public/og/photo-scanner-og.png`(1200×630), `public/icons/*`, `public/apple-touch-icon.png`는 `bun run assets`로 재생성합니다.
- 보안 헤더는 CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy를 포함합니다. HEIC 디코더가 eval을 사용하므로 CSP에 `unsafe-eval`을 허용합니다.

## 배포

- GitHub `B-HS/scan-cropper`의 `dev`는 통합 브랜치, `prod`는 프로덕션 브랜치입니다.
- Vercel은 `vercel.json`의 `bun install`·`bun run build`로 빌드합니다.
- `@vercel/analytics`, `@vercel/speed-insights`, `@vercel/otel`를 설치했고, `VERCEL=1`일 때 Analytics·Speed Insights와 instrumentation이 활성화됩니다.
- metadata·canonical·sitemap은 `https://photo.hyns.dev`를 기준으로 합니다.

## 지원 포맷

| 포맷                                | 처리 방식                                                  |
| ----------------------------------- | ---------------------------------------------------------- |
| JPG, PNG, WEBP, AVIF, GIF, BMP, ICO | 브라우저 네이티브 디코더. AVIF는 브라우저가 지원할 때 동작 |
| HEIC, HEIF                          | 네이티브 우선, 실패 시 `heic2any`로 JPEG 변환 후 로드      |
| TIFF                                | 네이티브 우선, 실패 시 `utif`로 RGBA 디코딩                |

- HEIC·TIFF 디코더는 해당 파일을 처음 열 때 동적으로 로드되어 초기 페이지 번들에는 포함되지 않습니다. 서비스 워커는 오프라인 사용을 위해 전체 청크를 precache합니다.
- HEIC 변환은 JPEG 품질 0.95의 중간 파일을 사용합니다.
- TIFF는 첫 페이지를 사용하고, 폴백 디코더에서는 방향 태그를 적용하지 않습니다.
- SVG는 지원하지 않습니다. JPEG XL, JPEG 2000, RAW(CR2/NEF/DNG), PSD, PDF는 전용 디코더를 포함하지 않으며 브라우저가 네이티브로 읽는 경우에만 동작합니다.

## 사용 방법

1. `Choose photo`로 사진을 엽니다. 드래그 앤 드롭도 됩니다.
2. 문서의 네 모서리에 핸들을 드래그합니다. 드래그 중 확대경으로 정확한 위치를 확인할 수 있습니다.
3. 보정 모드를 고르고 `Scan`을 누릅니다.
4. 저장 패널에서 해상도, 형식, 품질을 조정하고 예상 용량과 미리보기를 확인합니다.
5. `Download PNG` 또는 `Download JPG`로 저장합니다. 고급 설정에서 회전·반전·파일 이름을 바꿀 수 있습니다.

## 동작 원리

- `orderPoints` — x 좌표 정렬 후 좌측 두 점을 y로, 우측 두 점을 좌상단과의 거리로 정렬해 TL, TR, BR, BL을 구합니다. 참조 레포의 `order_points`와 같은 방식입니다.
- `measureQuad` — 마주 보는 변의 최대 거리로 결과 사각형 크기를 정합니다.
- `solveHomography` — 목적지 사각형에서 원본 네 점으로 가는 호모그래피를 8x8 선형 시스템으로 풀고, 각 출력 픽셀을 역방향 매핑해 이중선형 보간합니다.
- `toBlackAndWhite` — 그레이스케일, 언샤프 마스크, 가우시안 적응형 임계값(block 21, C 15)을 적용합니다.
- 저장 단계에서는 스캔 결과에 회전·반전·해상도를 적용해 HTML 캔버스로 다시 그린 뒤 Blob으로 인코딩합니다.
- 자세한 내용은 [참조 알고리즘](./docs/memory/reference-algorithm.md), [포맷 디코딩](./docs/memory/image-decoding.md), [i18n](./docs/memory/i18n.md), [저장 파이프라인](./docs/memory/export-pipeline.md), [엣지 디자인](./docs/memory/edge-design.md), [PWA·오프라인](./docs/memory/pwa-offline.md), [SEO](./docs/memory/seo.md)에 있습니다.

## 시작하기

Bun 1.4 이상이 필요합니다.

```bash
bun install
bun run dev
```

http://localhost:3000 에서 엽니다.

### 검사

```bash
bun test
bun run typecheck
bun run lint
bun run format:check
bun run build
bun run assets
```

`bun run build`는 Next.js 빌드 뒤 `public/sw.js`와 `public/sw-assets.json`을 생성합니다. `bun run assets`는 OG 이미지와 PWA 아이콘을 다시 만듭니다.

## 프로젝트 구조

- `src/app/[locale]` — 로케일 루트 레이아웃, 홈, 404, catch-all, metadata routes
- `src/app/manifest.ts`, `robots.ts`, `sitemap.ts` — PWA·SEO 메타데이터 라우트
- `src/widgets/document-scanner` — 업로드·스캔·저장 흐름을 조립하는 클라이언트 위젯
- `src/widgets/seo-content` — 홈 아래의 사용 방법·개인정보·팁 콘텐츠
- `src/features/corner-editor` — 캔버스 4점 드래그 편집기와 확대경
- `src/features/save-panel` — 해상도·형식·품질·미리보기·고급 설정·다운로드
- `src/features/photo-dropzone` — 파일 선택과 드래그 앤 드롭
- `src/shared/i18n` — EN/KO/JA 사전, 로케일 저장, 번역 함수, 오류 키
- `src/shared/seo` — 사이트 상수, metadata, JSON-LD
- `src/shared/lib` — 기하 변환, 워프, 보정, 포맷 감지, 이미지 I/O, 출력 변환
- `src/shared/ui` — Button, SegmentedControl, LanguageSwitcher, ConfirmDialog, PwaRegistration, Toaster
- `scripts` — OG/PWA 아이콘 생성과 서비스 워커 자산 생성
- `public` — 아이콘, OG 이미지, PWA 스크린샷
- `vercel.json` — Bun 설치·빌드 명령과 Vercel 프레임워크 설정

## 검증

- `bun test`: 코너 정렬, 호모그래피, 워프, 그레이스케일·흑백, 포맷 감지 21개 테스트 통과
- `bun run typecheck`, `bun run lint`, `bun run build` 통과
- Chrome E2E: EN/KO/JA 로케일 경로 전환, 새로고침 후 저장 언어 유지 확인
- HEIC 1600×1200 업로드 → 확대경 드래그 → 609×838 스캔 생성
- 저장 옵션: 50%, JPG, 품질 60%, 90도 회전, 좌우 반전, 너비 400px → 400×291 다운로드 확인
- 헤더 워드마크 링크로 홈 이동, 취소 시 편집 유지, 확인 시 사진·꼭짓점·결과 초기화 확인
- 1920px에서 브랜드 x=160, 헤더 우측 x=1760, 히어로 콘텐츠 x=193, 파일 메타 x=173, 에디터 타이틀 중심 x=960, feature 행 1px 테두리 확인
- SCAN RESULT 좌측 구분선 1px, PNG 선택 시 품질 슬라이더 숨김, JPG 선택 시 표시 확인
- 드롭존 포맷 안내가 CTA 아래에 위치하고 사이트 footer의 reference 링크가 없는지 확인
- PWA/SEO: manifest·icons·OG 1200×630(63KB), canonical·hreflang·JSON-LD 5개 타입, sitemap 3개 URL, robots host 확인
- 오프라인: 서비스 워커 제어 후 네트워크 차단 상태에서 새로고침과 PNG 스캔 성공
- 예상 용량과 실제 다운로드 용량 일치, 콘솔·페이지 오류 0건, 외부 네트워크 요청 0건
- 모바일 390×844 가로 스크롤 없음

자세한 검증과 남은 위험은 [docs/quality-assurance/scanframe.md](./docs/quality-assurance/scanframe.md)에 있습니다.

## 제약

- 꼭짓점은 자동 감지하지 않습니다. 네 점을 직접 지정합니다.
- 입력 이미지는 긴 변 3000px, 40MB로 제한하고 결과는 1200만 화소로 제한합니다. TIFF 폴백은 디코딩 전 4000만 화소로 제한합니다.
- 사용자 너비는 스캔 결과 너비를 넘을 수 없습니다. 업스케일링은 하지 않습니다.
- 저장 설정은 현재 세션의 컴포넌트 상태이며 새로고침 후 초기화됩니다.
- HEIC/HEIF 폴백은 JPEG로 변환하므로 원본보다 약간의 세대 손실이 있습니다.
- AVIF는 브라우저 네이티브 디코더에 의존합니다. Chrome·Edge·Firefox와 Safari 16.4 이상에서 동작합니다.
- 흑백 보정과 출력 인코딩은 메인 스레드에서 실행됩니다. 6.5MP 흑백 기준 약 0.6초가 걸립니다.
- 오프라인은 첫 방문에서 서비스 워커의 precache가 끝난 뒤부터 동작합니다. 새 배포는 다음 온라인 방문에서 갱신됩니다.
- HEIC 디코더가 eval을 사용하므로 CSP에 `unsafe-eval`을 허용합니다. 외부 스크립트 출처는 계속 제한됩니다.
- Vercel Analytics와 Speed Insights는 Vercel 배포(`VERCEL=1`)에서만 로드됩니다.
- 도메인 연결 전에는 canonical·sitemap·OG URL이 `https://photo.hyns.dev`를 가리킵니다.
- Safari·Firefox 자동 검증은 아직 없습니다. [QA 문서](./docs/quality-assurance/scanframe.md)를 참고하세요.

## 참고

- [andrewdcampbell/OpenCV-Document-Scanner](https://github.com/andrewdcampbell/OpenCV-Document-Scanner) — 4점 원근 변환과 흑백 보정 파이프라인의 참조 구현. Python/OpenCV 코드를 TypeScript로 재구현했습니다. 참조 커밋 `d3683eba1baf7f0dc7bbe6299352777440b91dbf` (2021-01-13).
- `heic2any` (MIT) — HEIC/HEIF 브라우저 변환. 내부 libheif의 라이선스 정책은 배포 시 확인해야 합니다.
- `utif` (MIT), `pako` (MIT) — TIFF 디코딩과 압축 해제.

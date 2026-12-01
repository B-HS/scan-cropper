# PROCESS

## 목표

Bun + Next.js 기반 문서 스캐너. 사진을 올리고 네 꼭짓점을 드래그하면 원근을 보정해 평평한 스캔본을 만들고 PNG/JPG로 저장한다.

초기 구현 기록은 [2026-12-01-initial-scanner.md](./history/2026-12-01-initial-scanner.md)에 있다.

초기 포맷 확장(HEIC/TIFF) 기록은 [2026-12-01-format-expansion.md](./history/2026-12-01-format-expansion.md)에 있다.

i18n·저장 패널·확대경·엣지 디자인 기록은 [2026-12-01-i18n-save-loupe.md](./history/2026-12-01-i18n-save-loupe.md)에 있다.

## UI 정렬·홈 모달·하단 정리 (2026-12-01)

### 체크리스트

- [x] 에디터 타이틀 블록 중앙 정렬, 모바일은 좌측 정렬 유지
- [x] 헤더 워드마크 홈 이동과 편집 내용 손실 확인 모달
- [x] 히어로 01/02/03 feature 행의 border·padding 제거, 드롭존 포맷 안내를 버튼 아래로 이동
- [x] 사이트 footer의 reference 링크 제거
- [x] 1600px 이상에서 header·hero·editor·footer의 좌측 패딩 제거
- [x] 회귀 E2E·빌드·문서·후속 커밋

### 결정

- 에디터 타이틀은 `lg` 이상에서 top bar의 절대 중앙에 놓고 Reset/Scan은 오른쪽에 둔다. 모바일은 기존처럼 좌측 정렬과 패딩을 유지한다.
- 워드마크는 버튼으로 만들어 사진이 로드된 상태에서만 손실 확인 모달을 연다. 확인 시 진행 중인 로드·스캔 ID를 무효화하고 사진·꼭짓점·결과를 초기화한다. 취소하면 편집 상태를 유지한다.
- 모달은 Radix Dialog 기반 `ConfirmDialog`로 만들고 1px border, 2px radius, 그림자 없는 스타일을 쓴다.
- 와이드 화면 flush-left는 Tailwind 유틸리티 순서 문제를 피하기 위해 `@media (min-width: 1600px) .wide-flush-left` 규칙으로 처리한다. 1600px는 콘텐츠 max-width와 같다.
- 히어로 feature는 설명 바로 아래의 border 없는 3열 행으로 바꾼다. 드롭존에서는 포맷·용량 안내를 CTA 아래로 옮겨 하단 footer 바를 없앤다.
- 사이트 footer는 로컬 처리 문구만 남긴다. 참조 구현 표기는 README에 유지한다.

### 검증

| 날짜       | 검증          | 도구                                             | 결과                                                                |
| ---------- | ------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| 2026-12-01 | 정렬·모달 E2E | Playwright + Chrome 1920px                       | 브랜드/히어로 x=160, 타이틀 중심 960, feature border 0, 포맷 y>CTA  |
| 2026-12-01 | 홈 모달       | Playwright                                       | 취소 시 편집 유지, 확인 시 홈 복귀·사진/꼭짓점/결과 초기화, KO 문구 |
| 2026-12-01 | 모바일        | Playwright 390×844                               | 브랜드 x=12, 가로 오버플로 없음                                     |
| 2026-12-01 | 회귀          | `bun test`, typecheck, lint, build, flagship E2E | 21 tests, 저장 옵션·언어·확대경·다운로드 유지                       |

- 콘솔 오류 0건, 페이지 오류 0건.
- 상세: `docs/quality-assurance/scanframe.md`, `docs/memory/edge-design.md`.

### Git

- UI 정렬·홈 모달·하단 정리 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push는 수행하지 않았다.

## PWA·오프라인·SEO·Vercel·UI 회귀 수정 (2026-12-01)

### 체크리스트

- [x] 히어로 좌측 패딩과 01/02/03 feature 카드 테두리·하단 정렬 복원
- [x] 에디터 타이틀을 3열 그리드로 바꿔 top bar 세로 중앙 정렬
- [x] SCAN RESULT 좌측 이중 구분선 제거, PNG 선택 시 품질 슬라이더 숨김
- [x] 1600px 이상 헤더 우측 패딩 제거(`wide-flush-right`)
- [x] `/`, `/ko`, `/ja` 로케일 경로와 서버 렌더링 metadata·hreflang
- [x] PWA manifest·아이콘·서비스 워커·오프라인 precache
- [x] title·description·canonical·OG/Twitter·JSON-LD·sitemap·robots·보안 헤더
- [x] Vercel Analytics·Speed Insights·OpenTelemetry 패키지와 `vercel.json`
- [x] 디자인 정리 스크린샷·OG 이미지·PWA 스크린샷 재생성
- [x] 타입·린트·포맷·단위 테스트·프로덕션 빌드·브라우저 E2E
- [x] README·PROCESS·QA·memory·history·feedback·acknowledge 기록
- [x] `dev` 커밋·push, `prod` 브랜치 생성, Vercel 프로젝트 연결·배포

### 결정

- 히어로 콘텐츠는 프레임 테두리 안쪽 패딩을 유지한다. 헤더와 footer만 1600px 이상에서 flush-left/right로 맞춘다. 에디터 파일 메타·힌트는 캔버스 패딩과 같은 12px을 쓴다.
- 에디터 타이틀은 절대 위치 대신 `lg:grid-cols-[1fr_auto_1fr]` 3열 그리드로 배치한다. 행 높이가 타이틀 블록을 포함해 세로 중앙에서 잘리지 않는다.
- SCAN RESULT 레일의 `border-l`을 제거하고 왼쪽 섹션의 `border-r`만 남겨 1px 구분선을 유지한다.
- PNG는 quality가 의미 없으므로 슬라이더를 조건부 렌더링하지 않는다. FORMAT은 PNG일 때 1열, JPG일 때 2열로 배치한다.
- 다국어 SEO를 위해 클라이언트 저장소만 쓰던 i18n을 URL 기반으로 바꾼다. `/`는 EN, `/ko`는 KO, `/ja`는 JA이며 각 경로가 고유 metadata와 `<html lang>`을 가진다.
- 로케일 전환은 홈에서 경로 이동, 편집 중에는 상태를 유지하는 클라이언트 전환을 쓴다. `localStorage`의 마지막 언어는 `/` 방문 시 해당 경로로 이동하는 데만 사용한다.
- JSON-LD는 `WebSite`, `WebPage`, `WebApplication`, `Person`, `ImageObject` `@graph`를 쓴다. FAQPage와 HowTo는 Google rich result에서 retired/removed라 넣지 않는다.
- SEO 콘텐츠는 500단어 이상의 사용 방법·개인정보·형식·보정 원리·팁 섹션을 홈 아래에 서버 렌더링한다. 작성자 Hyunseok Byun, 이메일 hs@gumyo.net, 도메인 photo.hyns.dev를 metadata·JSON-LD·화면에 일치시킨다.
- PWA는 `manifest.ts`와 빌드 후 생성하는 `public/sw.js`로 구현한다. BUILD_ID를 캐시 버전으로 쓰고 `.next/static` 전체와 `/`, `/ko`, `/ja` HTML을 precache한다. navigation은 network-first, 정적 자산은 cache-first다.
- HEIC 디코더가 eval을 사용해 CSP에 `unsafe-eval`을 허용한다. 외부 script 출처와 object/frame은 계속 제한한다.
- Vercel 패키지는 `VERCEL=1`일 때만 렌더링·등록한다. 로컬 프로덕션 E2E에서 404 스크립트가 생기지 않게 하기 위해서다.
- GitHub는 `dev`를 통합, `prod`를 프로덕션 브랜치로 쓴다. Vercel은 `vercel.json`의 Bun 설치·빌드 명령을 따른다.

### 검증

| 날짜       | 검증             | 도구                                      | 결과                                                                                  |
| ---------- | ---------------- | ----------------------------------------- | ------------------------------------------------------------------------------------- |
| 2026-12-01 | UI 정렬 E2E      | Playwright + Chrome 1920×1080             | 브랜드 160, 히어로 193, 헤더 우측 1760, 타이틀 중심 960, feature 테두리 1px, 메타 173 |
| 2026-12-01 | 이중 선·품질 E2E | Playwright                                | SCAN RESULT 좌측 1px/0px, PNG 슬라이더 0개, JPG 1개, PNG 재선택 0개                   |
| 2026-12-01 | 홈 모달·링크 E2E | Playwright                                | 워드마크 링크, EN/KO 모달, 취소 유지, Go home 초기화, 헤더 우측 flush                 |
| 2026-12-01 | 모바일           | Playwright 390×844                        | 브랜드 x=12, 가로 오버플로 없음                                                       |
| 2026-12-01 | PWA/SEO E2E      | Playwright + fetch                        | title 49자, description 158자, JSON-LD 5타입, manifest 3아이콘, OG 63KB               |
| 2026-12-01 | 오프라인         | Playwright `context.setOffline(true)`     | SW 제어 후 새로고침·PNG 업로드·스캔·다운로드 활성화 성공                              |
| 2026-12-01 | 회귀             | `test-flagship.ts`                        | HEIC 609×838, 저장 옵션 400×291 7.6KB, EN/KO/JA, 오류·외부 요청 0건                   |
| 2026-12-01 | 단위·정적 검사   | `bun test`, typecheck, lint, format:check | 35 pass, 오류 없음                                                                    |
| 2026-12-01 | 프로덕션 빌드    | `bun run build`                           | 정적 라우트 생성, PWA 자산 27개                                                       |

- PWA precache는 `.next/static` 전체와 아이콘·OG·스크린샷·manifest·세 로케일 HTML을 포함한다.
- `public/screenshots/home-wide.png`는 1200×630, `home-mobile.png`는 390×844로 생성했다.
- `docs/assets/photo-scanner-preview.png`는 최종 프로덕션 1440×1000 에디터 결과 화면으로 교체했다.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 네트워크 요청 0건.

### Git·배포

- `dev` 브랜치에 변경을 커밋하고 `B-HS/scan-cropper` 원격에 push한다.
- `prod` 브랜치를 만들어 프로덕션 기준으로 사용하고 GitHub 기본 브랜치로 설정한다.
- Vercel CLI로 `scan-cropper` 프로젝트를 GitHub 저장소에 연결하고 프로덕션 배포를 실행한다. 도메인 등 나머지 설정은 사용자가 처리한다.

## UI 정리·README·확장자 고도화 (2026-12-01)

### 체크리스트

- [x] SCAN RESULT 헤더 높이를 왼쪽 에디터 top bar와 동일하게 맞춤
- [x] 사이트 footer 제거, 헤더에 GitHub 저장소 아이콘 링크 추가
- [x] README를 R-BMS·raw-viewer 스타일의 짧은 문서로 재작성하고 reference/attribution 제거
- [x] SVG·SVGZ·TGA·PNM·QOI·HDR 디코더와 JXL/JP2 네이티브 경로 추가
- [x] 파일 선택 accept·형식 라벨·오류 코드·EN/KO/JA 문구 확장
- [x] 디코더 단위 테스트와 6개 신규 포맷 브라우저 E2E
- [x] UI·PWA/SEO·flagship 회귀, 프로덕션 빌드, Vercel 배포 확인
- [x] 최종 dev 커밋·prod fast-forward·push

### 결정

- SCAN RESULT 헤더는 `lg:h-14 xl:h-16`을 에디터 top bar와 공유한다. 타이틀 블록은 `leading-none`/`leading-tight`로 줄여 64px 안에서 위아래 여백을 확보한다.
- footer는 완전히 제거한다. 로케일 alternates는 head hreflang과 sitemap이 담당하고, 언어 전환은 헤더에 남긴다.
- GitHub 아이콘은 lucide 1.84에 brand 아이콘이 없어 inline SVG로 넣는다. `target='_blank'`, `rel='noopener noreferrer'`를 쓴다.
- README는 centered icon/title/tagline, screenshot, Features, Formats, Development만 남긴다. reference·third-party attribution·license 문구는 넣지 않는다.
- 포맷은 네이티브 우선 + 작은 번들 디코더 조합으로 늘린다. SVG는 `<img>` 래스터화, SVGZ는 gzip 해제(8MB 제한), TGA/PNM/QOI/HDR은 자체 디코더, JXL/JP2는 브라우저 네이티브 지원 시에만 연다.
- TGA/PNM/QOI/HDR 디코더는 4000만 화소 제한과 전용 오류 코드를 가진다. 새 디코더 청크는 서비스 워커가 오프라인용으로 precache한다.

### 검증

| 날짜       | 검증          | 도구                              | 결과                                                                    |
| ---------- | ------------- | --------------------------------- | ----------------------------------------------------------------------- |
| 2026-12-01 | UI 회귀 E2E   | Playwright 1920×1080, 390×844     | SCAN RESULT 헤더 64px, footer 0, GitHub 링크, 헤더 우측 1760            |
| 2026-12-01 | 확장자 E2E    | Playwright + Chrome               | SVG·SVGZ·TGA·PPM·QOI·HDR 64×64 로드, TGA 스캔, 오류 0건                 |
| 2026-12-01 | 단위 테스트   | `bun test`                        | 35 pass, 0 fail                                                         |
| 2026-12-01 | 정적 검사     | typecheck, lint, format:check     | 오류 없음                                                               |
| 2026-12-01 | 프로덕션 빌드 | `bun run build`                   | 성공, PWA 자산 32개                                                     |
| 2026-12-01 | PWA/SEO 회귀  | `test-pwa-seo.ts`                 | JSON-LD 5타입, 오프라인 스캔, 콘솔·페이지 오류 0건                      |
| 2026-12-01 | flagship 회귀 | `test-flagship.ts`                | HEIC·저장 옵션·EN/KO/JA·다운로드 유지                                   |
| 2026-12-01 | Vercel 확인   | `vercel curl` (protection bypass) | `/`, `/sw.js`, manifest, sitemap, analytics·speed script 200, 보안 헤더 |
| 2026-12-01 | Vercel 배포   | `vercel --prod`                   | `scan-cropper` Ready, 프로덕션 URL `scan-cropper-zeta.vercel.app`       |

- Vercel은 SSO protection이 `all_except_custom_domains`라 preview alias는 보호되고, `photo.hyns.dev` 커스텀 도메인은 공개되어 있다.
- 최종 에디터 스크린샷 `36-result.png`를 `docs/assets/photo-scanner-preview.png`로 교체했다.
- 상세: `docs/memory/image-decoding.md`, `docs/memory/pwa-offline.md`, `docs/quality-assurance/scanframe.md`.

### Git

- `dev`에 후속 커밋 `b1658c1`을 만들고 `prod`로 fast-forward한 뒤 두 브랜치를 push했다.
- Vercel 프로젝트 `scan-cropper`는 `B-HS/scan-cropper`에 연결되어 있다.

## 모바일 성능·PWA 안내 페이지 (2026-12-01)

### 체크리스트

- [x] 코너 에디터를 배경/오버레이 두 캔버스로 분리해 원본 이미지를 한 번만 그리도록 변경
- [x] 포인터 이동을 `requestAnimationFrame`으로 합치고 pointer end에서 flush
- [x] 3× 루페의 `imageSmoothingEnabled`를 끄고 배경 캔버스 재사용
- [x] `/pwa`, `/ko/pwa`, `/ja/pwa` 설치 안내 페이지와 metadata·canonical·hreflang
- [x] 홈 히어로의 Install app 링크, PWA 페이지 헤더·CTA·뒤로 링크
- [x] sitemap 6 URL, manifest Install shortcut, SW `CORE_PAGES`에 PWA 페이지 추가
- [x] 서비스 워커 설치의 404 body drain·timeout·동시성·immutable 경로 캐시 수정
- [x] PWA/SEO·PWA guide·performance E2E, 빌드·배포

### 결정

- 배경 캔버스는 `displaySize * DPR` 픽셀로 한 번만 원본을 그린다. 오버레이 캔버스는 투명하게 두고 dimming·폴리곤·핸들·루페만 매 프레임 다시 그린다.
- `onChange`는 rAF로 코얼레싱해 포인터 이벤트마다 부모 상태를 갱신하지 않는다. pointer end에서 마지막 좌표를 flush한다.
- 루페는 정확한 픽셀을 보여 주기 위해 smoothing을 끈다. 원본 캔버스의 작은 영역만 3×로 그리므로 비용이 작다.
- PWA 안내 페이지는 iOS Safari의 Share → Add to Home Screen, Android Chrome의 Install app, 데스크톱 Chrome/Edge의 주소창 설치를 구분해 설명한다.
- PWA 페이지의 canonical/hreflang은 `/pwa`, `/ko/pwa`, `/ja/pwa`를 사용한다. sitemap에 6 URL을 넣고 manifest shortcut과 SW core page에도 추가한다.
- 사이트 footer는 만들지 않고, 홈 히어로의 Install app 링크와 PWA 페이지의 Open the scanner/Back 링크로 연결한다.
- 서비스 워커는 non-ok 응답 body를 cancel해 404가 연결을 점유하지 않게 한다. 자산 fetch는 8초 timeout, 6 concurrency로 제한한다.
- Vercel의 `/_next/static/immutable/` 경로를 위해 `sw-assets.json`의 원본 경로와 immutable 변형을 모두 시도하고, 각 HTML에서 실제 `/_next/static/` URL을 추출해 캐시한다.

### 검증

| 날짜       | 검증           | 도구                                | 결과                                                                          |
| ---------- | -------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| 2026-12-01 | PWA guide E2E  | Playwright + Chrome                 | `/pwa`, `/ko/pwa`, `/ja/pwa`, sitemap 6, install card 3, 모바일 overflow 없음 |
| 2026-12-01 | 성능 E2E       | Playwright 1440×1000, 390×844       | 배경 캔버스 826px, desktop drag 1720ms, mobile drag 1524ms, 오류 0건          |
| 2026-12-01 | 오프라인 guide | Playwright `setOffline`             | 오프라인 `/pwa` 렌더와 스크린샷 표시, 오프라인 홈 스캔 유지                   |
| 2026-12-01 | 단위·정적 검사 | `bun test`, typecheck, lint, format | 35 pass, 오류 없음                                                            |
| 2026-12-01 | 프로덕션 빌드  | `bun run build`                     | 성공, PWA 자산 34개, `/pwa` 정적 라우트                                       |
| 2026-12-01 | 라이브 E2E     | Playwright `https://photo.hyns.dev` | 오프라인 scan+guide, HEIC·저장, desktop 1671ms, mobile 1513ms                 |

- 실제 iPhone Safari의 체감 성능은 배포 후 사용자가 직접 확인해야 한다. 자동 E2E는 Chrome 모바일 뷰포트에서 두 캔버스·rAF·루페 렌더를 검증한다.
- 자세한 내용: `docs/memory/mobile-performance.md`, `docs/memory/pwa-offline.md`, `docs/quality-assurance/scanframe.md`.

### Git·배포

- `dev`에 성능·PWA 안내 커밋 `f698bac`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev` 프로덕션 배포에 반영했고, 라이브 PWA/SEO·guide·flagship E2E도 통과했다. 최종 커밋 `f698bac`, 배포 `dpl_ERxpxqNvewezkPNHRm8vVSQgqBao`.

## 모바일 사진 앱 저장 (2026-12-01)

### 체크리스트

- [x] Web Share API 파일 공유 감지와 모바일/데스크톱 분기
- [x] 모바일 주 버튼 `Save to Photos`, 보조 `Download file`; 데스크톱 `Share` 보조 버튼
- [x] 공유 취소 `AbortError` 무시, 실패 토스트, PWA 안내 페이지 저장 섹션
- [x] EN/KO/JA 문구와 `errors.shareFailed`
- [x] `useSyncExternalStore` 기반 capability 감지로 setState-in-effect 제거
- [x] mocked Web Share E2E, flagship·refinements·PWA guide·PWA/SEO 회귀
- [x] 타입·린트·포맷·단위 테스트·프로덕션 빌드
- [x] 커밋·push·배포·라이브 확인

### 결정

- 웹/PWA는 사진 라이브러리에 직접 쓸 수 없다. Web Share API로 시스템 공유 시트를 띄우고 사용자가 `사진에 저장`을 선택하는 방식이 표준 경로다.
- 모바일에서 공유가 지원되면 주 버튼을 `Save to Photos`로 바꾸고 `Download file`을 보조로 둔다. 데스크톱은 기존 Download를 주 버튼으로 유지하고 공유 지원 시 `Share` 보조 버튼을 둔다.
- `navigator.canShare({ files })`가 false이거나 API가 없으면 기존 Download 경로로 fallback한다.
- 공유 취소는 오류가 아니므로 토스트를 띄우지 않는다. 공유 성공 토스트도 띄우지 않는다. 웹은 사용자가 실제로 사진 앱에 저장했는지 알 수 없다.
- capability 감지는 `useSyncExternalStore`로 서버 스냅샷을 false로 두고 클라이언트에서 한 번만 계산해 캐시한다. effect 안의 동기 setState를 피한다.
- PWA 안내 페이지에 `Saving to Photos` 섹션을 추가해 웹의 제약과 공유 시트 사용법을 설명한다.

### 검증

| 날짜       | 검증         | 도구                                      | 결과                                                                    |
| ---------- | ------------ | ----------------------------------------- | ----------------------------------------------------------------------- |
| 2026-12-01 | Share E2E    | Playwright `addInitScript` Web Share 모킹 | 데스크톱 `Share`·모바일 `Save to Photos`가 2MB PNG를 공유, 다운로드 0건 |
| 2026-12-01 | 회귀         | flagship·refinements·PWA guide·PWA/SEO    | 전부 통과, 콘솔·페이지 오류 0건                                         |
| 2026-12-01 | 단위·정적    | `bun test`, typecheck, lint, format       | 35 pass, 오류 없음                                                      |
| 2026-12-01 | 빌드         | `bun run build`                           | 성공, PWA 자산 34개                                                     |
| 2026-12-01 | 라이브 Share | `test-share-live.ts`                      | 데스크톱 Share·모바일 Save to Photos 2MB PNG, 다운로드 0건              |

- 실제 iPhone Safari의 공유 시트와 `사진에 저장`은 실기기에서 확인해야 한다. 자동 E2E는 Web Share API 호출과 파일 전달만 검증한다.
- 상세: `docs/memory/mobile-saving.md`, `docs/quality-assurance/scanframe.md`.

### Git·배포

- `dev`에 모바일 저장 커밋 `d9f5d43`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev`에 배포(`dpl_B1aMWJmTrtE5YSmrmQg447dTkYMP`)했고, 라이브 share·PWA/SEO·guide E2E를 통과했다.

## 색보정 5탭·에디터 헤더 정리 (2026-12-01)

### 체크리스트

- [x] Light/Color/Detail/Effects/Output 5탭과 18개 색보정 슬라이더
- [x] LUT 기반 톤·WB·노출·채도·디테일·비네트·그레인·페이드 처리
- [x] 미리보기·저장 Blob에만 적용하는 비파괴 파이프라인과 exportKey
- [x] CORNERS 타이틀/설명 제거, Reset/Scan을 파일 메타 행의 MODE 탭 오른쪽으로 이동
- [x] SCAN RESULT 헤더를 파일 메타 행과 같은 44px로 일치
- [x] EN/KO/JA 문구, Reset tab/Reset all, Output 탭 통합
- [x] 42개 단위 테스트와 adjustments·UI·회귀 E2E, 빌드·시각 확인
- [x] README·docs 기록
- [x] 커밋·push·배포·라이브 확인

### 결정

- Advanced settings는 Light/Color/Detail/Effects/Output 5탭으로 나눈다. Light 8개, Color 5개, Detail 2개, Effects 3개, Output 4개 컨트롤을 둔다.
- 색보정은 스캔 결과 자체를 바꾸지 않고 `exportKey`에 adjustments JSON을 포함해 미리보기·예상 용량·다운로드 Blob에만 적용한다.
- 톤은 256×256 LUT로 처리해 12MP에서도 픽셀당 반복 계산을 줄인다. WB/exposure는 채널 배율, saturation/vibrance/hue는 픽셀 루프, detail은 3×3 unsharp, effects는 vignette/grain/fade로 처리한다.
- CORNERS 타이틀/설명은 화면에서 제거하고 `sr-only` h1만 남긴다. Reset/Scan은 파일 메타 행의 MODE 탭 오른쪽에 두어 상단 공간을 줄인다.
- SCAN RESULT 헤더는 파일 메타 행과 같은 `lg:h-11`(44px)을 쓴다. 에디터 top bar는 제거한다.
- Output 탭은 기존 rotation·flip·custom width·file name을 모은다. Reset tab은 현재 탭만, Reset all은 색보정+출력 전체를 초기화한다.

### 검증

| 날짜       | 검증            | 도구                                 | 결과                                                                  |
| ---------- | --------------- | ------------------------------------ | --------------------------------------------------------------------- |
| 2026-12-01 | 단위 테스트     | `bun test`                           | 42 pass, 0 fail                                                       |
| 2026-12-01 | Adjustments E2E | Playwright 1440×1000, 390×844        | 5탭, exposure -2·temperature +100·reset, Output, mobile overflow 없음 |
| 2026-12-01 | UI 정렬 E2E     | Playwright 1920×1080                 | 파일 메타 행 44px, SCAN RESULT 헤더 44px, Reset/Scan 파일 메타 행     |
| 2026-12-01 | 회귀            | flagship·share·formats·PWA guide/SEO | 전부 통과, 콘솔·페이지 오류 0건                                       |
| 2026-12-01 | 정적 검사       | typecheck, lint, format:check        | 오류 없음                                                             |
| 2026-12-01 | 빌드            | `bun run build`                      | 성공, PWA 자산 34개                                                   |
| 2026-12-01 | 라이브 E2E      | Playwright `https://photo.hyns.dev`  | 5탭·exposure·temperature·reset, 44/44 헤더, HEIC·저장, 오류 0         |

- 색보정 E2E 상세: 미리보기 중심 픽셀이 183,181,179 → exposure -2에서 46,45,45, temperature +100에서 57,45,34, Reset all에서 183,181,179로 복귀.
- 실제 iPhone Safari에서 18개 슬라이더의 체감 반응성과 12MP Detail 메모리는 실기기 확인이 필요하다.
- 상세: `docs/memory/color-adjustments.md`, `docs/memory/edge-design.md`, `docs/quality-assurance/scanframe.md`.

### Git·배포

- `dev`에 색보정·헤더 정리 커밋 `d5efe04`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev`에 배포(`dpl_7tE8j5BXVma12SuEzYkiN14c3MEp`)했고, 라이브 adjustments·refinements·flagship·PWA/SEO E2E를 통과했다.

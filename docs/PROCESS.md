# PROCESS

## 목표

Bun + Next.js 기반 문서 스캐너. 사진을 올리고 네 꼭짓점을 드래그하면 OpenCV-Document-Scanner 의 `four_point_transform` 방식으로 원근을 보정해 평평한 스캔본을 만들고 PNG/JPG 로 저장한다.

## 체크리스트

- [x] 참조 레포(`andrewdcampbell/OpenCV-Document-Scanner`)의 `order_points` · `four_point_transform` · 흑백 보정 파이프라인 확인
- [x] Bun + Next.js 16 + TypeScript + Tailwind v4 + shadcn/ui 스캐폴드, React Compiler 활성화
- [x] 코너 정렬 · 호모그래피 · 역방향 워프 · 보정 파이프라인 구현
- [x] 코어 로직 `bun test` 단위 테스트 12개
- [x] 업로드 · 4점 드래그 캔버스 · 스캔 결과 · 다운로드 UI 구현
- [x] 타입체크 · 린트 · 테스트 · 프로덕션 빌드 검증
- [x] 실제 브라우저에서 업로드-드래그-스캔-저장 흐름 확인
- [x] README · docs 기록, Git 초기화 및 커밋

## 결정

- 원근 변환은 OpenCV.js 를 싣지 않고 순수 TypeScript 로 구현한다. `orderPoints` 는 참조 레포와 동일하게 x 정렬 → 좌측 두 점 y 정렬 → 좌상단에서의 거리로 우측 점을 구분한다. `four_point_transform` 의 목적지 크기 계산도 참조 레포와 같은 거리 공식을 쓴다.
- 호모그래피는 8x8 선형 시스템을 가우스-조던 소거로 풀고, 목적지 → 원본 역방향 매핑에 이중선형 보간을 쓴다.
- 참조 레포의 흑백 파이프라인(그레이스케일 → 언샤프 → 가우시안 적응형 임계값)을 그대로 옮겨 `흑백` 모드로 제공한다. 기본 모드는 색 보존을 위해 `컬러`.
- 이미지는 서버로 보내지 않는다. 업로드/변환/저장 모두 브라우저 메모리에서 처리하고 결과는 파일 다운로드로 저장한다.
- 입력 이미지는 긴 변 3000px 로 제한하고, 출력은 1200만 화소로 제한해 모바일 메모리 폭주를 막는다.
- FSD 변형 구조(`app → widgets → features → shared`)를 따르고, 컴포넌트는 1파일 1export 로 둔다.
- Bun 은 패키지 매니저·테스트 러너로 사용한다. Next.js CLI 실행은 프레임워크 기본 경로를 따른다.
- 결과 패널은 스캔된 모드(`resultMode`)를 따로 보관해, 모드 전환 중 이전 결과의 라벨과 새 모드가 섞이지 않게 한다.
- 미리보기는 결과 픽셀을 캔버스에 직접 `putImageData` 해 그린다. React state 에는 DOM 캔버스를 넣지 않아 React Compiler 불변성 규칙을 지킨다.

## 검증 기록

| 날짜       | 검증         | 명령 또는 도구             | 결과                       |
| ---------- | ------------ | -------------------------- | -------------------------- |
| 2026-12-01 | 단위 테스트  | `bun test`                 | 12 pass, 0 fail            |
| 2026-12-01 | 타입 검사    | `bun run typecheck`        | 오류 없음                  |
| 2026-12-01 | 린트         | `bun run lint`             | 오류·경고 없음             |
| 2026-12-01 | 포맷         | `bun run format:check`     | 통과                       |
| 2026-12-01 | 빌드         | `bun run build`            | 정적 라우트 4개 생성, 성공 |
| 2026-12-01 | 브라우저 E2E | Playwright 1.65.1 + Chrome | 통과                       |
| 2026-12-01 | 모바일       | Playwright 390×844         | 가로 스크롤 없음           |

### 브라우저 E2E

- 합성 문서 사진 1600×1200을 업로드하고 네 핸들을 페이지 모서리로 드래그.
- 컬러 결과 609×838 생성, 미리보기 픽셀 알파 255.
- 흑백 전환 후 자동 재스캔, 중앙 픽셀 R=G=B, 모드 버튼 `aria-pressed` 확인.
- PNG `sample-photo-scan.png`, JPG `sample-photo-scan.jpg` 다운로드, 두 파일 모두 609×838.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 네트워크 요청 0건.
- 모바일 390×844에서 가로 오버플로 없음.

### 성능 측정

Bun 1.4.5, 개발 기기. 2400×3200 입력(7.68MP) → 2241×2920 결과.

- 컬러 약 102ms
- 그레이스케일 약 139ms
- 흑백 약 618ms

### 참조

- URL: https://github.com/andrewdcampbell/OpenCV-Document-Scanner
- 커밋: `d3683eba1baf7f0dc7bbe6299352777440b91dbf` (2021-01-13)
- 확인일: 2026-12-01

## Git

- `main` 브랜치로 저장소를 초기화하고 초기 커밋을 남겼다.
- 원격 저장소가 없어 push는 수행하지 않았다.

## 포맷 지원 확장 (2026-12-01)

### 체크리스트

- [x] 포맷별 디코더 전략과 패키지·번들 호환성 조사
- [x] 네이티브 디코딩 우선 + HEIC/TIFF 폴백 파이프라인 구현
- [x] 파일 검증·accept 목록·UI 문구·로딩 상태·문서 업데이트
- [x] 포맷 감지 단위 테스트와 8개 포맷 실제 업로드 검증
- [x] 타입체크·린트·테스트·프로덕션 빌드 및 후속 커밋

### 결정

- 네이티브 `<img>` 디코딩을 먼저 시도하고, 실패한 HEIC/HEIF는 `heic2any`로 JPEG(품질 0.95)을 만들어 다시 로드한다. TIFF는 `utif`로 RGBA를 디코딩한다.
- AVIF·WEBP·GIF·BMP·ICO·JPG·PNG는 브라우저 네이티브 디코더를 쓴다. AVIF 폴백 wasm은 약 8MB라 넣지 않고, 브라우저 지원에 의존한다.
- HEIC/TIFF 디코더는 동적 import로 분리해 초기 페이지 번들에서 제외한다.
- SVG는 캔버스 보안과 문서 스캔 용도에 맞지 않아 제외한다. JPEG XL·JPEG 2000·RAW·PSD·PDF는 전용 디코더를 넣지 않는다.
- 파일 로드에는 `loadId` 가드를, 로드 시작 시에는 진행 중인 스캔 무효화를 넣어 이전 결과가 새 파일을 덮어쓰지 않게 한다.
- TIFF 폴백은 가장 큰 IFD의 첫 페이지를 사용하고 4000만 화소에서 제한한다. 방향 태그는 폴백에서 적용하지 않는다.
- HEIC 폴백은 내부 libheif(LGPL)를 포함하므로 배포 시 라이선스 고지 정책을 확인해야 한다.

### 검증

| 날짜       | 검증               | 명령 또는 도구             | 결과                                               |
| ---------- | ------------------ | -------------------------- | -------------------------------------------------- |
| 2026-12-01 | 단위 테스트        | `bun test`                 | 21 pass, 0 fail                                    |
| 2026-12-01 | 타입 검사          | `bun run typecheck`        | 오류 없음                                          |
| 2026-12-01 | 린트               | `bun run lint`             | 오류·경고 없음                                     |
| 2026-12-01 | 빌드               | `bun run build`            | 정적 라우트 4개 생성, 성공                         |
| 2026-12-01 | 포맷 업로드 E2E    | Playwright 1.65.1 + Chrome | JPG·PNG·WEBP·AVIF·BMP·GIF·TIFF·HEIC 통과           |
| 2026-12-01 | HEIC 전체 흐름 E2E | Playwright + Chrome        | 609×838 스캔, PNG/JPG 다운로드, 오류·외부 요청 0건 |
| 2026-12-01 | 모바일             | Playwright 390×844         | HEIC 로드, 가로 스크롤 없음                        |

- HEIC 첫 로드 약 316ms(1.3MB 디코더 청크 포함), TIFF 5.5MB 폴백 약 232ms(150ms UI 대기 포함).
- HEIC/TIFF 디코더 청크는 초기 페이지가 아니라 해당 파일 업로드 시 요청되는 것을 확인.
- 상세: `docs/memory/image-decoding.md`, `docs/quality-assurance/scanframe.md`.

### Git

- 포맷 확장 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push는 수행하지 않았다.

## i18n·저장 패널·확대경·엣지 디자인 (2026-12-01)

### 체크리스트

- [x] EN/KO/JA 사전, 기본 EN, localStorage 유지, `<html lang>` 동기화, 오류 코드화
- [x] 해상도·품질·형식·예상 용량·출력 미리보기·고급 설정 저장 패널
- [x] 코너 드래그 3배 확대경과 빈 사각 핸들
- [x] `Photo Scanner & Cropper` 브랜드와 엣지 디자인(최대 2px radius, 1px 선, 그림자 제거)
- [x] 21개 테스트, 타입·린트·빌드, EN/KO/JA·확대경·저장 옵션 브라우저 E2E
- [x] README·docs 기록, 후속 커밋

### 결정

- i18n은 단일 페이지에 맞춰 평면 키 사전과 `useSyncExternalStore` 기반 `localStorage` 저장소로 구현한다. 라우팅 기반 i18n은 넣지 않는다.
- 기본 언어는 EN이고, SSR은 EN으로 시작한다. 저장된 KO/JA는 클라이언트에서 적용한다.
- 공유 라이브러리의 오류는 `ImageLoadError`·`ScanError` 코드로 전달하고 UI에서 번역한다.
- 저장 패널은 설정이 바뀔 때 실제 Blob을 미리 인코딩해 예상 용량을 정확히 표시하고, 다운로드도 같은 Blob을 쓴다.
- 출력 변환은 해상도 → 회전·반전 순서로 적용하며 사용자 너비는 스캔 결과 너비 이하로 제한한다.
- export 상태는 `exportKey`로 현재 결과·설정과 일치할 때만 노출한다. effect 본문의 동기 setState 없이 디바운스 콜백에서만 갱신한다.
- 코너 핸들은 채운 원 대신 빈 사각 링으로 바꾸고, 드래그 중 원본 픽셀을 3배 확대한 loupe를 그린다.
- 디자인은 warm paper/ink/vermilion 토큰, 1px 구분선, 그림자 제거, 최대 2px radius, 전체 폭 그리드로 통일한다.

### 검증

| 날짜       | 검증            | 명령 또는 도구                      | 결과                                                  |
| ---------- | --------------- | ----------------------------------- | ----------------------------------------------------- |
| 2026-12-01 | 단위 테스트     | `bun test`                          | 21 pass, 0 fail                                       |
| 2026-12-01 | 타입·린트       | `bun run typecheck`, `bun run lint` | 오류 없음                                             |
| 2026-12-01 | 프로덕션 빌드   | `bun run build`                     | 정적 라우트 4개 생성, 성공                            |
| 2026-12-01 | 언어 E2E        | Playwright + Chrome                 | EN/KO/JA 전환·새로고침 후 유지                        |
| 2026-12-01 | 확대경·스캔 E2E | Playwright + Chrome                 | HEIC 1600×1200 → 609×838, loupe 스크린샷              |
| 2026-12-01 | 저장 옵션 E2E   | Playwright + Chrome                 | 50%, JPG 60%, 90도, 좌우 반전, 400px → 400×291, 7.6KB |
| 2026-12-01 | 오류·모바일     | Playwright                          | 잘못된 파일 토스트, 390×844 가로 오버플로 없음        |

- 예상 용량 262.4KB(원본 PNG) → 84.2KB(50% PNG), 최종 7.6KB(JPG 400px 60%)와 실제 다운로드 7.6KB 일치.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 네트워크 요청 0건.
- 상세: `docs/memory/i18n.md`, `docs/memory/export-pipeline.md`, `docs/memory/edge-design.md`, `docs/quality-assurance/scanframe.md`.

### Git

- i18n·저장 패널·확대경·디자인 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push는 수행하지 않았다.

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
- [ ] `dev` 커밋·push, `prod` 브랜치 생성, Vercel 프로젝트 연결·배포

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
- [ ] 최종 dev 커밋·prod fast-forward·push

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

- Vercel은 SSO protection이 `all_except_custom_domains`라 preview alias는 보호되고, 사용자가 연결할 `photo.hyns.dev` 커스텀 도메인은 공개된다.
- 최종 에디터 스크린샷 `36-result.png`를 `docs/assets/photo-scanner-preview.png`로 교체했다.
- 상세: `docs/memory/image-decoding.md`, `docs/memory/pwa-offline.md`, `docs/quality-assurance/scanframe.md`.

### Git

- `dev`에 후속 커밋을 만들고 `prod`로 fast-forward한 뒤 두 브랜치를 push한다.
- Vercel 프로젝트 `scan-cropper`는 `B-HS/scan-cropper`에 연결되어 있다.

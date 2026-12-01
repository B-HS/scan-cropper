# Photo Scanner & Cropper

사진 한 장에서 문서의 네 꼭짓점을 잡아 평평한 스캔본으로 만드는 브라우저 앱입니다. 서버 업로드 없이 모든 변환과 저장이 기기 안에서 실행됩니다.

![Photo Scanner & Cropper 편집 화면](./docs/assets/photo-scanner-preview.png)

## 기능

- 네 꼭짓점 드래그, 드래그 중 3배 확대경, 방향키 미세 조정, 초기화
- OpenCV-Document-Scanner의 `order_points` / `four_point_transform` 방식을 TypeScript로 옮긴 원근 보정
- 컬러, 그레이스케일, 참조 레포의 적응형 임계값 흑백 보정
- 저장 옵션: 해상도 프리셋(원본/75/50/25%), PNG/JPG, JPG 품질, 정확한 예상 용량, 출력 미리보기
- 고급 설정: 사용자 너비, 0/90/180/270도 회전, 좌우·상하 반전, 파일 이름
- EN/KO/JA 3개 언어, 기본 EN, 선택 언어 로컬 저장
- 헤더 워드마크 클릭으로 홈 이동. 편집 중이면 내용 손실 확인 모달 표시
- 중앙 정렬된 에디터 타이틀, 와이드 화면에서 좌측 패딩을 제거한 flush-left 레이아웃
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

## 언어

- 기본 언어는 EN입니다. KO와 JA는 헤더의 언어 전환으로 선택할 수 있습니다.
- 선택한 언어는 `localStorage`에 저장되고, 전환 시 `<html lang>`도 함께 바뀝니다.
- UI 문구와 오류 메시지는 세 언어 사전을 사용합니다. 브랜드 이름은 모든 언어에서 동일합니다.
- 서버 렌더링은 EN으로 시작하고, 저장된 언어가 있으면 클라이언트에서 적용됩니다.

## 지원 포맷

| 포맷                                | 처리 방식                                                  |
| ----------------------------------- | ---------------------------------------------------------- |
| JPG, PNG, WEBP, AVIF, GIF, BMP, ICO | 브라우저 네이티브 디코더. AVIF는 브라우저가 지원할 때 동작 |
| HEIC, HEIF                          | 네이티브 우선, 실패 시 `heic2any`로 JPEG 변환 후 로드      |
| TIFF                                | 네이티브 우선, 실패 시 `utif`로 RGBA 디코딩                |

- HEIC·TIFF 디코더는 해당 파일을 처음 열 때만 내려받습니다. 초기 페이지 번들에는 포함되지 않습니다.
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
- 자세한 내용은 [참조 알고리즘](./docs/memory/reference-algorithm.md), [포맷 디코딩](./docs/memory/image-decoding.md), [i18n](./docs/memory/i18n.md), [저장 파이프라인](./docs/memory/export-pipeline.md), [엣지 디자인](./docs/memory/edge-design.md)에 있습니다.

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
bun run build
```

## 프로젝트 구조

- `src/app` — Next.js App Router 진입점, 테마, 메타데이터
- `src/widgets/document-scanner` — 업로드·스캔·저장 흐름을 조립하는 클라이언트 위젯
- `src/features/corner-editor` — 캔버스 4점 드래그 편집기와 확대경
- `src/features/save-panel` — 해상도·형식·품질·미리보기·고급 설정·다운로드
- `src/features/photo-dropzone` — 파일 선택과 드래그 앤 드롭
- `src/shared/i18n` — EN/KO/JA 사전, 언어 저장소, 번역 함수, 오류 키
- `src/shared/lib` — 기하 변환, 워프, 보정, 포맷 감지, 이미지 I/O, 출력 변환
- `src/shared/ui` — Button, SegmentedControl, LanguageSwitcher, ConfirmDialog, Toaster

## 검증

- `bun test`: 코너 정렬, 호모그래피, 워프, 그레이스케일·흑백, 포맷 감지 21개 테스트 통과
- `bun run typecheck`, `bun run lint`, `bun run build` 통과
- Chrome E2E: EN/KO/JA 전환과 새로고침 후 언어 유지 확인
- HEIC 1600×1200 업로드 → 확대경 드래그 → 609×838 스캔 생성
- 저장 옵션: 50%, JPG, 품질 60%, 90도 회전, 좌우 반전, 너비 400px → 400×291 다운로드 확인
- 헤더 워드마크 홈 이동, 취소 시 편집 유지, 확인 시 사진·꼭짓점·결과 초기화 확인
- 1920px에서 브랜드·히어로·파일 메타가 프레임 왼쪽에 정렬되고 에디터 타이틀 블록이 중앙(960px)에 놓이는지 확인
- 하단 feature 행의 테두리 제거, 드롭존 포맷 안내를 버튼 아래로 이동, 사이트 footer의 reference 링크 제거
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
- Safari·Firefox 자동 검증은 아직 없습니다. [QA 문서](./docs/quality-assurance/scanframe.md)를 참고하세요.

## 참고

- [andrewdcampbell/OpenCV-Document-Scanner](https://github.com/andrewdcampbell/OpenCV-Document-Scanner) — 4점 원근 변환과 흑백 보정 파이프라인의 참조 구현. Python/OpenCV 코드를 TypeScript로 재구현했습니다. 참조 커밋 `d3683eba1baf7f0dc7bbe6299352777440b91dbf` (2021-01-13).
- `heic2any` (MIT) — HEIC/HEIF 브라우저 변환. 내부 libheif의 라이선스 정책은 배포 시 확인해야 합니다.
- `utif` (MIT), `pako` (MIT) — TIFF 디코딩과 압축 해제.

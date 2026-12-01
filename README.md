# 스캔프레임

사진 한 장에서 문서의 네 꼭짓점을 잡아 평평한 스캔본으로 만드는 브라우저 앱입니다. 서버 업로드 없이 모든 변환과 저장이 기기 안에서 실행됩니다.

![스캔프레임 편집 화면](./docs/assets/scanframe-preview.png)

## 기능

- 사진 선택 또는 드래그 앤 드롭 (JPG, PNG, WEBP, AVIF, HEIC, TIFF, BMP, GIF, ICO, 최대 40MB)
- HEIC/HEIF·TIFF는 브라우저 네이티브 디코딩을 우선하고, 실패하면 내장 디코더로 변환
- 이미지 위 네 꼭짓점 드래그, 방향키 미세 조정, 초기화
- OpenCV-Document-Scanner의 `order_points` / `four_point_transform` 방식을 TypeScript로 옮긴 원근 보정
- 컬러, 그레이스케일, 참조 레포의 적응형 임계값 흑백 보정
- 결과 미리보기와 PNG/JPG 다운로드
- 데스크톱·모바일 레이아웃, 결과 패널 sticky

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

1. `사진 선택`으로 스캔할 사진을 엽니다.
2. 문서의 네 모서리에 핸들을 드래그합니다. 핸들을 선택한 뒤 방향키로 1px, Shift+방향키로 10px 조정할 수 있습니다.
3. 보정 모드를 고르고 `스캔하기`를 누릅니다.
4. 결과를 확인하고 PNG 또는 JPG로 저장합니다.

## 동작 원리

- `orderPoints` — x 좌표 정렬 후 좌측 두 점을 y로, 우측 두 점을 좌상단과의 거리로 정렬해 TL, TR, BR, BL을 구합니다. 참조 레포의 `order_points`와 같은 방식입니다.
- `measureQuad` — 마주 보는 변의 최대 거리로 결과 사각형 크기를 정합니다. 참조 레포의 `four_point_transform`과 같은 공식입니다.
- `solveHomography` — 목적지 사각형에서 원본 네 점으로 가는 호모그래피를 8x8 선형 시스템으로 풀고, 각 출력 픽셀을 역방향 매핑해 이중선형 보간합니다.
- `toBlackAndWhite` — 그레이스케일, 언샤프 마스크, 가우시안 적응형 임계값(block 21, C 15)을 적용합니다. 참조 레포 `scan.py`의 보정 순서를 따릅니다.
- 자세한 매핑과 참조 커밋은 [docs/memory/reference-algorithm.md](./docs/memory/reference-algorithm.md)에 있습니다.
- 포맷 감지와 디코더 선택은 [docs/memory/image-decoding.md](./docs/memory/image-decoding.md)에 정리했습니다.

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

- `src/app` — Next.js App Router 진입점과 테마
- `src/widgets/document-scanner` — 업로드·스캔·저장 흐름을 조립하는 클라이언트 위젯
- `src/features/corner-editor` — 캔버스 4점 드래그 편집기
- `src/features/scan-result` — 결과 미리보기, 형식 선택, 다운로드
- `src/features/photo-dropzone` — 파일 선택과 드래그 앤 드롭
- `src/shared/lib` — 기하 변환, 워프, 보정, 포맷 감지, 이미지 I/O
- `src/shared/ui` — Button, SegmentedControl, Toaster

## 검증

- `bun test`: 코너 정렬, 목적지 크기, 호모그래피, 워프, 그레이스케일·흑백, 포맷 감지 21개 테스트 통과
- `bun run typecheck`, `bun run lint`, `bun run build` 통과
- Chrome에서 HEIC 1600×1200 샘플을 업로드해 네 점을 드래그하고 609×838 스캔 생성, PNG/JPG 다운로드 확인
- JPG, PNG, WEBP, AVIF, BMP, GIF, TIFF, HEIC 8개 포맷의 실제 파일 업로드 확인
- 스캔·다운로드·모드 전환·포맷 전환 중 콘솔 오류와 외부 네트워크 요청 0건, 모바일 390×844 가로 스크롤 없음

자세한 검증과 남은 위험은 [docs/quality-assurance/scanframe.md](./docs/quality-assurance/scanframe.md)에 있습니다.

## 제약

- 꼭짓점은 자동 감지하지 않습니다. 요구사항에 따라 네 점을 직접 지정합니다.
- 입력 이미지는 긴 변 3000px, 40MB로 제한하고 결과는 1200만 화소로 제한합니다. TIFF 폴백은 디코딩 전 4000만 화소로 제한합니다.
- HEIC/HEIF 폴백은 JPEG로 변환하므로 원본보다 약간의 세대 손실이 있습니다.
- AVIF는 브라우저 네이티브 디코더에 의존합니다. Chrome·Edge·Firefox와 Safari 16.4 이상에서 동작합니다.
- 흑백 보정은 메인 스레드에서 실행됩니다. 6.5MP 기준 약 0.6초가 걸립니다.
- Safari·Firefox 자동 검증은 아직 없습니다. [QA 문서](./docs/quality-assurance/scanframe.md)를 참고하세요.

## 참고

- [andrewdcampbell/OpenCV-Document-Scanner](https://github.com/andrewdcampbell/OpenCV-Document-Scanner) — 4점 원근 변환과 흑백 보정 파이프라인의 참조 구현. Python/OpenCV 코드를 TypeScript로 재구현했습니다. 참조 커밋 `d3683eba1baf7f0dc7bbe6299352777440b91dbf` (2021-01-13).
- `heic2any` (MIT) — HEIC/HEIF 브라우저 변환. 내부 libheif의 라이선스 정책은 배포 시 확인해야 합니다.
- `utif` (MIT), `pako` (MIT) — TIFF 디코딩과 압축 해제.

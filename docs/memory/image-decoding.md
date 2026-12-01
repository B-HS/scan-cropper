# 이미지 포맷 감지와 디코딩

## 대상 파일

- `src/shared/lib/image-format.ts`
- `src/shared/lib/decode-heic.ts`
- `src/shared/lib/decode-tiff.ts`
- `src/shared/lib/image.ts`
- `src/features/photo-dropzone/photo-dropzone.tsx`
- `src/widgets/document-scanner/document-scanner.tsx`

## 리포트

브라우저마다 이미지 코덱 지원 범위가 다르다. Chrome은 HEIC를, Safari 일부 버전은 TIFF를 네이티브로 읽지 못한다. 모든 파일을 항상 wasm 디코더로 처리하면 초기 번들이 커지므로, 네이티브 디코딩을 먼저 시도하고 실패한 HEIC/HEIF·TIFF에만 필요한 디코더를 동적으로 불러오는 방식을 선택했다.

- HEIC/HEIF: `heic2any`로 JPEG(품질 0.95)을 만든 뒤 일반 이미지 경로로 로드한다.
- TIFF: `utif`로 RGBA 픽셀을 디코딩해 캔버스에 그린다.
- AVIF, WEBP, GIF, BMP, ICO, JPG, PNG: 브라우저 네이티브 디코더를 사용한다.
- HEIC/TIFF 디코더는 실제로 그 포맷을 열 때만 로드된다. 초기 페이지 번들에는 포함되지 않는다.
- SVG는 캔버스 보안과 문서 스캔 용도에 맞지 않아 제외한다.
- JPEG XL, JPEG 2000, RAW, PSD, PDF는 전용 디코더를 넣지 않았다. 브라우저가 네이티브로 읽는 경우에만 동작한다.

## 상세

### 포맷 감지

`detectImageFormat`은 `Pick<File, 'name' | 'type'>`을 받아 MIME과 확장자를 함께 본다. 파일 타입이 비어 있거나 `application/octet-stream`인 HEIC 파일도 확장자로 인식하기 위해서다.

- SVG는 MIME과 확장자 중 하나만 맞아도 `svg`로 판정해 거부한다.
- 알 수 없는 `image/*` MIME은 `other`로 두고 네이티브 디코딩을 시도한다.
- 이미지가 아닌 MIME과 확장자는 `unknown`으로 거부한다.
- `IMAGE_FORMATS_LABEL`은 UI와 오류 메시지에서 같은 목록을 쓰기 위한 단일 출처다.
- `IMAGE_FILE_ACCEPT`는 `image/*`와 HEIC/TIFF 관련 확장자를 함께 지정한다.

### 네이티브 우선 로드

`loadImageFile`은 다음 순서로 동작한다.

1. 포맷과 파일 크기를 검증한다.
2. `Blob`을 Object URL로 만들어 `<img>`의 `decode()`를 시도한다.
3. 성공하면 긴 변 3000px 이하로 축소해 작업용 캔버스에 그린다.
4. 실패했고 포맷이 HEIC이면 `heic2any`로 JPEG Blob을 만든 뒤 2번 경로를 다시 사용한다.
5. 실패했고 포맷이 TIFF이면 `utif`로 RGBA를 디코딩한 뒤 작업용 캔버스에 그린다.
6. 그 외에는 지원 형식 목록과 함께 오류를 보여 준다.

Object URL은 디코딩 직후 revoke한다. `<img>`는 이미 디코딩된 데이터를 들고 있으므로 캔버스에 그리는 데 영향이 없다.

### TIFF 폴백

`utif`의 `decode` → `decodeImage` → `toRGBA8` 순서를 쓴다. 여러 IFD가 있으면 태그의 `width * height`가 가장 큰 것을 고르고, 그 결과를 `Uint8ClampedArray`로 복사한다. 디코딩 전에 4000만 화소를 넘는 TIFF는 거부한다. 첫 페이지만 지원하며, 폴백 경로에서는 TIFF 방향 태그를 적용하지 않는다. 네이티브로 TIFF를 읽는 브라우저는 브라우저의 방향 처리를 따른다.

### HEIC 폴백

`heic2any`의 기본 내보내기를 동적 import한다. 출력은 단일 JPEG Blob이며, 여러 장이 반환되는 경우 첫 번째만 사용한다. HEIC 원본의 방향·회전은 libheif가 디코딩한 픽셀에 반영된 뒤 JPEG로 인코딩된다. 중간 JPEG 때문에 원본 대비 약간의 세대 손실이 있다.

### 로딩 UX

HEIC/TIFF 첫 변환은 수백 밀리초가 걸릴 수 있다. 파일 로드에는 `isLoadingFile` 상태와 `loadId` 가드를 두었다.

- 빈 화면에서는 드롭존이 스피너와 "사진을 준비하는 중입니다"를 표시하고 선택 버튼을 비활성화한다.
- 편집 화면에서는 "사진 바꾸기" 버튼이 "불러오는 중"으로 바뀌고, 스캔·보정·초기화 버튼이 비활성화된다.
- 로드 중 이전 스캔이 끝나 결과를 덮어쓰지 않도록 `scanId`를 무효화한다.
- 새 파일을 연속 선택하면 마지막 `loadId`만 화면에 반영한다.

### 번들

- `heic2any`는 약 1.3MB 청크로 분리되어 HEIC를 처음 열 때 로드된다.
- `utif`와 `pako`는 별도 청크로 분리되어 TIFF를 처음 열 때 로드된다.
- 초기 페이지의 정적 청크 목록에는 두 디코더가 포함되지 않는 것을 E2E 요청 로그로 확인했다.

### 라이선스

- `heic2any` 패키지는 MIT다. 내부에 포함된 libheif는 LGPL이므로 배포 시 고지와 소스 제공 정책을 확인해야 한다.
- `utif`는 MIT, `pako`는 MIT다.

### 검증

- 1600×1200 샘플을 JPG, PNG, WEBP, AVIF, BMP, GIF, TIFF, HEIC로 변환해 모두 로드했다.
- HEIC는 Chrome에서 1.3MB 디코더 청크를 포함해 약 316ms에 로드됐다.
- TIFF는 5.5MB 파일이 UTIF 폴백으로 로드됐다.
- 포맷 로드 중 콘솔 오류와 외부 요청은 0건이었다.
- 자세한 결과는 `docs/quality-assurance/scanframe.md`에 있다.

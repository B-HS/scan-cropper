# 엣지 디자인과 확대경

## 대상 파일

- `src/app/globals.css`
- `src/shared/ui/button.tsx`
- `src/shared/ui/segmented-control.tsx`
- `src/shared/ui/confirm-dialog.tsx`
- `src/widgets/document-scanner/document-scanner.tsx`
- `src/features/photo-dropzone/photo-dropzone.tsx`
- `src/features/save-panel/save-panel.tsx`
- `src/features/corner-editor/corner-editor.tsx`

## 리포트

요청은 border와 shadow를 최소화하고, radius를 최대 2px로 제한하며, padding과 margin을 거의 쓰지 않으면서도 공간감 있는 edge design을 만드는 것이었다. 동시에 헤더 이름을 `Photo Scanner & Cropper`로 바꾸고, 확대경으로 정확한 크롭 지점을 보여야 했다.

카드 대신 전체 폭의 작업 영역과 1px 구분선, 타이포그래피와 큰 여백으로 공간을 만들었다. 색은 warm paper, ink, vermilion 한 가지 accent로 제한했다.

## 상세

### 토큰

- 배경 `#f4f2ec`, 전경 `#1b1916`, 선 `#d6d0c4`, muted `#6c675e`
- accent `#e4572e` — 크롭 라인, 워드마크의 앰퍼샌드, 활성 상태, 확대경 테두리, 슬라이더 thumb
- 모든 radius 토큰을 2px로 고정하고 컴포넌트는 `rounded-[2px]` 또는 각진 모서리를 쓴다.
- 그림자는 사용하지 않는다. Sonner 토스트도 CSS에서 shadow를 제거하고 2px radius와 1px border로 덮는다.
- 슬라이더 thumb는 10×14px, 1px radius의 사각형이다.

### 레이아웃

- 헤더는 48px, 하단 1px 선, 종이 배경 95% + blur.
- 히어로는 화면 폭 전체에서 `border-x`를 가진 2열 그리드다. 왼쪽은 큰 제목·설명·번호가 붙은 3개 특징, 오른쪽은 드롭 패널이다.
- 에디터는 화면 폭 전체 그리드다. 왼쪽은 파일 정보·모드·캔버스·힌트, 오른쪽은 360px 저장 레일이다.
- 저장 레일은 1px 왼쪽 선으로 구분하고 바깥 카드/그림자 없이 섹션을 1px 선으로 나눈다.
- 데스크톱에서 저장 레일은 sticky이며 뷰포트 높이 안에서 내부 스크롤한다.
- 버튼·세그먼트·입력은 h-7~h-9, px-2~4의 작은 패딩을 쓴다. 여백은 카드 padding 대신 그리드와 큰 타이포그래피로 만든다.

### 타이포그래피와 브랜드

- `Photo Scanner & Cropper`를 10px, 0.16em tracking의 uppercase 워드마크로 표시한다. 앰퍼샌드만 accent 색이다.
- 태그라인은 `Scan / Crop`을 사용한다.
- 히어로 제목은 화면 폭에 따라 2rem부터 3.8rem까지 커지며, CJK orphan을 막기 위해 최대 폭을 20ch로 잡는다.
- 모노스페이스는 파일명·픽셀·용량 같은 수치에 사용한다.

### 확대경

- 드래그 중인 코너 옆에 3배 확대 loupe를 그린다.
- loupe는 현재 캔버스 폭의 34%를 88–144px로 클램프한 정사각형이다. 코너 근처에서는 반대쪽으로 뒤집고 캔버스 밖으로 나가지 않게 clamp한다.
- 소스 이미지는 축소 전 원본 캔버스에서 샘플링해 화면 배율보다 자세한 픽셀을 보여 준다.
- 중앙에 십자선과 2×2 accent 점, 좌상단에 `×3` 라벨을 그린다.
- 코너 핸들은 채운 원 대신 14–16px의 빈 사각 링으로 바꿔 정확한 지점을 가리지 않게 했다.
- 포인터 캡처로 캔버스 밖으로 드래그해도 loupe와 좌표 갱신이 유지된다.

### 남은 위험

- 작은 accent 텍스트는 대비가 낮을 수 있어 상태 문구는 가능한 한 전경색을 함께 사용한다.
- 실제 모바일 터치에서 loupe 크기와 위치는 추가 QA가 필요하다.

### 후속 정리

- 에디터 타이틀 블록은 `lg:grid-cols-[1fr_auto_1fr]` 3열 그리드의 중앙 열에 두고 Reset/Scan은 오른쪽에 둔다. 모바일은 좌측 정렬을 유지한다.
- 와이드 화면 flush는 header와 footer에만 `wide-flush-left`/`wide-flush-right`로 적용한다. 히어로·에디터 파일 메타·힌트는 프레임 안쪽 패딩을 유지한다.
- 히어로의 01/02/03 feature는 왼쪽 열 하단에 두고 상단 1px 선과 세로 구분선을 유지한다. 드롭존의 포맷·용량 안내는 CTA 아래에 둔다.
- 사이트 footer는 제거했다. 로컬 처리 문구는 저장 패널과 SEO 콘텐츠에 남기고, 로케일 대체 링크는 head hreflang과 sitemap이 담당한다.
- 워드마크는 홈 링크다. 사진이 로드된 상태에서 누르면 Radix Dialog 기반 `ConfirmDialog`가 1px border, 2px radius, 그림자 없는 스타일로 뜬다. 확인 시 진행 중 로드·스캔을 무효화하고 홈으로 돌아간다.
- SCAN RESULT 헤더와 에디터 top bar는 `lg:h-14 xl:h-16`을 공유한다. 타이틀 블록은 `leading-none`/`leading-tight`로 줄여 64px 안에서 위아래 여백을 확보하고, 두 헤더의 하단 1px 선이 같은 높이에 놓인다.
- 헤더 우측에는 GitHub 저장소 아이콘 링크를 두고 새 탭으로 연다(`target='_blank'`, `rel='noopener noreferrer'`). lucide 1.84에 brand 아이콘이 없어 inline SVG를 쓴다.

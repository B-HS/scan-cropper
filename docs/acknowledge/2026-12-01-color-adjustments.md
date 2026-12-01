# 2026-12-01 색보정·에디터 헤더 결정

## 사용자 결정

- workflow B(다중 에이전트 없이 pen 직접 수행)로 진행한다.
- Advanced settings에 노출·WB·black·white 등 Photoshop 계열 색보정을 최대한 넣고, 긴 스크롤을 막기 위해 탭으로 분류한다.
- 에디터의 CORNERS 타이틀/설명 문구는 제거하고 Reset/Scan을 MODE 탭 옆으로 옮긴다.
- SCAN RESULT 헤더 높이를 왼쪽 MODE 탭이 있는 파일 메타 행과 맞춘다.

## 적용

- Advanced settings를 1차로 Light/Color/Detail/Effects/Output 5탭으로 나눴다. 총 18개 색보정 슬라이더와 Output 4개 컨트롤.
- 색보정은 미리보기·저장 Blob에만 적용하는 비파괴 방식이다. 스캔 결과 자체는 유지된다.
- CORNERS 타이틀/설명은 제거하고 `sr-only` h1만 남겼다. Reset/Scan은 파일 메타 행의 MODE 탭 오른쪽에 둔다. SCAN RESULT 헤더와 파일 메타 행은 44px로 맞춘다.
- 후속 요청으로 Curves와 Color Mixer 탭을 추가했다. Curves는 RGB/Red/Green/Blue 채널별 포인트 곡선, Mixer는 8개 색상 범위의 Hue/Saturation/Luminance를 제공한다. Selective Color와 parametric curve는 포함하지 않았다.
- 실제 iPhone Safari에서 18개 기본 슬라이더와 Curves·Mixer 반응성, 12MP Detail 메모리는 사용자가 실기기에서 확인한다.
- 5탭 시점의 앱 배포 커밋은 `d5efe04`, 프로덕션 배포는 `dpl_7tE8j5BXVma12SuEzYkiN14c3MEp`다.

# 색보정 5탭

![Color adjustments](../assets/color-adjustments.png)

## 범위

Advanced settings에 Camera Raw 계열의 색보정을 추가하고, 긴 스크롤을 줄이기 위해 5개 탭으로 나눴다.

| 탭      | 컨트롤                                                                     |
| ------- | -------------------------------------------------------------------------- |
| Light   | Exposure, Contrast, Highlights, Shadows, Whites, Blacks, Brightness, Gamma |
| Color   | Temperature(WB), Tint, Vibrance, Saturation, Hue                           |
| Detail  | Sharpen, Clarity                                                           |
| Effects | Vignette, Grain, Fade                                                      |
| Output  | Custom width, Rotation, Flip, File name                                    |

- 각 탭에 `Reset tab`, 하단에 `Reset all`을 둔다.
- 조정값이 바뀌면 예상 용량·미리보기·다운로드 Blob이 같은 설정으로 다시 계산된다.
- 색보정은 스캔 결과를 직접 바꾸지 않는다. 미리보기와 저장 Blob에만 적용하는 비파괴 방식이다.

## 대상 파일

- `src/shared/lib/color-adjustments.ts`
- `src/features/save-panel/adjustment-controls.ts`
- `src/features/save-panel/adjustment-slider.tsx`
- `src/features/save-panel/save-panel.tsx`
- `src/shared/i18n/messages/en.ts`, `ko.ts`, `ja.ts`

## 처리 순서

1. Detail이 0보다 크면 3×3 separable box blur로 unsharp mask를 적용한다.
2. White balance(temperature/tint)와 exposure를 채널별로 적용한다.
3. Luma 기반 65,536-entry tone LUT로 shadows/highlights/whites/blacks/contrast/brightness/gamma/fade를 적용한다.
4. Saturation/vibrance와 hue 회전 행렬을 적용한다.
5. Vignette와 deterministic grain을 적용한다. Alpha는 유지한다.

### Tone LUT

- 입력 채널 0–255와 WB/exposure 이후 luma 0–255의 조합으로 256×256 LUT를 만든다.
- Highlights/Shadows/Whites/Blacks는 smoothstep 가중치로 밝기 영역을 나눈다.
- Contrast는 0.5 기준으로, Fade는 0.5 쪽으로 이동한다.
- LUT는 조정값이 바뀔 때 한 번만 만들고, 픽셀 루프에서는 조회만 한다.

### Detail

- Sharpen과 Clarity는 3×3 box blur와 원본의 차이를 더하는 unsharp mask다.
- `strength = min(1.4, sharpen/100*0.8 + clarity/100*0.5)`.
- 미리보기와 전체 출력의 해상도가 달라 같은 값에서도 날카로움 차이가 날 수 있다.

### Effects

- Vignette: 중심에서의 정규화 거리 제곱으로 모서리를 어둡게/밝게 한다. 양수는 어둡게.
- Grain: x/y 해시로 결정적인 노이즈를 더한다. 미리보기와 출력의 픽셀 좌표가 달라 패턴은 완전히 같지 않다.
- Fade: tone LUT에서 0.5 쪽으로 이동해 blacks를 들어 올린다.

## UI

- `AdjustmentSlider`는 label, 값 표시, range input을 한 행에 둔다. 기존 `range-edge` 스타일을 쓴다.
- 탭은 `role='tablist'`/`role='tab'`/`role='tabpanel'`을 쓰고, 5열 그리드다.
- 모바일에서는 파일 메타 행의 Reset/Scan과 함께 동작하고, 탭 바는 390px에서 가로 오버플로가 없다.
- Output 탭은 기존 회전·반전·custom width·file name을 모아 Advanced settings 안의 스크롤을 줄인다.

## 검증

- `color-adjustments.test.ts` 7개: identity, exposure, temperature, saturation, vignette, fade, grain. 전체 42 tests pass.
- `test-adjustments.ts`: 5탭, Light 8 슬라이더, Exposure -2로 미리보기 어두워짐(183,181,179 → 46,45,45), Temperature +100으로 R-B 증가(57/45/34), Reset all로 원복(183,181,179), Output 탭 컨트롤, 모바일 overflow 없음, 오류 0건.
- `test-refinements.ts`: 파일 메타 행 44px, SCAN RESULT 헤더 44px, Reset/Scan이 파일 메타 행에 있음, 타이틀은 sr-only, PNG 품질 슬라이더만 Quality role로 확인.
- flagship·share·formats·PWA guide·PWA/SEO 회귀 통과.
- 라이브 `https://photo.hyns.dev`에서도 5탭, exposure/temperature/reset, 44/44 헤더, HEIC·저장 회귀를 확인했다.
- 실제 iPhone Safari에서 18개 슬라이더의 체감 반응성과 큰 출력의 Detail 메모리는 실기기 확인이 필요하다.

## 제한

- Photoshop의 전체 Curves, Color Mixer, Selective Color, HSL per-color range는 포함하지 않았다. 이번 범위는 Camera Raw 계열의 주요 슬라이더다.
- Detail은 12MP 출력에서 원본·blur·출력 배열을 함께 만들어 메모리 사용량이 늘어난다. 기본값은 0이라 필요한 경우에만 비용이 든다.
- 미리보기와 출력의 해상도가 달라 Sharpen/Clarity/Grain은 픽셀 단위로 완전히 같지 않다.
- 톤 매핑은 문서 스캔에 맞춘 근사 곡선이며 색관리 프로파일 변환은 하지 않는다.

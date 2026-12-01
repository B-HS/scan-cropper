# 색보정 7탭

![Color adjustments](../assets/color-adjustments.png)

## 범위

Advanced settings에 Camera Raw·Photoshop 계열의 색보정을 추가하고, 긴 스크롤을 줄이기 위해 7개 탭으로 나눴다.

| 탭      | 컨트롤                                                                      |
| ------- | --------------------------------------------------------------------------- |
| Light   | Exposure, Contrast, Highlights, Shadows, Whites, Blacks, Brightness, Gamma  |
| Color   | Temperature(WB), Tint, Vibrance, Saturation, Hue                            |
| Curves  | RGB/Red/Green/Blue 채널별 포인트 곡선                                       |
| Mixer   | Red/Orange/Yellow/Green/Aqua/Blue/Purple/Magenta × Hue·Saturation·Luminance |
| Detail  | Sharpen, Clarity                                                            |
| Effects | Vignette, Grain, Fade                                                       |
| Output  | Custom width, Rotation, Flip, File name                                     |

- 각 탭에 `Reset tab`, 하단에 `Reset all`을 둔다.
- 조정값이 바뀌면 예상 용량·미리보기·다운로드 Blob이 같은 설정으로 다시 계산된다.
- 색보정은 스캔 결과를 직접 바꾸지 않는다. 미리보기와 저장 Blob에만 적용하는 비파괴 방식이다.

## 대상 파일

- `src/shared/lib/color-adjustments.ts`
- `src/features/save-panel/adjustment-controls.ts`
- `src/features/save-panel/adjustment-slider.tsx`
- `src/features/save-panel/curve-editor.tsx`
- `src/features/save-panel/curve-panel.tsx`
- `src/features/save-panel/mixer-panel.tsx`
- `src/features/save-panel/save-panel.tsx`
- `src/shared/i18n/messages/en.ts`, `ko.ts`, `ja.ts`

## 처리 순서

1. Detail이 0보다 크면 3×3 separable box blur로 unsharp mask를 적용한다.
2. White balance(temperature/tint)와 exposure를 채널별로 적용한다.
3. Luma 기반 65,536-entry tone LUT로 shadows/highlights/whites/blacks/contrast/brightness/gamma/fade를 적용한다.
4. Saturation/vibrance와 hue 회전 행렬을 적용한다.
5. Color Mixer가 HSL로 선택 색상 범위의 hue/saturation/luminance를 이동한다.
6. RGB·채널별 Curve LUT를 순서대로 조회한다.
7. Vignette와 deterministic grain을 적용한다. Alpha는 유지한다.

### Tone LUT

- 입력 채널 0–255와 WB/exposure 이후 luma 0–255의 조합으로 256×256 LUT를 만든다.
- Highlights/Shadows/Whites/Blacks는 smoothstep 가중치로 밝기 영역을 나눈다.
- Contrast는 0.5 기준으로, Fade는 0.5 쪽으로 이동한다.
- LUT는 조정값이 바뀔 때 한 번만 만들고, 픽셀 루프에서는 조회만 한다.

### Curves

- 채널마다 `{ x, y }` 포인트 배열을 유지한다. 기본값은 (0,0), (0.25,0.25), (0.5,0.5), (0.75,0.75), (1,1) 5개다.
- 0과 1 끝점은 x가 고정되고 y만 움직인다. 중간 포인트는 x·y 모두 움직이며 이웃과 최소 0.02 간격을 유지한다.
- 그래프를 클릭하면 포인트가 추가되고, 포인트를 더블클릭하거나 Delete/Backspace로 삭제한다. ArrowUp/Down은 y, ArrowLeft/Right는 중간 포인트의 x를 바꾼다.
- Fritsch–Carlson monotone cubic으로 포인트 사이를 보간해 256-entry LUT를 만든다. 단조성이 유지되어 overshoot가 없다.
- RGB LUT를 적용한 뒤 Red/Green/Blue LUT를 각각 적용한다.
- 그래프는 208×208px SVG이고, 포인터 캡처로 캔버스 밖까지 드래그할 수 있다.

### Color Mixer

![Color mixer](../assets/color-mixer.png)

- 8개 범위의 중심 hue는 Red 0°, Orange 30°, Yellow 60°, Green 120°, Aqua 180°, Blue 240°, Purple 280°, Magenta 320°다.
- 픽셀 hue는 인접한 두 범위에 선형 가중치로 배분한다. 예를 들어 40°는 Orange 2/3, Yellow 1/3이다.
- Hue 슬라이더 ±100은 범위 중심에서 최대 ±40° 이동, Saturation ±100은 HSL 채도 배율 0–2, Luminance ±100은 lightness ±0.35다.
- 채도가 0.01 이하인 회색 픽셀은 mixer를 건너뛴다.
- 선택 범위는 Mixer 탭의 4×2 칩으로 바꾼다. 슬라이더는 선택한 범위의 값만 보여 준다.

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
- 탭은 `role='tablist'`/`role='tab'`/`role='tabpanel'`을 쓰고, 7열 그리드다. 390px에서 가로 오버플로가 없다.
- Curves 탭은 RGB/Red/Green/Blue 채널 칩, 208px 그래프, 조작 힌트로 구성한다.
- Mixer 탭은 8개 범위 칩과 Hue·Saturation·Luminance 슬라이더 3개만 보여 세로 길이를 줄인다.
- 모바일에서는 파일 메타 행의 Reset/Scan과 함께 동작한다.
- Output 탭은 기존 회전·반전·custom width·file name을 모아 Advanced settings 안의 스크롤을 줄인다.

## 검증

- `color-adjustments.test.ts` 12개: identity, exposure, temperature, saturation, vignette, fade, grain, curve identity/lift, red curve 격리, mixer saturation/luminance/hue. 전체 47 tests pass.
- `test-adjustments.ts`: 7탭, Light 8 슬라이더, Exposure -2로 미리보기 어두워짐(183,181,179 → 46,45,45), Temperature +100으로 R-B 증가(57/45/34), Reset all로 원복.
- Curves: 5포인트, RGB Point 4를 올려 183 → 235, 클릭으로 6번째 포인트 추가, 드래그로 어둡게, 더블클릭으로 삭제, Reset tab 원복. Red Point 4를 올리면 R만 183 → 235로 바뀌고 G/B는 유지된다.
- Mixer: 8개 범위, 3개 슬라이더, Orange Luminance +100으로 183 → 255, Reset tab 원복.
- 모바일 390px에서 7탭·그래프·믹서 칩의 가로 오버플로가 없고 콘솔·페이지 오류 0건이다.
- `test-refinements.ts`: 파일 메타 행 44px, SCAN RESULT 헤더 44px, Reset/Scan이 파일 메타 행에 있음, 타이틀은 sr-only, PNG 품질 슬라이더만 Quality role로 확인.
- flagship·share·formats 회귀 통과.
- 라이브 `https://photo.hyns.dev`에서도 7탭, curve 183→235, mixer 183→255, 추가·드래그·삭제·reset, 44/44 헤더, HEIC·저장 회귀를 확인했다.
- 실제 iPhone Safari에서 포인터 드래그 감도와 12MP Mixer·Detail 메모리는 실기기 확인이 필요하다.

## 제한

- Photoshop의 Selective Color와 HSL per-color range는 포함하지 않았다. Curves는 채널별 1D 곡선이고 parametric curve나 색상별 curve는 없다.
- Color Mixer는 HSL 근사다. Photoshop의 Lab 기반 범위 판정과 완전히 같지 않으며, 무채색 픽셀에는 적용되지 않는다.
- Mixer가 켜지면 픽셀마다 RGB→HSL→RGB 변환을 한다. 12MP 출력에서 슬라이더 반응이 느려질 수 있다.
- Detail은 12MP 출력에서 원본·blur·출력 배열을 함께 만들어 메모리 사용량이 늘어난다. 기본값은 0이라 필요한 경우에만 비용이 든다.
- 미리보기와 출력의 해상도가 달라 Sharpen/Clarity/Grain은 픽셀 단위로 완전히 같지 않다.
- 톤 매핑은 문서 스캔에 맞춘 근사 곡선이며 색관리 프로파일 변환은 하지 않는다.

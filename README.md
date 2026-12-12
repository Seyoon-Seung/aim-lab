# AIM LAB — 에임 & 반응 속도 테스트

설치나 빌드 없이 동작하는 단일 페이지 웹앱입니다. 마우스와 터치 모두 지원하며, 오프라인에서도 실행되는 PWA입니다.

## 테스트 종류

| 모드 | 측정 내용 |
| --- | --- |
| 시각 반응 | 화면이 초록색으로 바뀐 순간부터 누르기까지의 시간 (평균·중앙값·편차) |
| 플릭 에임 | 무작위로 나타났다 사라지는 표적을 맞힌 수, 명중률, 평균 명중 시간 |
| 그리드샷 | 격자 위의 표적을 연속으로 맞히는 속도 (3×3 / 4×4 / 5×5) |
| 트래킹 | 움직이는 원 위에 커서를 유지한 비율 |

시간(15/30/60초)·난이도·라운드 수·효과음·진동을 설정할 수 있고, 최고 기록은 설정 조합별로 저장됩니다.
모든 기록은 브라우저 `localStorage`에만 저장되며 서버로 전송되지 않습니다. 홈 화면 하단의 "저장 데이터 모두 삭제"로 지울 수 있습니다.

## 실행

서비스 워커(오프라인·설치)는 `http(s)`에서만 동작하므로 로컬 서버로 여세요.

```bash
python3 -m http.server 8000
# http://localhost:8000
```

`index.html`을 파일로 직접 열어도 테스트는 동작하지만 설치·오프라인 기능은 비활성입니다.

## 테스트

Playwright(Chromium)가 설치돼 있으면 스모크 테스트를 돌릴 수 있습니다. PC·iPhone·폰 가로 화면에서 전 모드 실행, 반응 측정 완주, 매니페스트, 오프라인 재로드, 콘솔 오류와 404를 검사합니다.

```bash
npm install
npx playwright install chromium
npm test
```

## 배포 (GitHub Pages)

1. 저장소 **Settings → Pages**에서 Source를 `Deploy from a branch`, 브랜치 `main` / `(root)`로 지정합니다.
2. 모든 경로가 상대 경로라 `https://<user>.github.io/aim-lab/` 같은 하위 경로에서도 동작합니다.
3. `index.html` 등을 수정해 배포할 때는 `sw.js`의 `VERSION`을 올리세요. 이전 캐시가 정리됩니다.

## 구성

- `index.html` — 앱 전체(HTML/CSS/JS), 외부 의존성 없음
- `sw.js`, `manifest.webmanifest` — 오프라인·설치
- `tests/smoke.cjs` — 스모크 테스트
- `icon*.png`, `apple-touch-icon.png`, `icon.svg`, `og.png` — 아이콘과 공유 이미지

## 참고

- 결과 등급은 앱이 정한 참고 기준이며 공인된 통계가 아닙니다.
- 반응 속도에는 모니터 주사율, 입력 장치 지연이 포함됩니다.
- 라이선스는 아직 지정되지 않았습니다.

## 접근성

- 키보드만으로 모드 선택, 설정, 시작, 시각 반응 테스트(Space 또는 Enter), 중단(Esc)이 가능합니다.
- 플릭 에임, 그리드샷, 트래킹은 마우스나 터치 위치를 측정하는 테스트라 키보드로는 진행할 수 없습니다.
- 터치 타깃은 44px 이상, 본문 대비는 WCAG AA(4.5:1) 이상이며 `prefers-reduced-motion`, `prefers-contrast`, `forced-colors`를 따릅니다.

# 15조 개발 가이드

## 어디서 실행하나요?

팀 저장소의 `docs/1-plan/OnePass_Check_Custom_Trip.html`은 초기 기획 시안이다. 현재 실행 앱은 이 저장소의 `onepass-flight/` 폴더에 있다. 저장소 루트에는 package.json이 없으므로 앱 명령은 `onepass-flight/`에서 실행한다.

## 승인 후 확인 순서

1. 앱 폴더에서 package.json과 pnpm-lock.yaml을 확인한다. 처음이면 `pnpm install --frozen-lockfile`을 실행한다.
2. `pnpm dev`로 실행하고 터미널에 표시된 주소를 연다. 예시 여행은 실시간 API 요청 없이 검증할 수 있다.
3. 예시 여행 체험하기 → 제주 왕복 → 여행 수정 → 7C102 수정에서 좌석을 바꾸고 수하물 비교를 본다. PDF 입력은 `samples/`의 가상 항공권으로 확인한다.
4. `pnpm test`, `pnpm run build`, `pnpm run typecheck`를 순서대로 실행한다. 현재 lint 스크립트가 없으므로 미실행 사실을 기록한다. 스크립트가 있는 프로젝트에서는 팀의 lint 검사도 실행한다.
5. 브라우저에서 PC와 휴대폰 폭의 동작을 확인하고 실제 확인 결과만 남긴다.

## 데이터와 배포

- 항공편은 서버가 직접 조회한다. 수하물은 앱에 포함된 규정과 선택한 운임으로 계산한다. 외부 자동화나 생성형 AI 호출 없이 이 흐름을 실행한다.
- 실시간 조회용 환경변수 이름은 `AERODATABOX_API_KEY`다. 값은 서버 설정 또는 로컬 .env.local에만 두고 채팅·문서·로그·Git에 남기지 않는다. 키가 없으면 실시간 조회 대신 명시된 예시 여행을 이용한다.
- 커밋 전 추적 파일과 추가할 변경 내용을 검사한다. .gitignore만으로 안전하다고 단정하지 않는다. 키가 노출되면 즉시 폐기하고 재발급한다.
- 공개 사이트는 ChatGPT Sites에서 서버리스 경로와 함께 동작한다. 저장소와 자동으로 맞춰지지 않으므로 합친 뒤 다시 배포해야 한다. Vercel에는 아직 배포하지 않았고, 배포 전에 승인을 받는다. Vercel에 연결할 때는 Root Directory를 `onepass-flight`로 지정한다.

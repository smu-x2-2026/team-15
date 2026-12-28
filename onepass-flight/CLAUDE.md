# OnePass Check 검토 안내

## 추가 개발 시 지킬 기준

- 앱 코드는 이 폴더에서만 고친다. 팀 공통 규칙은 저장소 루트의 CLAUDE.md를 따르고, 결정과 기록은 루트의 docs/5-spec과 logs/run-log.md에 남긴다.
- 먼저 요청과 관련된 기존 구현과 테스트를 읽고 필요한 부분만 변경한다. 기존 기능, 디자인, 저장된 여행의 호환성, PDF 처리와 서버 경로를 유지한다. 전체 재작성이나 설정 변경은 별도 승인을 받는다.
- 기존 테스트를 유지하고 변경 전후에 pnpm test, pnpm run build, pnpm run typecheck를 순서대로 확인한다. 첫 실행 전 pnpm install --frozen-lockfile을 실행한다. 실패한 검사는 그대로 보고한다.
- 환경변수 값은 사용자가 직접 설정한다. GitHub 반영과 배포는 별도 요청을 받은 경우에만 진행한다.

이 폴더가 실행 앱이다. 명령은 이 폴더에서 실행한다. 여러 예매처에서 산 항공권을 한 일정에 모아 다음 항공편과 체크인 시간을 확인하고 구간별 수하물을 비교하는 한국어 웹사이트다.

## 검토 순서

1. README.md와 이 파일을 읽고 app/page.tsx에서 등록, 일정, 수하물 비교의 흐름을 추적한다. 저장소 루트의 docs/5-spec은 팀의 설계 기록이다. 실제 구현과 차이가 있으면 코드 위치와 재현 방법을 함께 적는다.
2. pnpm test, pnpm run build, pnpm run typecheck를 순서대로 실행한다. 검사는 로컬 예시와 모의 응답으로 수행한다. 실제 예약이나 유료 API 호출은 별도 승인을 받는다.
3. pnpm dev로 실행한다. PC와 375px 화면에서 아래 시나리오를 확인한다. 검증한 결과와 코드로만 확인한 내용을 구분하고 문제는 파일·줄 번호, 재현 순서, 예상 결과와 실제 결과로 보고한다.
4. 검토 요청만 받은 경우 수정, 배포, 커밋, 푸시, 병합은 보류한다. 비밀 값과 실제 승객 정보는 읽거나 출력하거나 공유하지 않는다. 예시 항공편만 사용한다.

## 코드 지도

| 기능 | 확인할 파일 |
|---|---|
| 입력·여러 구간·부분 실패·직접 입력 | app/flight-search.tsx, lib/manual-flight.ts |
| 전자항공권 PDF | lib/pdf-tickets.ts, lib/ticket-parser.ts, public/pdfjs-5.4.624/reader.js |
| 실시간 조회 | app/api/flight/route.ts, lib/flight.ts |
| 다음 항공편·지연·결항·수동 갱신 | app/next-flight.tsx, app/flight-updates.tsx, lib/next-flight.ts, lib/flight-updates.ts |
| 시간대와 체크인 | app/check-in-panel.tsx, lib/check-in-time.ts |
| 수하물 규정 숫자·출처 | data/README.md, data/airlines/*.json, data/common.json, lib/airline-rules.ts |
| 운임·수하물·초과 요금 | app/journey-summary.tsx, app/baggage-card.tsx, app/jeju-air-baggage.tsx, app/air-france-baggage.tsx, lib/korean-air-baggage.ts, lib/extra-airlines.ts, app/excess-baggage.tsx |
| 저장·수정·삭제·공유 | app/trip-data.ts, app/trip-controls.tsx |
| 개인 예매 링크·공식 출도착 링크 | app/booking-links.tsx, lib/booking.ts, app/official-status.tsx |
| 예시·검증 | lib/examples.ts, tests/journey.cjs, tests/jeju-basic.cjs, tests/seat-first.cjs, tests/rules-data.cjs |

## 브라우저에서 확인할 흐름

- 예시 여행 체험하기 → 제주 왕복 → 여행 수정 → 7C102 수정 → 좌석 변경 → 수정 적용 → 수하물 비교. 수하물 비교에는 좌석 선택 상자가 없다. 베이직은 무료 위탁 미포함이 한 번만 표시돼야 한다. 스탠다드 15kg, BIZ LITE 30kg이며 왕복 공통 기준은 각각 15kg, 20kg이다.
- 유럽 한 달 여행 → 여행 중 체험하기 → 운항 변경 체험. 1시간 지연과 결항을 선택해 다음 항공편과 경고를 확인한다. 예시 상황이 저장·공유에 들어가는지도 검사한다.
- 예시 여행을 저장하고 첫 구간을 제거한 뒤 다시 열어 다음 항공편이 바뀌는지 확인한다. 기존 공유 링크는 생성 당시의 일정이다. 예매처 링크는 브라우저에만 저장한다.

## 구현 경계

항공편 조회는 편명과 출발 공항 현지 날짜를 사용한다. 좌석(운임)은 편명·날짜와 함께 처음에 입력하거나 PDF에서 읽은 값을 확인한다. 예약번호 조회, 자동 체크인, 결제, n8n, DB는 사용하지 않는다. 공식 출도착 버튼은 고정 조회 페이지로 이동하며 편명과 날짜 자동 전달은 후속 과제다. 항공사별 적용 범위와 미확인 조건은 코드에서 확인한다.

로컬 실행은 Next.js 서버 경로를 쓴다. docs/hosting에는 공개 시안의 별도 정적 빌드와 Worker 코드가 참고용으로 들어 있다. 공개 시안의 배포 설정과 인증 정보는 제외했다. 이 검토본은 PR #7의 베이직 문구 수정까지 포함한다.

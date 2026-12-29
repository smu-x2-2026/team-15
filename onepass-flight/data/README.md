# 수하물 규정 데이터

앱이 읽는 수하물 규정이다. 숫자를 고칠 때는 코드가 아니라 이 폴더의 JSON을 고친다.

| 파일 | 항공사 |
|---|---|
| `airlines/7C.json` | 제주항공 국내선과 국제선 |
| `airlines/KE.json` | 대한항공 |
| `airlines/AF.json` | 에어프랑스 파리–리스본 일반석 |
| `airlines/LJ.json` | 진에어 |
| `airlines/TW.json` | 트리니티항공(구 티웨이) |
| `airlines/OZ.json` | 아시아나항공(통합 전 참고값) |
| `airlines/ZE.json` | 이스타항공 |
| `airlines/RF.json` | 에어로케이 |
| `airlines/YP.json` | 에어프레미아 국제선 |
| `airlines/U2.json` | 이지젯 프라하–런던 게트윅 스탠다드 |
| `airlines/FR.json` | 라이언에어 스탠스테드–포르투, 프라하–스탠스테드 |
| `airlines/TP.json` | TAP 포르투갈항공 일부 유럽 노선 일반석 |
| `airlines/LO.json` | LOT 폴란드항공 바르샤바–바르셀로나·마드리드·인천 일반석 |
| `airlines/VJ.json` | 비엣젯항공 한국–베트남 |
| `airlines/VN.json` | 베트남항공 한국–베트남 일반석 |
| `airlines/SQ.json` | 싱가포르항공 한국–싱가포르 일반석 |
| `airlines/MM.json` | 피치항공 한국–일본 |
| `unconfirmed.json` | 공식 페이지를 열지 못해 숫자를 넣지 않은 항공사(에어부산, 에어서울) |
| `common.json` | 함께 쓰는 크기 기준 |

## 확인한 날

- `aiCheckedAt`: AI가 공식 페이지를 읽고 무료 수하물 숫자를 맞춰 본 날이다. 초과 요금은 포함하지 않는다. 사람이 확인했다는 뜻이 아니다.
- `verifiedAt`: 사람이 원문과 대조를 마친 날이다.

진에어·에어부산·에어서울 공식 사이트는 자동 접속을 막아 2026-12-28에 읽지 못했다. 막힌 페이지를 우회하지 말고 사람이 직접 열어 확인한다. 진에어 국내선은 2026-12-29에 공식 안내와 대조했다. 같은 날 다시 볼 때는 안내 페이지가 막혀 공개된 약관 PDF로 기내 크기와 위탁 무게만 확인했다. 국제선 무료 위탁은 지금 약관에 숫자가 없어 확인하지 못했다. 에어프랑스는 일부 운임의 위탁 개수가 공식 페이지에 나뉘어 있지 않아 `aiCheckedAt`을 비워 둔다. 항공사별 결과는 저장소 루트의 `docs/5-spec/airline-review.md`에 있다. 일본항공은 접속을 막았고, 전일본공수와 캐세이퍼시픽은 숫자를 읽지 못해 넣지 않았다.

## OpenAI 이중 점검

`scripts/check-rules.cjs`는 OpenAI가 공식 사이트에서 찾은 숫자를 저장된 값과 비교한다. 내 컴퓨터에서만 실행하고 앱은 부르지 않는다. 제주항공 `7C`, 대한항공 `KE`, 트리니티 `TW`, 이스타 `ZE`, 에어로케이 `RF`, 에어프레미아 `YP`를 점검할 수 있다. 실제로 점검을 마친 항공사는 파일에 `crossCheckedAt`이 있다. 아래 명령의 `7C`를 바꿔 쓴다. OpenAI에는 저장된 값을 알려 주지 않는다.

1. `node scripts/check-rules.cjs 7C`: 점검할 항목만 보여 준다. 무료다.
2. `.env.local`에 `OPENAI_API_KEY`를 넣고 `node scripts/check-rules.cjs 7C --run`: 실제로 점검한다. **요금이 나온다.** 키가 없으면 예시만 보여 준다.
3. "다름"이면 사람이 공식 주소를 열어 본 뒤 `--apply --accept=항목이름`으로 승인한 것만 넣는다. "못 찾음"은 미확인으로 둔다. OpenAI가 페이지를 연 기록이 없으면 도구가 그 공식 페이지를 직접 받아 인용 문구를 찾고, 있을 때만 인정한다. 도구가 읽을 수 있는 공식 페이지(제주항공, 트리니티, 이스타)는 원문을 OpenAI에 함께 보낸다. 대한항공은 화면이 스크립트로 그려지고 에어로케이·에어프레미아는 자동 접속을 막아, OpenAI가 못 찾는 항목이 많다. 이런 항목은 사람이 확인한다.
4. 모두 일치하면 `node scripts/check-rules.cjs 7C --apply`로 점검 날짜 `crossCheckedAt`을 적는다. AI 점검일이며 사람이 확인한 `verifiedAt`과 다르다.

숫자를 승인해 바꾸면 `verifiedAt`은 `null`로 돌아간다.

## 규정 API

항공사가 공개한 수하물 규정 API는 찾지 못했다. `GET /api/baggage`가 이 폴더의 값을 돌려준다. 키가 필요 없다.

`/api/baggage?number=ZE201&date=2026-12-30&from=GMP&to=CJU&fare=discount`

`fare`를 빼면 고를 수 있는 좌석 목록이 나온다. 앱이 모르는 공항은 `fromIcao`, `toIcao`(예: `RJAA`)를 함께 보낸다. 응답의 `rule`에서 `null`은 제한이 따로 없다는 뜻이다. 단, `holdSize`의 `null`은 크기 기준 미확인이다. 화면은 이 API의 값을 쓰고, 연결이 안 되면 앱에 함께 담긴 같은 값을 쓴다.

## 고치는 순서

1. `sources`의 공식 주소를 열어 숫자를 비교한다.
2. 다르면 JSON의 숫자를 고친다. 화면의 계산과 안내 문장에 함께 반영된다.
3. 사람이 원문과 대조를 마쳤을 때만 `verifiedAt`에 날짜(`"2026-12-29"` 형식)를 적는다. `null`은 **미확인**이라는 뜻이다. 사람 이름은 적지 않는다.
4. 앱 폴더에서 `pnpm test`를 실행한다. 숫자를 바꿨다면 `tests/rules-data.cjs`의 기대값도 원문에 맞게 고친다.

새 좌석이나 노선 조건을 더하는 일은 코드 수정이 필요하다. 어느 노선이 어느 기준에 속하는지는 `lib/`의 코드가 정한다. 체크인 시각 기준은 아직 `app/check-in-panel.tsx`에 있다.

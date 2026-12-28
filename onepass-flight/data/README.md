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
| `unconfirmed.json` | 공식 페이지를 열지 못해 숫자를 넣지 않은 항공사(에어부산, 에어서울) |
| `common.json` | 함께 쓰는 크기 기준 |

## 확인한 날 두 가지

- `aiCheckedAt`: AI가 공식 페이지를 읽고 무료 수하물 숫자를 맞춰 본 날이다. 초과 요금은 포함하지 않는다. 사람이 확인했다는 뜻이 아니다.
- `verifiedAt`: 사람이 원문과 대조를 마친 날이다.

진에어·에어부산·에어서울 공식 사이트는 자동 접속을 막아 2026-12-28에 읽지 못했다. 막힌 페이지를 우회하지 말고 사람이 직접 열어 확인한다.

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

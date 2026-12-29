# 항공사별 실제 조회 및 규정 점검

공개 버전 24, main 7414f09 기준. 2026년 12월 29일 출발편을 공개 항공편 API에서 조회한 뒤 같은 노선과 운임으로 수하물 API를 확인했다. 시간은 출발지 현지 예정 시각이다. 체크인 안내는 lib/check-in-rules.ts와 공식 페이지를 대조했다. 아래 결과는 조회한 운임에 한정하며 승객별 예외와 실제 발권 내역은 확인하지 않았다.

| 항공편·운임 | 온라인 체크인 | 기내·무료 위탁 확인 결과 |
|---|---|---|
| 이스타 ZE201 김포→제주 06:45 일반 | 24시간 전~35분 전 일치 | 1개 10kg, 위탁 15kg·203cm. 공식 안내에 세 변 합 115cm와 핸드백 등 추가 품목이 있다. 일반 운임 행은 재확인 필요. [체크인](https://main.eastarjet.com/service-guide/online-check-in) [휴대](https://main.eastarjet.com/service-guide/baggage/carry-on) [위탁](https://main.eastarjet.com/service-guide/baggage/checked) |
| 에어로케이 RF609 청주→제주 14:10 Standard | 24시간 전~35분 전 일치 | 1개 10kg, 55×40×20cm, 위탁 20kg·203cm 일치. 추가 물품 합산과 세 변 합 115cm를 명시할 필요가 있다. [체크인](https://www.aerok.com/ko-KR/boarding/check-in-guide) [휴대](https://www.aerok.com/ko-KR/travel-preparation/carry-on-baggage) [위탁](https://www.aerok.com/ko-KR/travel-preparation/checked-baggage) |
| 에어프레미아 YP101 인천→로스앤젤레스 13:20 Standard | 예매 후~90분 전, 탑승권 24시간 전 발급 일치 | 가방 1개와 개인 휴대품 1개 합계 10kg, 위탁 2개 각 23kg·158cm 일치. 합산 대상 명시 필요. [체크인](https://www.airpremia.com/a/ko/inflight/class-service/ey) [수하물](https://www.airpremia.com/a/ko/support/baggage/free-baggage) |
| 에어프랑스 AF1124 파리→리스본 20:45 Light | 30시간 전부터, 앱 시간 미지원 | 12kg 합계, 55×35×25cm 및 개인 가방 40×30×15cm 일치. API는 위탁 미포함. Light 전용 위탁 표는 미확인(같은 날 재대조에서 위탁 미포함 확인, 아래 표). [체크인](https://wwws.airfrance.fr/en/check-in) [수하물](https://wwws.airfrance.fr/en/information/bagages/bagage-cabine-soute) |
| 이지젯 U28784 프라하→게트윅 16:45 Standard | 30일 전~2시간 전, 앱 시간 미지원 | 작은 가방 1개 45×36×20cm·15kg 일치. API는 위탁 미포함. 직접 들어 올릴 수 있어야 한다. [체크인](https://www.easyjet.com/en/help/booking-and-check-in/check-in) [수하물](https://www.easyjet.com/en/help/baggage/cabin-bags) |
| 라이언에어 FR1275 스탠스테드→포르투 16:35 Basic | 좌석 사전 지정 시 60일 전부터, 무작위 배정 시 72시간 전~2시간 전. 앱 시간 미지원 | 개인 가방 1개 40×30×20cm 일치. 별도 무게는 미확인. API는 위탁 미포함. [체크인](https://help.ryanair.com/hc/en-gb/articles/12888949622417-When-can-I-check-in) [수하물](https://help.ryanair.com/hc/en-gb/articles/12888036565521-Ryanair-s-Bag-Policy) |
| TAP TP1036 리스본→바르셀로나 14:20 Classic | 36시간 전부터, 마감 미확인. 앱 시간 미지원 | 기내 10kg·55×40×25cm, 개인 2kg·40×30×15cm, 위탁 1개 23kg 일치. API의 위탁 158cm는 추가 확인 필요(같은 날 재대조에서 공식 안내와 같음 확인). [체크인](https://www.flytap.com/en-gb/help/frequently-asked-questions?topicName=Gerir+reserva) [휴대](https://www.flytap.com/en-co/information/baggage/hand-baggage) [운임](https://www.flytap.com/en-us/bookings/tap-fares) |
| LOT LO97 바르샤바→인천 11:50 Standard | 36시간 전~2시간 전, 앱 시간 미지원 | 기내 8kg·55×40×23cm, 개인 2kg·40×35×12cm, 위탁 1개 23kg·158cm 기준 확인. [체크인](https://www.lot.com/in/en/journey/information-checkin/web-check-in) [수하물](https://www.lot.com/in/en/journey/baggage/long-haul-baggage) |

제공처에서 U28990을 찾지 못했고 LO438은 여러 구간이 반환됐다. FR8345는 마드리드→크라쿠프로 조회돼 지원 노선에 맞는 편으로 바꿨다. 유럽 예시의 편명과 노선은 별도 검토가 필요하다.

## 아시아 항공사 4곳 실제 조회

2026-12-29에 앱의 조회 경로로 2026-12-30 출발편을 조회했다(5회 호출). 시각은 출발·도착지 현지 예정 시각이며 항공사 공식 조회와는 대조하지 않았다.

| 항공편 | 노선 | 출발 → 도착 | 결과 |
|---|---|---|---|
| 싱가포르항공 SQ607 | 인천 → 싱가포르 | 08:50 → 14:25 | 성공 |
| 베트남항공 VN409 | 인천 → 호찌민 | 10:35 → 13:55 | 성공 |
| 비엣젯항공 VJ863 | 인천 → 호찌민 | 10:50 → 14:20 | 성공 |
| 피치항공 MM712 | 인천 → 오사카 간사이 | 07:30 → 09:15 | 성공 |
| 피치항공 MM2 | - | - | 해당 날짜에 없는 편명이라 MM712로 다시 조회 |

아시아나항공은 2026-12-17 대한항공과 통합돼 그 뒤 출발하는 OZ 편명이 없으므로 조회하지 않았다. 앱은 KE 편명으로 조회하도록 안내한다.

## 공식 페이지 재대조 (2026-12-29)

AI가 `data/airlines/`의 공식 주소를 다시 열어 무료 수하물 숫자(기내 개수·무게·크기, 개인 소지품, 무료 위탁)를 읽고 저장된 값과 비교했다. 다른 숫자는 없었다. 초과 요금은 비교하지 않았고, 사람이 확인한 것이 아니므로 `verifiedAt`은 비워 둔다.

| 항공사 | 결과 |
|---|---|
| 대한항공 | 같음. 국내선·국제선·미주 운임별 위탁, 상위 좌석과 기내 예외 노선 포함 |
| 제주항공 | 같음. 국내선·국제선·괌·사이판 위탁 포함 |
| 트리니티항공 | 같음. 노선별 위탁과 2026-10-25 변경 전후 포함 |
| 이스타항공, 에어로케이, 에어프레미아 | 같음 |
| 이지젯 | 같음. 운임 출처로 적은 주소가 첫 화면으로 넘어가 위탁 수하물 안내로 바꿈 |
| 라이언에어, TAP, LOT | 같음 |
| 비엣젯, 베트남항공 | 같음. 베트남항공 기내 기준은 `See details`를 눌러야 보임 |
| 싱가포르항공, 피치항공 | 같음. 기내 크기는 두 곳 모두 세 변 합 115cm만 정함 |
| 에어프랑스 | 기내 기준과 위탁 23kg·158cm는 같음. Light는 위탁 미포함으로 확인(위탁 안내의 유아 항목에 "Light 운임은 위탁 수하물을 포함하지 않는다"는 설명). Standard·Flex의 위탁 개수는 운임에 따라 0~2개로만 나와 미확인 |
| 진에어 | 안내 페이지가 자동 접속을 막아 우회하지 않고 공개된 약관 PDF를 읽음. 국내선 약관(2022-06-28)의 기내 115cm·40×20×55cm, 위탁 일반석 15kg·지니비즈 30kg은 같음. 약관의 기내 무게는 10kg이고 제주 노선 12kg, 개인 소지품 크기, 위탁 203cm는 이번에 확인하지 못함. 국제선 약관(2025-01-31)에는 무료 위탁 숫자가 없음 |
| 아시아나항공 | 대한항공 통합 전 참고값이라 대조하지 않음 |

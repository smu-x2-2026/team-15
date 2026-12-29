# 화면 목록

> 12/28 `onepass-flight/` 앱 기준. 와이어프레임은 [`wireframes/`](wireframes/)에 있다. 완성한 화면의 구조를 2026-12-29에 정리한 것이다. 모든 화면은 주소 `/` 하나에서 바뀐다.

| # | 화면 | 하는 일 | 코드 (`onepass-flight/app/`) |
|---|---|---|---|
| S1 | 새 여행 등록 | 편명, 출발일, 좌석 입력. PDF, 직접 입력, 예시로도 시작 | `flight-search.tsx` |
| S2 | 저장한 여행 관리 | 보기, 수정, 삭제 | `trip-controls.tsx` |
| S3 | 다음 항공편 카드 | 남은 시간, 체크인 상태, 지연·결항 | `next-flight.tsx`, `flight-updates.tsx` |
| S4 | 내 일정 | 전체 일정, 구간 상세와 지도, 체크인 안내, 예매처 | `page.tsx`, `check-in-panel.tsx`, `booking-links.tsx` |
| S5 | 수하물 비교 | 입력한 좌석으로 공통 기준과 구간별 규정 표시 | `journey-summary.tsx` |
| S6 | 내 가방으로 확인 | 크기와 무게를 넣어 판정 | `bag-check.tsx` |
| S7 | 초과 요금 안내 | 요금과 구매 방법 | `excess-baggage.tsx` |

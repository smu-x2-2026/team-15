# 기술 선택 기록

| 영역 | 현재 방식 | 근거 및 제약 |
|---|---|---|
| 화면 | Next.js App Router, TypeScript, Tailwind CSS | `onepass-flight/`의 package.json과 app/page.tsx에서 확인했다. 패키지 관리는 pnpm을 쓴다. |
| 항공편 | 서버리스 /api/flight에서 AeroDataBox 호출 | app/api/flight/route.ts와 배포용 docs/hosting/worker/flight.ts가 서버에서 직접 호출한다. n8n 실행 의존성은 찾지 못했다. |
| 수하물 | 앱에 포함된 노선·운임 규정 | 숫자와 출처는 `onepass-flight/data/`의 항공사별 JSON에 있다. 노선에 맞는 기준은 lib/의 코드와 app/journey-summary.tsx가 고른다. |
| 여행 저장 | 브라우저 저장소와 공유 시점의 링크 | app/trip-data.ts에서 처리한다. DB나 계정 동기화를 사용하지 않는다. |
| 공식 조회 | app/official-status.tsx의 고정 주소 | 공식 페이지로 이동한다. 각 사이트의 자동 조회 지원 여부는 따로 확인해야 한다. |
| 배포 | Vercel(아직 배포 전). 이전 시안은 Sites | 팀 저장소와 공개 시안은 자동으로 동기화되지 않는다. |

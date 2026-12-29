# OnePass Check 항공편 조회

전체 앱 검토본입니다. [Claude 검토 안내](CLAUDE.md)에 기능별 코드 위치와 재현 순서가 있습니다. Node.js 24와 pnpm 11을 사용했습니다. 첫 실행은 pnpm install --frozen-lockfile 이후 pnpm dev로 진행하세요. 예시 여행은 키 없이 체험할 수 있습니다. pnpm이 없으면 명령의 `pnpm`을 `npx --yes pnpm@11`로 바꿔 실행하세요. pnpm test로 테스트 12종을 실행합니다.

기존 시안의 하늘 이미지, 주황색 도착지 지도, 수하물 카드와 하단 체크인 안내를 가져온 Next.js App Router 프로젝트입니다. 항공편명과 출발일로 한 편씩 조회한 뒤 구간을 추가하여 운임별 수하물을 비교합니다.

## 로컬 실행

1. Node.js 20.9 이상과 pnpm을 준비합니다.
2. 이 폴더에서 `pnpm install --frozen-lockfile`을 실행합니다.
3. `.env.example`을 같은 폴더의 `.env.local`로 복사합니다. [RapidAPI AeroDataBox](https://rapidapi.com/aedbx-aedbx/api/aerodatabox)에서 사용 가능한 요금제를 설정하고, `AERODATABOX_API_KEY`에 발급된 키를 넣습니다.
4. `pnpm dev`를 실행하고 [localhost:3000](http://localhost:3000)을 엽니다.
5. 항공편명, 출발 공항의 현지 날짜, 좌석을 입력합니다. 좌석 이름은 항공사에 맞게 바뀝니다. 수하물 비교는 입력한 좌석으로 자동 표시됩니다. 제공되는 조회 기간과 호출 한도는 이용 요금제를 따릅니다.

키는 서버에서만 읽습니다. `.env.local`은 Git에서 제외합니다. 서버리스 호스팅에는 같은 환경변수를 서버용으로 등록하세요.

## 서버리스 배포

Vercel 같은 Next.js 서버리스 호스팅에 연결하고 프로젝트 루트로 이 폴더를 지정합니다. API Route Handler가 포함되어 있어 정적 HTML 전용 호스팅에서는 조회가 실행되지 않습니다. 공개 배포 전에 호스팅에서 요청 한도와 AeroDataBox 구독의 사용량 한도를 설정하세요.

## 조회 범위

`GET /api/baggage`는 `data/`의 수하물 규정을 돌려줍니다. 사용법은 [data/README.md](data/README.md)에 있습니다.

`GET /api/flight?number=KE901&date=YYYY-MM-DD`는 AeroDataBox 항공편 상태 API를 한 번 호출합니다. 출발 공항의 현지 날짜가 기준이며, 실제 응답에서 한 구간을 특정할 수 있을 때만 결과를 표시합니다. 대한항공 항공편은 처음 입력한 좌석으로 공식 기준에 따른 기내·무료 위탁 수하물 허용량을 표시합니다. 항공편 API는 예약 운임이나 개별 예약의 체크인 마감 정보를 제공하지 않습니다. 체크인 안내는 조회된 예정 출발 시각과 항공사의 공개 규칙으로 계산합니다. 실제 무료 위탁 허용량은 전자항공권 확인증을 확인하세요. 공동운항으로 확인된 항공편은 대한항공 기준을 자동 적용하지 않습니다.

- [대한항공 휴대 수하물 기준](https://www.koreanair.com/contents/plan-your-travel/baggage/carry-on-baggage?hl=de)
- [대한항공 무료 위탁 수하물 기준](https://www.koreanair.com/contents/plan-your-travel/baggage/checked-baggage/free-baggage)

- [AeroDataBox 출발일 검색 안내](https://aerodatabox.com/flight-history/)
- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)


## 두 구간 예시

첫 구간에 KE901(인천 → 파리), 두 번째 구간에 AF1124(파리 → 리스본)를 입력하세요. 각 운항편이 해당 공항에서 출발하는 날짜를 입력합니다. 구간별로 예약 확인서의 좌석을 함께 입력하면 허용량을 비교할 수 있습니다. 에어프랑스 운임 안내 범위는 파리 샤를드골–리스본 직항 일반석입니다.

## 김포–제주 같은 노선 비교

대한항공 KE1013과 제주항공 7C101을 좌석과 함께 각각 입력하세요. 두 항공편의 기내·무료 위탁 허용량을 한 화면에서 비교할 수 있습니다. 제주항공 국내선은 베이직, 스탠다드, BIZ LITE를 지원합니다.

- [제주항공 기내 수하물](https://www.jejuair.net/ko/linkService/boardingProcessGuide/cabinBaggage.do)
- [제주항공 위탁 수하물](https://www.jejuair.net/ko/linkService/boardingProcessGuide/trustBaggage.do)

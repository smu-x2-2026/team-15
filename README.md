# 15조 · 조조

> 상명대 청년취업사관학교 X2 「프롬프트엔지니어링」 조별 프로젝트 저장소
> 서비스 이름: **OnePass Check**

## 한 줄 소개
OnePass Check는 여러 곳에서 예매한 항공편을 한곳에 모아 일정과 체크인 시간을 확인하고, 구간별 수하물 규정을 비교하는 웹사이트입니다.

## 시연 영상

### 20초로 보는 실제 사용 화면

[![시연 영상 열기: 공개 사이트에서 항공편을 등록하고 수하물까지 확인하는 화면](docs/6-present/demo/onepass-check-live-demo-20s.jpg)](docs/6-present/demo/onepass-check-live-demo-20s.mp4)

**[시연 영상 보기 (20초, 소리 있음, 한국어 자막)](docs/6-present/demo/onepass-check-live-demo-20s.mp4)** · 영상이 열리지 않으면 `Download raw file`을 누릅니다.

항공편 등록 → 내 일정 → 온라인 체크인 → 수하물 비교 → 내 가방 확인 → 저장·공유를 한 번에 이어서 보여 줍니다.

공개 사이트를 브라우저에서 직접 조작해 녹화했습니다. 항공편 조회 결과는 실시간이 아니라 준비한 예시 응답이고, 재생 속도는 실제보다 약 3% 빠릅니다.

### 사용 가이드 (45초)

[![사용법 영상 열기: 출발 전, 마지막 날 밤, 공항에서 OnePass Check를 쓰는 방법](docs/6-present/demo/onepass-check-howto-45s.jpg)](docs/6-present/demo/onepass-check-howto-45s.mp4)

**[사용법 영상 보기 (45초, 소리 있음, 한국어 자막)](docs/6-present/demo/onepass-check-howto-45s.mp4)** · 영상이 열리지 않으면 `Download raw file`을 누릅니다.

| 언제 | 따라 하는 방법 |
|---|---|
| 1. 출발 전 | 편명·출발일·좌석을 넣고 `수하물 비교`를 본 뒤, `링크 복사`로 휴대폰에 옮겨 `여정 저장`을 누른다 |
| 2. 마지막 날 밤 | 휴대폰에서 다음 항공편과 온라인 체크인 마감 시각을 확인한다 |
| 3. 공항 | `내 가방으로 확인하기`에 무게를 넣어 17kg은 2kg 초과, 15kg은 가능인지 확인한다 |

실제 앱 화면을 촬영해 편집한 예시 여행입니다. 여행 날짜에 맞춰 시계를 바꿨고, 항공편 조회는 실시간이 아니라 준비한 예시 응답입니다. 인물 사진은 AI로 만든 가상 인물이고 가방 무게도 예시입니다.

### 20초 홍보 영상

[<img src="docs/6-present/demo/onepass-check-promo-20s.jpg" width="240" alt="홍보 영상 열기: 화면을 가득 채운 예약 창을 빗자루로 쓸어 휴대폰에 담는 장면">](docs/6-present/demo/onepass-check-promo-20s.mp4)

**[홍보 영상 보기 (20초, 세로, 소리 있음, 한국어 자막)](docs/6-present/demo/onepass-check-promo-20s.mp4)** · 영상이 열리지 않으면 `Download raw file`을 누릅니다.

여기저기 흩어진 예약을 한 번에 쓸어 담는 모습은 비유입니다. 예약을 자동으로 모으지는 않고, 전자항공권 PDF를 불러오거나 편명을 직접 넣습니다. 영상 속 예약 창과 여행은 예시이고, 목소리는 컴퓨터 음성입니다.

### 기능별로 자세히 보기

누르지 않아도 화면이 움직입니다. 위 영상과 같은 예시 여행이고, 주황색 표시가 누르거나 볼 곳입니다.

#### 1. 항공편 등록
편명, 출발일, 좌석을 차례로 넣습니다. 항공편이 더 있으면 `항공편 추가`를 누르고, 다 넣으면 `내 여행 일정 보기`를 누릅니다.

![1. 항공편 등록 화면: 누르는 순서와 결과](docs/6-present/demo/features/1-add-flights.webp)

#### 2. 일정 한눈에 보기
따로 산 항공편이 날짜 순서로 모입니다. `수하물 비교`를 누르면 짐 기준으로 넘어갑니다.

![2. 일정 한눈에 보기 화면: 누르는 순서와 결과](docs/6-present/demo/features/2-itinerary.webp)

#### 3. 온라인 체크인 확인
저장한 여행의 다음 항공편과 체크인 시작·마감 시각이 보입니다. `제주항공 체크인`을 누르면 항공사 사이트로 이동합니다.

![3. 온라인 체크인 확인 화면: 누르는 순서와 결과](docs/6-present/demo/features/3-check-in.webp)

#### 4. 수하물 비교
항공편마다 무료로 부칠 수 있는 무게가 나란히 보입니다. 이 예시는 갈 때 23kg, 올 때 15kg입니다.

![4. 수하물 비교 화면: 누르는 순서와 결과](docs/6-present/demo/features/4-baggage.webp)

#### 5. 내 가방으로 확인하기
가방의 크기와 무게를 넣으면 항공편마다 가능한지 알려 줍니다. 17kg은 2kg 초과, 15kg은 가능입니다.

![5. 내 가방으로 확인하기 화면: 누르는 순서와 결과](docs/6-present/demo/features/5-my-bag.webp)

#### 6. 휴대폰으로 옮기고 저장
`링크 복사`로 받은 주소를 휴대폰에서 열고 `여정 저장`을 누릅니다. 가입은 필요 없습니다.

![6. 휴대폰으로 옮기고 저장 화면: 누르는 순서와 결과](docs/6-present/demo/features/6-save-to-phone.webp)

## 조원과 역할

두 공동 팀장이 항공편 조회 API 연동, 수하물 규정 데이터 정리와 비교 로직 구현, 공개 사이트 배포를 함께 맡았습니다.

| GitHub 아이디 | 주도한 분야 | 주요 기여 |
|---|---|---|
| [Cho000000](https://github.com/Cho000000) | 서비스 기획·웹 디자인(UI/UX) | 한 달간 유럽을 여행하며 겪은 불편에서 출발해 서비스 기획을 주도했습니다. 초기 웹 앱부터 현재 웹사이트까지 화면 제작을 주도했습니다. AeroDataBox에서 API 키를 발급받아 초기 웹 앱에 실제 항공편 조회를 연동하고, 그 앱을 팀원에게 넘겨 함께 개발했습니다. 편명 기반 조회와 여행 전·여행 중 사용 흐름을 설계하고, 가방 크기 그림과 다음 항공편 강조 화면을 구현했습니다. 유럽 6구간의 수하물 비교 로직과 체크인 안내를 보완하고, 항공사 8곳의 규정을 점검했습니다. 공개 사이트 빌드 오류를 해결하고 사용법 영상과 실제 조회 시연을 제작했습니다. |
| [User-0ho](https://github.com/User-0ho) | 데이터·로직 개발 | 기획 지원과 초기 HTML 시안 제작, 항공편 조회 로직 구현, 항공사별 수하물 규정의 JSON 분리와 규정 API 개발, 국내선 체크인 기준 정리, 아시아 항공사 4곳 추가, 발표자료와 시연 영상 제작 |

> 실명·연락처는 적지 않습니다(GitHub 아이디만).

## 링크

| 자료 | 바로가기 |
|---|---|
| 공개 사이트 | [OnePass Check 실행](https://onepass-check-baggage-demo.giftedcoyote128.chatgpt.site/) · 편명과 출발일로 실제 운항 정보를 조회할 수 있습니다. |
| 시연 영상 | [20초 실제 사용 화면](docs/6-present/demo/onepass-check-live-demo-20s.mp4) · [45초 사용 가이드](docs/6-present/demo/onepass-check-howto-45s.mp4) · [기능별 시연 약 2분](docs/6-present/demo/onepass-check-demo.mp4) |
| 발표자료 | [최종 발표 PDF](docs/6-present/15조_조조_최종점검.pdf) · [중간 발표와 이전 시안](docs/6-present/README.md) |
| 설치 없이 여는 HTML | [최종본 HTML](docs/6-present/15조_조조_OnePassCheck_최종본.html)에서 `Download raw file`을 눌러 내려받고 파일을 더블클릭합니다. 예시 여행과 직접 입력을 지원하며 실시간 조회는 공개 사이트에서 가능합니다. |
| 수업 보드 | [기획서](https://daboyeo.oqoq.ai/v/pFYn62rc) · [발표자료](https://daboyeo.oqoq.ai/v/sEwDJ9Wh?f=f-mxzquykr46csdq) · [결과물](https://daboyeo.oqoq.ai/v/VK25rLzC) |
| 첫 시안 | [Day 1 예약번호 입력 화면](https://daboyeo.oqoq.ai/v/cqRzvNRw) |

## 항공권 없이 체험하기

1. [공개 사이트](https://onepass-check-baggage-demo.giftedcoyote128.chatgpt.site/)에서 `예시 여행 체험하기` → `포르투갈 여행`을 선택합니다.
2. `내 일정`에서 인천 → 파리 항공편의 `상세 보기`를 눌러 체크인 시작·마감 시각과 지도를 확인합니다.
3. `수하물 비교` → `내 가방으로 확인하기`에서 `둘 다 비교`를 선택합니다. 가방 1개의 무게는 9kg, 높이·너비·깊이는 각각 55·38·20cm로 입력합니다.
4. **기내 반입**은 인천 → 파리에서 `가능`, 파리 → 리스본에서 `기준 초과`로 표시됩니다. 두 번째 구간의 너비 제한은 35cm라 3cm 초과합니다. **무료 위탁**은 첫 구간에서 `가능`, 두 번째 구간의 에어프랑스 Light 운임에서는 `미포함`입니다.

여행 중 화면은 `유럽 한 달 여행` → `여행 중 체험하기`에서 확인할 수 있습니다. 여행 진행도와 오늘 먼저 탈 항공편이 표시됩니다.

## 내 PC에서 실행하기

예시 여행과 직접 입력은 API 키 없이 사용할 수 있습니다.

1. [Node.js](https://nodejs.org) 24를 설치합니다. (이 버전으로 시험했습니다)
2. 이 저장소에서 `Code` → `Download ZIP`을 눌러 받고 압축을 풉니다.
3. 압축을 푼 폴더의 `onepass-flight` 폴더에서 터미널을 열고 한 줄씩 실행합니다.

```
npx --yes pnpm@11 install --frozen-lockfile
npx --yes pnpm@11 dev
```

4. 설치 없이 체험하려면 [OnePass Check 공개 사이트](https://onepass-check-baggage-demo.giftedcoyote128.chatgpt.site/)를 엽니다. 내 컴퓨터에서 실행했다면 브라우저 주소창에 `localhost:3000`을 입력하고, 종료할 때는 터미널에서 `Ctrl + C`를 누릅니다.

**실시간 조회를 사용하려면** `onepass-flight/.env.example`을 같은 폴더의 `.env.local`로 복사합니다. [AeroDataBox 발급 및 설정 안내](onepass-flight/README.md#로컬-실행)에 따라 `AERODATABOX_API_KEY`에 본인의 키를 입력하고 개발 서버를 다시 시작합니다.

## 무엇을 할 수 있나

| 기능 | 설명 |
|---|---|
| 항공편 등록 | 편명·출발일·좌석을 입력합니다. 조회에 실패한 항공편만 다시 검색하거나 직접 입력할 수 있습니다. |
| 전자항공권 PDF | 텍스트 PDF 여러 개를 기기에서 읽습니다. 조회에는 편명·출발일·노선·좌석만 전송합니다. |
| 일정 정리 | 출발 전에는 남은 시간, 여행 중에는 진행도와 다음 항공편을 보여 줍니다. 예매처와 예약 확인 링크도 등록할 수 있습니다. |
| 운항 정보 | 항공편을 선택해 운항 정보를 새로고침하고 마지막 조회 시각과 항공사 공식 출도착 조회 링크를 확인합니다. |
| 체크인 안내 | 예정 출발 시각과 항공사 기준으로 온라인 체크인 시작·마감과 공항 수속 마감을 안내합니다. 시각은 출발 공항 현지 기준입니다. |
| 수하물 비교 | 전체 구간 공통 기준, 구간별 기내·무료 위탁 기준, 공식 출처 |
| 내 가방 확인 | 가방별 크기와 무게를 입력하면 기내 반입과 무료 위탁 결과를 구간별로 확인할 수 있습니다. |
| 저장과 공유 | `링크 복사`로 일정을 휴대폰에 보내고, 휴대폰에서 링크를 열어 `여정 저장`을 누릅니다. |

공유 링크에는 복사 당시의 일정과 운임이 담깁니다. 여행 이름, 예매처와 개인 링크는 브라우저에만 저장됩니다. 일정을 바꿨다면 새 링크를 복사해 주세요.

**수하물 비교 지원 항공사 17곳(일부 노선과 좌석):** 대한항공, 제주항공, 진에어, 트리니티항공(구 티웨이), 이스타항공, 에어로케이, 에어프레미아, 아시아나항공(참고값), 에어프랑스, 이지젯, 라이언에어, TAP, LOT, 비엣젯항공, 베트남항공, 싱가포르항공, 피치항공. 노선은 [`onepass-flight/data/README.md`](onepass-flight/data/README.md)에 있습니다.

## 어떻게 만들었나

- **화면과 서버:** Next.js, TypeScript, Tailwind CSS를 사용합니다. 공개 사이트는 [ChatGPT Sites 배포 안내](onepass-flight/docs/hosting/README.md)에 따라 별도로 배포하며 GitHub 변경사항은 재배포할 때 반영됩니다.
- **항공편:** `/api/flight`에서 AeroDataBox로 운항 정보를 조회합니다. 키는 서버에서만 사용합니다.
- **수하물 규정:** `/api/baggage`는 [항공사별 JSON과 공통 기준](onepass-flight/data/README.md)을 읽어 노선과 운임에 맞는 허용량을 반환합니다.
- **여행 저장:** 브라우저 안에 저장. DB와 회원가입 없음
- **검사:** `onepass-flight/`에서 자동 테스트 13종은 `npx --yes pnpm@11 test`, 타입 검사는 `npx --yes pnpm@11 run typecheck`, 빌드는 `npx --yes pnpm@11 run build`로 실행합니다.

PR별로 바꾼 이유와 확인 결과는 [개발 기록](docs/5-spec/history.md), 실패와 수정 과정은 [실행 기록](logs/run-log.md)에 있습니다.

## 만들어 온 과정

한 달간 유럽을 여행하면서 여러 예매처에서 구매한 항공권을 확인하려고 항공사 사이트를 반복해서 찾아야 했습니다. 짐을 쌀 때는 구간마다 수하물 규정이 달랐고, 출발 전에는 체크인 마감도 다시 확인해야 했습니다. 이 경험에서 출발해 여행 전에는 전체 일정과 공통 수하물 기준을, 여행 중에는 다음 항공편과 체크인 마감을 먼저 보여 주도록 기획했습니다.

### 단계별 흐름

| 언제 | 만든 것 | 바뀐 점과 이유 | 자료 |
|---|---|---|---|
| 12/22 | 첫 시안과 기획안 | 경유 여행에서 겪은 불편에서 출발했습니다. 카메라로 물품을 찍어 항공사별 규정을 비교하는 화면이었습니다. | [첫 화면](https://daboyeo.oqoq.ai/v/cqRzvNRw) · [기획안 PDF](docs/1-plan/OnePass_Check_기획안.pdf) · PR [1](https://github.com/smu-x2-2026/team-15/pull/1), [3](https://github.com/smu-x2-2026/team-15/pull/3)~[6](https://github.com/smu-x2-2026/team-15/pull/6) |
| 12/23 | 규정 자동 수집 실험 | n8n으로 제주항공 무료 위탁 표를 모아 봤습니다. 발표 피드백에 따라 운영에는 쓰지 않았습니다. | [실행 기록](logs/run-log.md) |
| 12/28 오전 | 웹 개발판 v4~v6 | 카메라를 빼고 예약번호와 전자항공권 PDF로 일정을 만드는 방식으로 바꿨습니다. | [v6 화면 파일](prototype/OnePass_Check_v6.html) |
| 12/28 오후 | 실행 앱 | 예약번호 조회는 항공사마다 제한이 커서 **항공편명·날짜·좌석**을 넣는 방식으로 바꿨습니다. 실제 항공편 조회, 가방 크기 그림, 지금 탈 항공편 강조, 유럽 6구간 비교를 넣었습니다. | PR [7](https://github.com/smu-x2-2026/team-15/pull/7)~[17](https://github.com/smu-x2-2026/team-15/pull/17) · [팀원에게 넘긴 초기 코드](https://github.com/smu-x2-2026/team-15/tree/archive/cho-chatgpt-handoff) |
| 12/29 오전~낮 | 항공사 17곳 | 항공사별 기내 합산 무게와 체크인 안내를 점검하고 아시아 4곳을 더했습니다. 공항 이동과 무료 위탁 문구를 알기 쉽게 고쳤습니다. | PR [18](https://github.com/smu-x2-2026/team-15/pull/18)~[30](https://github.com/smu-x2-2026/team-15/pull/30) · [항공사 점검](docs/5-spec/airline-review.md) |
| 12/29 오후 | 새 디자인과 발표자료 | 여행 진행도와 첫 화면 3D 비행기를 넣고 화면을 정리했습니다. 이전 디자인 자료는 중간 발표용으로 보관했습니다. | PR [31](https://github.com/smu-x2-2026/team-15/pull/31)~[33](https://github.com/smu-x2-2026/team-15/pull/33) · [중간 발표 자료](docs/6-present/README.md) |
| 12/29 오후 | 영상과 안내 | 처음 보는 사람도 알 수 있게 사용 가이드, 기능별 화면, 홍보 영상, 시연 영상을 만들었습니다. | PR [34](https://github.com/smu-x2-2026/team-15/pull/34)~[39](https://github.com/smu-x2-2026/team-15/pull/39) |

### 써 보고 버린 방법

| 버린 것 | 이유 |
|---|---|
| 카메라로 물품 인식 | 구간별 규정 비교를 먼저 완성하려고 뺐습니다. |
| 예약번호 조회 | 항공사마다 규정과 공개 범위가 제한적이라 실제 예약은 조회하지 못했습니다. |
| n8n과 Google Sheets | 발표 피드백에 따라 빼고, 규정은 앱 안의 파일로 옮겼습니다. |
| 인천공항 운항 API | 만들어 둔 코드가 인천 출발편만 찾아서, 여러 공항을 찾는 AeroDataBox로 바꿨습니다. |

더 자세한 내용은 [기술 선택 기록](docs/5-spec/tech-choice.md)에 있습니다.

### 실패하고 고친 사례

12/28에 새 기능을 `main`에 합쳤는데 공개 사이트에는 나오지 않았습니다. 앱의 일반 빌드만 확인하고 공개용 빌드는 확인하지 않은 것이 원인이었습니다. 공개용 빌드를 고치고(PR [16](https://github.com/smu-x2-2026/team-15/pull/16)) 같은 문제를 찾는 테스트를 추가했습니다. 화면은 정적 파일로 제공하고 항공편과 수하물 요청은 Worker에서 처리하도록 분리했습니다. 공개용 수하물 응답 46건이 앱과 일치하는지 확인했고, 유럽 6구간의 공통 기준은 PC와 가로 375px 화면에서 확인했습니다. 전체 과정은 [실행 기록](logs/run-log.md)에 있습니다.

### PR 전체 목록

<details>
<summary>PR 1~39번 펼쳐 보기</summary>

날짜는 `main`에 합친 날(한국 시간)이고, 제목은 GitHub에 올린 그대로입니다. 바꾼 이유와 확인 결과는 [개발 기록](docs/5-spec/history.md)에 있습니다.

| PR | 날짜 | 제목 | 올린 사람 |
|---|---|---|---|
| [1](https://github.com/smu-x2-2026/team-15/pull/1) | 12/22 | 원패스 체크 HTML 시안 추가 | User-0ho |
| [2](https://github.com/smu-x2-2026/team-15/pull/2) | 12/22 | 공유 이미지 고양이.webp 추가 (합치지 않고 닫음) | Cho000000 |
| [3](https://github.com/smu-x2-2026/team-15/pull/3) | 12/22 | Move OnePass proposal to docs/1-plan | User-0ho |
| [4](https://github.com/smu-x2-2026/team-15/pull/4) | 12/22 | 원패스 체크 기획안을 Custom Trip 버전으로 교체 | User-0ho |
| [5](https://github.com/smu-x2-2026/team-15/pull/5) | 12/22 | 원패스 체크 기획안 PDF 추가 | Cho000000 |
| [6](https://github.com/smu-x2-2026/team-15/pull/6) | 12/22 | docs: 원패스 체크 배포 링크 추가 | Cho000000 |
| [7](https://github.com/smu-x2-2026/team-15/pull/7) | 12/28 | 제주항공 베이직 무료 위탁 문구 중복 수정 | Cho000000 |
| [8](https://github.com/smu-x2-2026/team-15/pull/8) | 12/28 | feat: 실행 앱 추가, 편명·날짜·좌석 먼저 입력 | User-0ho |
| [9](https://github.com/smu-x2-2026/team-15/pull/9) | 12/28 | refactor: 수하물 규정 숫자를 data/ JSON으로 분리 | User-0ho |
| [10](https://github.com/smu-x2-2026/team-15/pull/10) | 12/28 | 최신 OnePass Check 시연 링크와 검증 기록 반영 | Cho000000 |
| [11](https://github.com/smu-x2-2026/team-15/pull/11) | 12/28 | feat: 실제 항공편 조회와 수하물 규정 API 연결 | User-0ho |
| [12](https://github.com/smu-x2-2026/team-15/pull/12) | 12/28 | feat: OpenAI로 제주항공 수하물 규정 이중 점검 | User-0ho |
| [13](https://github.com/smu-x2-2026/team-15/pull/13) | 12/28 | feat: 내 가방으로 확인하기에 가방 크기 그림 추가 | Cho000000 |
| [14](https://github.com/smu-x2-2026/team-15/pull/14) | 12/28 | feat: 여행 중 지금 탈 항공편 강조와 일정 줄 간격 정리 | Cho000000 |
| [15](https://github.com/smu-x2-2026/team-15/pull/15) | 12/28 | feat: 국내 항공사 체크인 시간·공식 링크와 규정 점검 대상 추가 | User-0ho |
| [16](https://github.com/smu-x2-2026/team-15/pull/16) | 12/28 | fix: 공개 시연 사이트 빌드가 멈추는 문제 수정 | Cho000000 |
| [17](https://github.com/smu-x2-2026/team-15/pull/17) | 12/28 | 유럽 한 달 여행 6구간 수하물 비교 및 런던 공항 경로 수정 | Cho000000 |
| [18](https://github.com/smu-x2-2026/team-15/pull/18) | 12/29 | 공통 기내 수하물에 개인 소지품 무게 확인 안내 추가 | Cho000000 |
| [19](https://github.com/smu-x2-2026/team-15/pull/19) | 12/29 | 제주항공 기내 가방과 개인 소지품의 합산 무게 명시 | Cho000000 |
| [20](https://github.com/smu-x2-2026/team-15/pull/20) | 12/29 | 대한항공 기내 수하물 합산 무게와 두 가지 크기 기준 명시 | Cho000000 |
| [21](https://github.com/smu-x2-2026/team-15/pull/21) | 12/29 | 티웨이항공 기내 수하물 합산 무게와 크기 기준 명시 | Cho000000 |
| [22](https://github.com/smu-x2-2026/team-15/pull/22) | 12/29 | 항공사 8곳 실제 운항 및 수하물 규정 점검 기록 | Cho000000 |
| [23](https://github.com/smu-x2-2026/team-15/pull/23) | 12/29 | 유럽 5개 항공사 체크인 안내 보완 및 FR1275 예시 반영 | Cho000000 |
| [24](https://github.com/smu-x2-2026/team-15/pull/24) | 12/29 | 진에어 국내선 체크인과 노선별 기내·위탁 수하물 기준 수정 | Cho000000 |
| [25](https://github.com/smu-x2-2026/team-15/pull/25) | 12/29 | 8개 항공사 수하물 안내 보완 및 이지젯 U28784 예시 반영 | Cho000000 |
| [26](https://github.com/smu-x2-2026/team-15/pull/26) | 12/29 | feat: 아시아 항공사 4곳 수하물·체크인 규정 추가 | User-0ho |
| [27](https://github.com/smu-x2-2026/team-15/pull/27) | 12/29 | docs: 최종 발표자료와 기획 문서 보완 | User-0ho |
| [28](https://github.com/smu-x2-2026/team-15/pull/28) | 12/29 | fix: 공항 이동과 무료 위탁 수하물 문구를 알기 쉽게 정리 | Cho000000 |
| [29](https://github.com/smu-x2-2026/team-15/pull/29) | 12/29 | docs: 시연 영상, 실행 안내, PR별 개발 기록 추가 | User-0ho |
| [30](https://github.com/smu-x2-2026/team-15/pull/30) | 12/29 | 항공사 이름 한국어 통일, 아시아 4곳 실제 조회, 발표자료 갱신 | User-0ho |
| [31](https://github.com/smu-x2-2026/team-15/pull/31) | 12/29 | docs: 조원 역할과 링크, 단계별 개발 기록 정리 | User-0ho |
| [32](https://github.com/smu-x2-2026/team-15/pull/32) | 12/29 | feat: 화면 디자인 정리, 여행 진행도와 첫 화면 3D 비행기 추가 | Cho000000 |
| [33](https://github.com/smu-x2-2026/team-15/pull/33) | 12/29 | docs: 새 디자인으로 발표 PDF·시연 영상·HTML 교체, 이전 자료 보관 | User-0ho |
| [34](https://github.com/smu-x2-2026/team-15/pull/34) | 12/29 | docs: README에 45초 사용법 영상 추가 | Cho000000 |
| [35](https://github.com/smu-x2-2026/team-15/pull/35) | 12/29 | docs: README 기능별 설명을 움직이는 화면으로 교체 | Cho000000 |
| [36](https://github.com/smu-x2-2026/team-15/pull/36) | 12/29 | README 조원 역할과 공동 작업 정리 | Cho000000 |
| [37](https://github.com/smu-x2-2026/team-15/pull/37) | 12/29 | README 링크와 체험·실행 안내 최신화 | Cho000000 |
| [38](https://github.com/smu-x2-2026/team-15/pull/38) | 12/29 | docs: 20초 홍보 영상 추가 | User-0ho |
| [39](https://github.com/smu-x2-2026/team-15/pull/39) | 12/29 | docs: 20초 시연 영상을 README 맨 위에 추가 | Cho000000 |

</details>

## 알려진 한계

- [규정 데이터](onepass-flight/data/README.md)의 `verifiedAt`은 17개 항공사 모두 비어 있습니다. 2026-12-29에 AI가 공식 페이지와 다시 대조한 결과 14곳은 무료 수하물 숫자가 모두 같았고, 에어프랑스와 진에어는 일부만 확인했습니다. 아시아나항공은 통합 전 참고값입니다. 자세한 결과는 [항공사별 점검](docs/5-spec/airline-review.md#공식-페이지-재대조-2026-12-29)에 있습니다. 사람이 원문을 확인한 항공사는 아직 없으니 항공권에서 다시 확인하세요.
- 운항 정보에는 개별 예약의 운임이나 체크인 마감이 포함되지 않습니다. 좌석과 운임은 예약 확인서에서 확인해 입력하세요.
- 실시간 조회는 AeroDataBox 한 곳에 의존합니다. 조회가 안 되면 직접 입력하고, 수하물 비교는 조회 없이도 됩니다.
- 추가 구매한 수하물과 회원 혜택은 계산에 포함되지 않습니다. 공동운항편은 실제 운항사와 항공권의 조건을 확인하세요.
- 최종 기준은 당일 실제 운항하는 항공사와 공항의 안내입니다.

## 프로젝트 문서

| 단계 | 자료 |
|---|---|
| 기획 | [문제 정의](docs/1-plan/problem.md) · [시장 조사](docs/1-plan/market-research.md) |
| 요구사항 | [PRD](docs/2-prd/PRD.md) · [기능 명세](docs/2-prd/feature-spec.md) |
| 사용자 경험 | [사용자 흐름](docs/3-ux/user-flow.md) · [화면 목록](docs/3-ux/screens.md) |
| 디자인 | [디자인 원칙](docs/4-ui/design-principles.md) · [참고 자료](docs/4-ui/references.md) |
| 개발 | [설계](docs/5-spec/spec.md) · [개발 가이드](docs/5-spec/dev-guide.md) · [항공사 점검](docs/5-spec/airline-review.md) |
| 발표 | [최종본과 중간 발표 자료](docs/6-present/README.md) |
| 변경 기록 | [PR별 개발 기록](docs/5-spec/history.md) · [실행 기록](logs/run-log.md) |

## 팀 작업 규칙

- 변경할 기능마다 브랜치를 만들고 PR로 검토한 뒤 `main`에 합칩니다.
- API 키는 로컬의 `onepass-flight/.env.local` 또는 배포 서버의 환경변수에만 설정합니다. 커밋 전 키와 개인정보가 포함되지 않았는지 확인합니다.
- 수하물 기준은 [규정 데이터](onepass-flight/data/README.md)에서 수정하고 출처와 점검 결과를 기록합니다.
- 자세한 작업 순서와 검사 기준은 [팀 작업 규칙](CLAUDE.md)에 있습니다.

# 기도제목 나눔 (Cenacle 한국어판)

작은 모임(구역·목장·셀·기도모임) 한 곳만 쓰는 비공개 기도제목 게시판입니다.
원본은 [JustinSwain/cenacle](https://github.com/JustinSwain/cenacle)(MIT 라이선스)이고,
이 저장소는 그것을 한국어로 바꾸고 어르신도 읽기 쉽게 글씨를 키운 판입니다.

- 비밀번호도 이메일도 없습니다. 구성원마다 **개인 초대 링크** 하나만 받으면 들어옵니다.
- 기도제목 올리기 → "기도했어요" 누르기 → 소식 올리기 → 응답되면 **기도 기록**으로 옮기기.
- 글은 내 클라우드플레어 계정의 데이터베이스(D1)에만 저장됩니다. 다른 회사 서버를 거치지 않습니다.

## 한국어판에서 바뀐 것

| 바뀐 것 | 내용 |
|---|---|
| 화면 문구 | 모든 화면·안내·오류 문구를 한국어 존댓말(해요체)로 바꿈 |
| 큰 글씨 | 기본 글자 크기를 원본의 **1.25배**로 키움. `내 정보 → 글자 크기`에서 보통(1배)·크게(1.25배)·아주 크게(1.45배) 선택 |
| 한글 글꼴 | 아이폰은 애플 SD 고딕 네오, 윈도우는 맑은 고딕, 안드로이드는 기기 한글 글꼴로 표시 |
| 줄바꿈 | 단어 중간에서 줄이 끊기지 않게 함(`word-break: keep-all`), 줄 간격 1.6 |
| 날짜 | "12월 9일 (수) 오전 8:47", "3시간 전"처럼 한국식으로 표시 |
| 성경 구절 | 기도 시간을 마치면 "쉬지 말고 기도하라 (데살로니가전서 5:17, 개역한글)" |
| 홈 화면 추가 안내 | 아이폰(사파리), 안드로이드·갤럭시(크롬·삼성 인터넷) 순서로 한글 안내 |
| 기본 모임 이름 | `기도제목 나눔` (`wrangler.jsonc`에서 바꿈) |

초대 코드(예: `coral-maple-7382`)는 어떤 자판에서도 칠 수 있게 영어 단어 그대로 둡니다.

## 클라우드플레어 무료 요금제로 배포하기 (약 20분)

### 무료로 충분한가요?

작은 모임에는 충분합니다. 2026년 12월에 확인한 클라우드플레어 무료(Workers Free) 한도는 이렇습니다.

| 항목 | 무료 한도 |
|---|---|
| Workers 요청 | 하루 10만 번 |
| D1 읽기 | 하루 500만 행 |
| D1 쓰기 | 하루 10만 행 |
| D1 저장 공간 | 데이터베이스 하나당 500MB, 계정 전체 5GB |
| 되돌리기(Time Travel) | 최근 7일 |

30~50명 모임이 매일 써도 한도의 1%도 쓰기 어렵습니다. 한도를 넘으면 그날만 멈추고
**저절로 요금이 나가지는 않습니다**(유료 요금제로 바꾸지 않는 한). 요금 정책은 바뀔 수 있으니
[D1 요금](https://developers.cloudflare.com/d1/platform/pricing/)과
[Workers 요금](https://developers.cloudflare.com/workers/platform/pricing/) 페이지를 한 번 확인하세요.

### 준비물

1. [클라우드플레어 계정](https://dash.cloudflare.com/sign-up) (무료, 카드 등록 필요 없음)
2. **Node.js 22 이상** — 배포 도구(wrangler)가 22 미만에서는 돌지 않습니다.
   맥에 Homebrew가 있으면:
   ```bash
   brew install node@22
   export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
   node -v   # v22.x.x 가 나와야 합니다
   ```

### 1단계 — 내려받고 설치

```bash
git clone https://github.com/<내-계정>/cenacle-ko.git
cd cenacle-ko
npm install
```

### 2단계 — 클라우드플레어에 로그인

```bash
npx wrangler login
```

브라우저가 열리면 클라우드플레어에 로그인하고 **허용(Allow)** 을 누릅니다.

### 3단계 — 데이터베이스 만들기

```bash
npx wrangler d1 create cenacle_db
```

화면에 나온 `database_id` 값을 복사해서 `wrangler.jsonc`의
`"database_id": "REPLACE_WITH_YOUR_D1_DATABASE_ID"` 자리에 붙여 넣습니다.

### 4단계 — 표(테이블) 만들기

```bash
npx wrangler d1 migrations apply cenacle_db --remote
```

### 5단계 — 비밀 키 넣기

로그인 표를 서명하는 비밀 키입니다. 32자 이상 아무 글자나 쓰면 됩니다. 아래처럼 만들면 편합니다.

```bash
openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET
```

이 값은 저장소에 올라가지 않고 클라우드플레어에만 저장됩니다.

### 6단계 — 모임 이름 정하기

`wrangler.jsonc`의 `vars`를 고칩니다.

```jsonc
"vars": {
  "GROUP_NAME": "라온 수요기도회",   // 화면 맨 위와 홈 화면 아이콘 이름
  "THEME": "warm",                // warm(따뜻한), cool(푸른), green(초록), neutral(무채색)
  "PUBLIC_PRAYER_COUNTS": false,  // true면 "3명이 기도하고 있어요"를 모두에게 보여 줌
  "SHOW_FEED_COUNTS": false
}
```

교회 로고를 쓰려면 정사각형 그림을 `public/icon.jpg`로 바꿔 넣습니다.

### 7단계 — 배포

```bash
npm run deploy
```

마지막에 `https://cenacle.<내-하위도메인>.workers.dev` 같은 주소가 나옵니다. 이것이 앱 주소입니다.

### 8단계 — 구성원 넣고 초대 링크 받기

`--admin` 뒤 이름은 관리자, `--` 뒤 이름은 일반 구성원입니다.

```bash
node scripts/seed-members.mjs --remote --url https://cenacle.<내-하위도메인>.workers.dev --admin "담임목사" -- "김권사" "이집사" "박성도"
```

사람마다 `?code=...`가 붙은 링크가 찍힙니다. **이때만 보이니 바로 복사해 두세요.**
(데이터베이스에는 코드를 암호화한 값만 저장되어 다시 볼 수 없습니다.)
링크를 카카오톡 개인 메시지로 한 분씩 보내면, 누르는 순간 로그인됩니다.

이후 구성원 추가·초대 다시 보내기·접근 중지는 앱 안 `내 정보 → 모임 관리 → 구성원과 초대`에서 할 수 있습니다.

### 교회 도메인을 쓰고 싶다면 (선택)

`workers.dev` 주소로도 충분합니다. `기도.교회주소.kr`처럼 쓰려면 클라우드플레어 대시보드 →
Workers & Pages → 이 Worker → 설정 → 도메인 및 경로에서 사용자 지정 도메인을 추가합니다.
(그 도메인의 DNS가 클라우드플레어에 연결되어 있어야 합니다.)

## 내 컴퓨터에서 시험해 보기

```bash
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply cenacle_db --local
node scripts/seed-members.mjs --admin "나"     # 시험용 초대 링크가 찍힘
npm run dev
```

찍힌 코드를 `http://localhost:8788` 첫 화면에 넣으면 들어갑니다.

## 어르신께 안내할 때

1. 카카오톡으로 받은 링크를 누르면 바로 들어가집니다.
2. 처음 한 번 "홈 화면에 추가"를 해 두면 앱처럼 아이콘을 눌러 엽니다. 앱 안 `내 정보 → 홈 화면에 추가하기`에 그림 없는 단계별 안내가 있습니다.
3. 글씨가 작으면 `내 정보 → 글자 크기 → 아주 크게`를 누릅니다.
4. 아이폰은 홈 화면 앱을 처음 열 때 코드를 한 번 더 묻습니다. 받은 링크의 `code=` 뒤 글자를 넣으면 됩니다.

## 라이선스

MIT. 원본 저작권 표시와 라이선스 전문은 [LICENSE](LICENSE)에 그대로 두었고,
가져온 코드와 글꼴 목록은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 적었습니다.

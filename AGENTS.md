# AGENTS.md — AI 에이전트를 위한 설치 절차

이 파일은 사람을 도와 이 앱을 **그 교회의 클라우드플레어 계정**에 설치하는 AI 에이전트
(Claude Code, Codex, Gemini CLI 등)를 위한 안내입니다. 사람이 읽는 안내는 [README.ko.md](README.ko.md)에 있습니다.

## 먼저 알아 둘 것

- 사용자는 대개 **목회자나 교회 봉사자**이고, 명령어에 익숙하지 않습니다.
  - 설명은 쉬운 한국어 존댓말로 합니다.
  - 전문 용어는 처음 나올 때 한 줄로 풀어 줍니다. 예: "D1은 기도제목이 저장되는 데이터베이스입니다."
  - 한 번에 한 단계씩, 지금 무엇을 하는지 먼저 말하고 실행합니다.
- 앱 구조:
  - Cloudflare Workers(`src/index.js`)와 D1 데이터베이스, `public/`의 화면 파일로 되어 있습니다. 빌드 단계는 없습니다.
  - 한 번 배포하면 **한 모임(교회)만** 씁니다.
- `wrangler.jsonc`에 들어 있는 `database_id`는 라온동행교회 값입니다. **반드시 이 교회 값으로 바꿉니다.**
- 교회(앱) 이름은 관리자가 앱 안 `내 정보 → 모임 관리 → 교회(모임) 이름 바꾸기`에서 바꿀 수 있습니다. D1의 `settings` 표에 저장되고, `GROUP_NAME`보다 우선합니다.
- 비용:
  - 무료 요금제 안에서 끝납니다. 유료 요금제로 바꾸거나 결제 수단을 등록하는 일은 하지 않습니다.
  - 사용자가 원하면 그것은 사용자가 직접 하게 합니다.

## 지킬 것

1. **초대 링크와 코드를 대화창에 출력하지 않습니다.**
   - `seed-members.mjs`와 `reset-member-code.mjs`의 출력에는 로그인 코드가 들어 있습니다.
   - 출력은 저장소 **바깥** 파일로 보내고, 파일 권한을 `600`으로 둡니다.
   - 사용자에게는 파일 위치만 알려 줍니다.
2. `SESSION_SECRET` 값은 화면에 찍지 않습니다. 만들어서 바로 `wrangler secret put`으로 넘깁니다.
3. 사용자가 해야 할 일은 사용자에게 맡깁니다. 다음 일은 대신하지 말고, 해 달라고 부탁한 뒤 기다립니다.
   - 클라우드플레어 가입·로그인과 브라우저의 **Allow** 클릭
   - 약관 동의
4. 계정 전체에 영향을 주는 결정은 사용자에게 묻습니다.
   - 대표적인 것이 `workers.dev` 주소 이름입니다. 한 번 정하면 그 계정의 모든 Worker 주소에 붙습니다.
5. 교인 이름은 사용자가 준 것만 씁니다. 지어내거나 예시 이름으로 실제 데이터베이스에 넣지 않습니다.
6. git 커밋·푸시는 사용자가 원할 때만 합니다. 이 저장소에 교회별 비밀 값이 올라가지 않게 합니다.

## 설치 절차

### 0. 사용자에게 물어볼 것 (시작할 때 한 번에)

| 항목 | 예 | 쓰는 곳 |
|---|---|---|
| 앱 이름 | `OO교회 기도제목` | `wrangler.jsonc`의 `GROUP_NAME` |
| 관리자 이름 | `홍길동 목사` | 8단계 `--admin` |
| 주소 이름 후보 2~3개 | `oo-church`, `oochurch` | 6단계 workers.dev 주소 이름 |
| 색 (선택) | `warm`(기본)·`cool`·`green`·`neutral` | `wrangler.jsonc`의 `THEME` |
| 처음 초대할 구성원 명단 (선택) | `김권사, 이집사` | 8단계 `--` 뒤 |

주소 이름은 영어 소문자, 숫자, `-`만 쓸 수 있습니다. 앱 주소는 `https://cenacle.<주소이름>.workers.dev`가 됩니다.

### 1. Node.js 22 이상 확인

```bash
node -v
```

- wrangler 4.x는 **Node.js 22 미만에서 실행되지 않습니다**.
- 22 미만이면 설치를 도와줍니다.
  - 맥에 Homebrew가 있으면 `brew install node@22`를 실행합니다.
  - 그다음 `export PATH="/opt/homebrew/opt/node@22/bin:$PATH"`를 실행합니다. 이 설정은 각 명령 셸마다 다시 해야 합니다.
- 기존 Node를 지우지는 않습니다.

### 2. 저장소 받기

```bash
git clone https://github.com/raon-easypaster/cenacle.git
cd cenacle
npm install
```

`npm install`은 반드시 **Node 22 이상인 상태에서** 실행합니다. 더 낮은 Node로 설치하면 로컬 실행용 `workerd`가 깨집니다.
그랬다면 `rm -rf node_modules && npm install`로 다시 설치합니다.

### 3. 클라우드플레어 로그인

1. 먼저 사용자에게 알립니다. "곧 브라우저가 열립니다. 로그인한 뒤 맨 아래 **Allow**를 눌러 주세요."
2. 로그인을 실행합니다. 첫 질문(Cloudflare 스킬 설치 여부)에는 `n`으로 답해도 됩니다.

   ```bash
   npx wrangler login
   ```

3. 확인합니다.

   ```bash
   npx wrangler whoami
   ```

- `You are not authenticated`가 나오면 로그인이 끝나지 않은 것입니다.
  - `Timed out waiting for authorization code`는 Allow를 늦게 누른 경우입니다. 다시 실행하고 사용자에게 바로 눌러 달라고 합니다.
  - 브라우저 대시보드에 들어가 있는 것만으로는 로그인된 것이 아닙니다. **Allow 화면까지 가야 합니다**.

### 4. 데이터베이스 만들기와 설정

1. 데이터베이스를 만듭니다.

   ```bash
   npx wrangler d1 create cenacle_db
   ```

2. 출력된 `database_id`를 `wrangler.jsonc`의 `d1_databases[0].database_id`에 **바꿔 넣습니다**.
   - 이미 있는 값은 라온동행교회 것이니 덮어씁니다.
   - `"Would you like Wrangler to add it on your behalf?"`가 나오면 no로 답하고 직접 고칩니다. binding 이름은 `DB` 그대로 둡니다.
3. `wrangler.jsonc`의 `vars`에서 `GROUP_NAME`(처음 앱 이름)과 `THEME`를 이 교회 값으로 바꿉니다. 이름은 설치 뒤 관리자가 앱 안에서 다시 바꿀 수 있습니다.
4. 표를 만듭니다.

   ```bash
   npx wrangler d1 migrations apply cenacle_db --remote
   ```

   migration 9개(`0001`~`0009`)가 모두 ✅면 됩니다.

### 5. 배포

```bash
npm run deploy
```

- `You need to register a workers.dev subdomain`이 나오면 6단계로 갑니다.
- 성공하면 마지막에 `https://cenacle.<주소이름>.workers.dev`가 찍힙니다.

### 6. workers.dev 주소 이름 등록 (계정에 처음 배포할 때만)

1. 사용자가 0단계에서 고른 이름 후보를 씁니다.
2. 오류 메시지에 찍힌 대시보드 주소를 사용자에게 줍니다.
   - 주소 형식: `https://dash.cloudflare.com/<계정ID>/workers/onboarding`
   - 그 화면에서 주소 이름을 등록해 달라고 부탁합니다.
3. 이미 누가 쓰는 이름이면 등록되지 않습니다. 다음 후보로 하거나, 사용자에게 새 이름을 묻습니다.
4. 등록되면 `npm run deploy`를 다시 실행합니다.

### 7. 로그인 비밀 키 넣기

```bash
openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET
npx wrangler secret list    # SESSION_SECRET 이 보이면 됩니다
```

- 비밀 키는 32자 이상이어야 합니다. 값은 출력하지 않습니다.
- 배포 뒤에 넣어도 됩니다. 넣기 전까지는 로그인만 되지 않습니다.

### 8. 앱이 열리는지 확인

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://cenacle.<주소이름>.workers.dev/
```

- `200`이고 HTML `<title>`이 앱 이름이면 됩니다.
- 주소 이름을 막 등록했다면 몇 분 동안 TLS 오류(handshake failure)나 `000`이 나옵니다. 몇 분 기다렸다가 다시 확인합니다.

### 9. 관리자와 구성원 등록

```bash
node scripts/seed-members.mjs --remote --url https://cenacle.<주소이름>.workers.dev \
  --admin "<관리자 이름>" -- "<구성원1>" "<구성원2>" > ../<교회>-초대링크.txt 2>&1
chmod 600 ../<교회>-초대링크.txt
```

- `--admin` 뒤 이름은 관리자, `--` 뒤 이름은 일반 구성원입니다. 구성원 명단이 없으면 `--` 뒤를 비웁니다.
- 출력에는 wrangler 로그도 섞여 있습니다.
  - 사람마다 `이름: https://...?code=...` 줄과 `코드: ...` 줄만 남기고 정리하면 사용자가 보기 쉽습니다.
  - 코드는 **이때 한 번만** 나옵니다. 데이터베이스에는 해시만 저장됩니다.
- 잘 들어갔는지 확인할 때는 코드 없이 이름과 역할만 봅니다.

  ```bash
  npx wrangler d1 execute cenacle_db --remote --json --command "SELECT name, role FROM members"
  ```

- 초대 코드를 잃어버린 사람은 코드를 새로 만듭니다. 출력은 마찬가지로 파일로 보냅니다.

  ```bash
  node scripts/reset-member-code.mjs --remote --url https://cenacle.<주소이름>.workers.dev "<이름>"
  ```

### 10. 사용자에게 마무리 안내

다음을 짧게 알려 줍니다.

- 앱 주소
- 초대 링크 파일 위치
- 초대 링크를 **카카오톡 개인 채팅**으로 한 분씩 보내라는 것. 단체방에는 올리지 않습니다.
- 관리자 링크로 먼저 들어가 보라는 것
- 앱 안 `내 정보 → 모임 관리 → 구성원과 초대`에서 교인을 더 초대할 수 있다는 것
- 관리자만 "교회 공동" 주제로 기도제목을 올릴 수 있고, 그 글은 목록 맨 위에 고정된다는 것
- 관리자를 한 명 더 지정해 두면, 관리자 링크를 잃어버려도 다시 들어갈 수 있다는 것
- 교회 이름은 `내 정보 → 모임 관리 → 교회(모임) 이름 바꾸기`에서 바꿀 수 있다는 것
- 교인용·관리자용 사용법은 저장소의 `docs/사용법.md`에 있다는 것

## 나중에 고칠 때

- 앱 이름은 관리자가 앱 안에서 바꾸면 됩니다. 색을 바꾸려면 `wrangler.jsonc`의 `THEME`을 고치고 `npm run deploy`를 실행합니다. 데이터는 그대로 남습니다.
- 원본이나 이 저장소가 업데이트되면 받아 와서 다시 배포합니다.
  - 받아 올 때 그 교회의 `database_id`와 `vars`가 덮어써지지 않게 주의합니다.
  - 새 migration이 생겼으면 `npx wrangler d1 migrations apply cenacle_db --remote`를 먼저 실행합니다.
- 로컬 시험:
  - 먼저 `.dev.vars.example`을 `.dev.vars`로 복사합니다.
  - 그다음 `npx wrangler d1 migrations apply cenacle_db --local`, `npm run dev` 순서로 실행합니다.
  - `--remote` 없이 실행한 스크립트는 로컬 데이터베이스만 바꿉니다.

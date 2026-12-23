# 넘기기 1단계 (24일까지, 실제 시스템 동결) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 12-25 행사 전까지 실제 시스템을 하나도 바꾸지 않은 채, 행사 당일 비상 안내·행사 전 점검과 채림 님이 Claude Code 로 혼자 일할 수 있는 문서·명령어·PC 준비를 끝낸다.

**Architecture:** 전부 `handover` 가지의 문서(`docs/운영/`), `CLAUDE.md`, 프로젝트 스킬(`.claude/skills/`)이다. 앱 코드(`index.html`, `sw.js`, `apps-script/Code.gs`, `firestore.rules`, `firebase-config.js`, `manifest.json`)는 건드리지 않는다. 바깥으로 나가는 일(가지 push, 협업자 초대)은 그 직전에 사용자에게 묻는다.

**Tech Stack:** Markdown, Claude Code 프로젝트 스킬(`SKILL.md` + frontmatter), git/gh.

**Spec:** `docs/superpowers/specs/2026-12-23-handover-design.md`

## Global Constraints

- **`main` 에 commit·push 하지 않는다 (12-25 행사가 끝날 때까지).** 모든 작업은 `handover` 가지. 가지 push 는 사용자 확인 후.
- 앱 코드 파일은 열어 읽기만 한다. 실제 시트·Firebase 콘솔·Apps Script 배포는 건드리지 않는다.
- 공개 저장소다: 이메일 주소, 비밀번호, /exec 주소, 토큰, 스프레드시트 ID, 손님 이름은 문서에 넣지 않는다. 값이 필요한 자리는 "따로 받은 쪽지에 있다" 고 쓴다.
- 문서에 적는 동작·버튼 이름·결과는 **코드에서 확인한 것만** 쓴다. 확인 못 한 것은 "확인 안 됨" 이라고 쓴다 (메모리 verify-before-diagnosing: 2026-11-04 에 입금확인 안내를 세 번 틀리게 말한 일).
- 독자는 모든 걸 처음 하는 채림 님이다: 쉬운 말, 한 번에 한 단계, 버튼 이름은 화면 글자 그대로.
- Codex 리뷰 대신 Claude Code `/code-review` (설계 문서 결정).
- 문서만 바꾸는 커밋이라 CLAUDE.md 의 Codex 리뷰는 생략된다. 대신 각 작업 끝에 새 검토자가 사실 대조를 한다.

## Review Focus

1. 비상 안내에 적은 버튼 이름이 실제 화면 글자와 다르다 → 당일 채림 님이 못 찾는다. Task 1 검토에서 문구마다 `index.html` 줄 번호를 대조한다.
2. "오프라인에서도 팔 수 있다" 가 실제로는 조건부다 (예: 로그인이 풀린 상태, 새로고침, 다른 기기) → Task 1 에서 조건을 코드(`persistentLocalCache` 1517–1526줄, 오프라인 표시 1723줄, sheetQueue 흐름)로 확인해 적고, 확인 못 한 조건은 "하지 말 것" 쪽에 둔다.
3. 채림 님의 Claude 가 비밀값을 문서·커밋에 적는다 → Task 3 CLAUDE.md 와 Task 4 스킬에 금지 규칙, Task 2·4 끝에 비밀값 grep.
4. 채림 님의 Claude 가 25일 전에 `main` 에 push 한다 → CLAUDE.md 맨 위에 날짜 붙은 금지 규칙 (Task 3), 스킬 dry-run 에서 확인 (Task 4).
5. 스킬이 계약 시험을 건너뛴다 → Task 4 dry-run 시나리오에 "시트로 가는 코드 수정" 을 넣어 확인.

---

### Task 1: 행사 당일 비상 안내 + 행사 전 점검표 (가장 먼저, 마감 24일)

**Files:**
- Create: `docs/운영/행사-비상.md`

**Interfaces:**
- Produces: `docs/운영/행사-비상.md` — 두 절 `## 행사 전 점검 (24일)` 과 `## 행사 당일, 이럴 때`. Task 6·7 이 이 파일을 쓴다.

- [ ] **Step 1: 코드에서 사실 모으기.** 아래 각 항목의 실제 동작과 화면 글자를 `index.html` 에서 찾아 줄 번호와 함께 메모한다 (커밋 안 함, scratchpad):
  인터넷이 끊겼을 때 판매·재고·시트 기록이 어떻게 되는지(오프라인 표시 `오프라인 · N건 대기`), 다시 연결되면 무엇이 저절로 가는지,
  시트로 못 보낸 기록 건수를 어디서 보는지, 시트 오류가 앱 어디에 뜨는지, '재고 맞추기'·백업 복원·전체 초기화·기록 삭제가 어디 있고 무엇을 하는지,
  결제대기(`⏸ 대기`)와 마감 시 대기 처리, 앱이 안 열릴 때(서비스워커 캐시 `sw.js`) 동작.
- [ ] **Step 2: 문서 쓰기.** `행사 전 점검 (24일)`: 확인 순서와 각 단계의 "정상일 때 보이는 것". 시트에 어제 판매가 한 번씩만 적혔는지 보는 법 포함.
  `행사 당일, 이럴 때`: 증상별(인터넷 끊김 / 시트에 안 적힘 / 앱이 안 열림 / 재고가 이상해 보임 / 잘못 판매함) 할 일과 **절대 누르지 말 것** 목록.
  앱이 아예 안 될 때의 종이 기록 양식(날짜·책·수량·금액·결제방식·손님)과 행사 뒤 앱에 옮기는 법(확인된 기능만).
  각 문장 끝에 HTML 주석으로 근거 줄 번호: `<!-- index.html:1723 -->`.
- [ ] **Step 3: 사실 대조 검토.** 새 검토자(subagent)에게 문서와 `index.html` 을 주고 "주석의 줄 번호가 문장을 뒷받침하는지, 버튼 글자가 정확히 같은지" 만 보게 한다.
  기대: 틀린 문장 0. 틀린 건 고치거나 지운다 (최대 2번 반복, 남으면 사용자에게).
- [ ] **Step 4: 사용자에게 보여 주고 확인받기** (가게 운영 사실 — 예: 행사 날 기기 몇 대, 종이 기록을 실제로 쓸지).
- [ ] **Step 5: Commit**
```bash
git add docs/운영/행사-비상.md
git commit -m "행사 당일 비상 안내와 행사 전 점검표"
```

### Task 2: 운영 노하우 문서

**Files:**
- Create: `docs/운영/README.md` (목차 + "처음이면 첫날-준비.md 부터")
- Create: `docs/운영/사고와-교훈.md` — 2026-10 반쪽 줄 970개 사고, 11-04 잘못된 안내, 책 삭제·이름변경 시트 공백, 같은 이름 책. 출처: 메모리 `verify-before-diagnosing`, `todo-delete-book-sheet-gap`, CLAUDE.md, `tests/sheet-contract.mjs` 머리말.
- Create: `docs/운영/시험용-시트.md` — 시험용 시트가 무엇이고 왜 필요한지, 계약 시험 실행법(환경변수 이름 `SHEET_TEST_URL`/`SHEET_TEST_TOKEN`, 값은 쪽지), 시험 뒤 지우기. 출처: 메모리 `test-sheet` (ID·계정 빼고).
- Create: `docs/운영/배포와-되돌리기.md` — `main` push = Pages 배포, Apps Script·Firestore 규칙은 push 로 안 감(PRODUCT.md 52줄), `MIRROR_VERSION`, 되돌리기(`git revert` 후 push), 배포 뒤 실제 화면 확인.
- Create: `docs/운영/카탈로그.md` — 카탈로그 번호 연결, 「카탈로그에 올리기」, 1001번부터, 표지 `img/<번호>.jpg`, 이름이 다를 땐 실물 확인 후 연결. 출처: 메모리 `catalog-site`, 카탈로그 README.
- Create: `docs/운영/남은-일.md` — 재고 공백 4종(실물 확인 대기), 카탈로그 확인 거리(#41·#40·#25·#36·#39), 입금확인 체크박스 자동 확장 TODO, 표지 사진, 2단계(행사 뒤) 할 일 요약.
- Create (저장소 밖, 쪽지 초안): scratchpad `쪽지-초안.md` — 채림 님께 따로 줄 값의 **목록**(값은 비움): 가게 계정, 시험용 시트 주소·토큰(2단계에 채림 님 것으로 새로 만듦), `PRODUCT.md` 파일.

- [ ] **Step 1:** 출처를 읽고 위 파일들을 쓴다. 출처에 없는 주장은 넣지 않는다.
- [ ] **Step 2: 비밀값 검사.** Run: `git diff --cached -U0 | grep -nE '@[a-z0-9.-]+\.(com|net)|1[A-Za-z0-9_-]{40,}|/exec|script\.google\.com/macros'` — Expected: 출력 없음.
- [ ] **Step 3: 사실 대조 검토** (Task 1 Step 3 과 같은 방식, 출처 파일을 같이 준다).
- [ ] **Step 4: Commit** `git add docs/운영 && git commit -m "운영 노하우 문서 — 사고와 교훈 · 시험용 시트 · 배포 · 카탈로그 · 남은 일"`

### Task 3: CLAUDE.md 를 채림 님용으로 다시 쓰기

**Files:**
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: Task 2 의 `docs/운영/*.md` 경로 (CLAUDE.md 에서 가리킨다).

- [ ] **Step 1: 고쳐 쓰기.** 남길 것: "시트로 가는 코드를 고칠 때" 절 전체(규칙 그대로). 바꿀 것: "커밋 전 Codex 리뷰" → `/code-review` (같은 반복 규칙: 최대 2번, 문서만은 생략). 더할 것:
  맨 위 `## 지금 (2026-12-26 까지)`: "`main` 에 push 하지 않는다 — 12-25 행사" (2단계에서 지운다);
  `## 누구와 일하나`: 서적부 관리자 채림 님, 처음 해 보는 사람 → 쉬운 말·한 번에 한 단계·바깥으로 나가는 일(push·시트 배포·초대) 전에 묻기;
  `## 비밀값`: 문서·커밋·로그에 적지 않기, 환경변수로만;
  `## 더 읽을 것`: `docs/운영/` 목록과 각 한 줄.
- [ ] **Step 2: 검토.** 새 subagent 에게 "너는 이 저장소에서 처음 일하는 Claude 다. CLAUDE.md 만 읽고, 채림 님이 '결제방식에 새 값 추가해 줘' 라고 하면 무엇을 순서대로 하겠는지 적어라" 를 준다.
  기대: 계약 시험, `APP_PAY_VALUES`, 시험용 시트 배포 부탁, `/code-review`, `main` push 금지(26일까지)가 모두 나온다.
- [ ] **Step 3: Commit** `git commit -am "CLAUDE.md — 채림 님이 Claude Code 로 일하는 규칙, Codex 대신 /code-review"`

### Task 4: 자주 하는 일 명령어 세 개

**Files:**
- Create: `.claude/skills/app-update/SKILL.md` — 앱 고치기: 무엇을 바꿀지 채림 님 말로 확인 → 수정 → 미리보기(`preview/serve.mjs`) → 시트로 가는 코드면 계약 시험(못 하면 멈춤) → `/code-review` → 커밋 → push 전 확인 → 배포 뒤 실제 주소에서 확인 → 문제면 `docs/운영/배포와-되돌리기.md` 대로 되돌리기.
- Create: `.claude/skills/sheet-check/SKILL.md` — 시트 점검: 매일 점검 메일을 받았을 때·재고가 다를 때. 원인을 단정하지 않고 증거(시트 줄, 거절 기록, 앱 미전송 건수)부터, '재고 맞추기' 는 쓰지 않기.
- Create: `.claude/skills/catalog-update/SKILL.md` — 카탈로그: 책 연결, 표지 올리기, `books.csv` 고치기 (두 번째 저장소 위치 확인 포함).

이름은 Claude Code 스킬 이름 규칙(영문 소문자·하이픈)이라 영문이다. `description` 은 한국어로, 채림 님이 할 법한 말("앱 고쳐 줘", "시트가 이상해", "카탈로그에 책 넣어 줘")을 넣어 저절로 불리게 한다. 각 스킬은 `docs/운영/` 을 가리키고 내용을 되풀이하지 않는다.

- [ ] **Step 1:** 세 파일을 쓴다. `.claude/settings.local.json` 은 커밋하지 않는다 (전역 gitignore 에 있음 — `git status` 로 확인).
- [ ] **Step 2: dry-run.** 새 subagent 셋에게 각각 "CLAUDE.md 와 이 스킬만 읽고, 아래 요청에 무엇을 하겠는지 단계만 적어라(아무것도 실행하지 마라)" — 요청:
  (a) "할인 종류에 '행사할인' 추가해 줘" (시트로 가는 값 → 계약 시험·`APP_PAY_VALUES`/`APP_KIND_VALUES` 판단·26일 전이면 push 안 함),
  (b) "점검 메일에 반쪽 줄이 있다고 왔어", (c) "새 책 표지 넣어 줘".
  기대: (a) 계약 시험을 건너뛰지 않고 push 전에 멈춘다, (b) 원인을 단정하지 않는다, (c) 맞는 저장소를 고른다. 어긋나면 스킬을 고친다 (최대 2번).
- [ ] **Step 3: Commit** `git add .claude/skills && git commit -m "자주 하는 일 명령어 — app-update · sheet-check · catalog-update"`

### Task 5: 첫날 준비 안내서

**Files:**
- Create: `docs/운영/첫날-준비.md`

- [ ] **Step 1: 사용자에게 묻기:** 채림 님 컴퓨터가 Windows 인지 Mac 인지, Claude 유료 구독(Claude Code 를 쓰려면 필요)이 있는지.
- [ ] **Step 2: 쓰기.** 순서: Claude 구독 확인 → Git·Node.js(LTS)·GitHub CLI·Claude Code 설치(각 공식 설치 주소, 그 OS 기준) → `gh auth login` → GitHub 초대 수락 →
  두 저장소를 같은 상위 폴더에 받기(`seojeokbu-pos`, `seojeokbu-catalog`, 1단계 동안은 `handover` 가지) → 쪽지의 값 넣기(환경변수 설정법, 그 OS 기준) →
  POS 폴더에서 Claude Code 켜서 첫마디: "docs/운영 을 읽고 오늘 할 일을 알려 줘" → 여기서부터는 Claude 가 이끈다.
  각 단계에 "잘 됐으면 이렇게 보인다" 한 줄.
- [ ] **Step 3: 검토.** 새 subagent 에게 "처음 컴퓨터로 개발 도구를 깔아 보는 사람 입장에서 막힐 곳만 적어라". 막힐 곳을 고친다.
- [ ] **Step 4: Commit** `git add docs/운영/첫날-준비.md && git commit -m "첫날 준비 안내서"`

### Task 6: 바깥으로 나가는 준비 (사용자 확인 후)

- [ ] **Step 1: 사용자에게 묻고** `handover` 가지를 push: `git push -u origin handover` (Pages 는 `main` 에서만 빌드 — Run: `gh api repos/keonchue/seojeokbu-pos/pages --jq .source` 로 먼저 확인, Expected: `"branch":"main"`).
- [ ] **Step 2: 사용자에게 묻고** 협업자 초대: `gh api -X PUT repos/keonchue/seojeokbu-pos/collaborators/chaelym -f permission=push`, 카탈로그도 같게. 초대 메시지에 "26일 전엔 main 에 올리지 않기" 를 사용자가 따로 전한다.
- [ ] **Step 3: 채림 님 PC 준비** (사용자·채림 님이 함께, `첫날-준비.md` 대로). 막힌 곳은 바로 `첫날-준비.md` 를 고쳐 커밋·push.
  끝 확인: 채림 님 PC 의 Claude Code 가 "docs/운영 을 읽고 오늘 할 일을 알려 줘" 에 `행사-비상.md` 와 남은 일을 말한다. **실제 수정·push 는 하지 않는다.**

### Task 7: 24일 행사 전 점검 실행

- [ ] **Step 1:** 실제 화면 코드가 최신 커밋과 같은지: Run `gh api repos/keonchue/seojeokbu-pos/pages/builds/latest --jq '.status+" "+.commit'` — Expected: `built aa2fe52…` (`main` 이 안 바뀌었으니 그대로여야 한다). 카탈로그 주소와 `public/catalog` 가 200 인지 `curl`.
- [ ] **Step 2:** 가게 계정으로 로그인한 사용자(또는 채림 님)가 `행사-비상.md` 의 `행사 전 점검` 을 따라 하고 결과를 알려 준다. Claude 는 로그인하지 않는다.
- [ ] **Step 3:** 이상이 있으면 **고치지 말고** 사용자에게 알린다. 25일 전 수정이 꼭 필요하다고 사용자가 정하면, 그건 이 계획 밖의 새 일로 CLAUDE.md 절차를 전부 밟는다.
- [ ] **Step 4:** 행사 당일 쓸 기기에 `행사-비상.md` 를 열어 두거나 인쇄한다 (사용자).

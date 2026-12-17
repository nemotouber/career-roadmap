# 커리어 로드맵 (web)

시안(`career-roadmap-handoff`)을 구현한 Next.js 15 + TypeScript + React 앱. 화면 6개: 경험 분석·직무 추천 · 프로필 입력 · 목표/프로필 · 현재 내 상황 · 학기별 로드맵 · 활동 관리.

## 실행
```bash
npm install
npm run dev                      # 개발 (토큰 CSS 자동 생성)
npm run build && npm start       # 운영 (루트 경로)
```

### 수원대 실습 서버 (6000번 포트, https://ahnbi4.suwon.ac.kr:5400/<아이디>/)
프록시가 `/<아이디>` 를 떼고 전달하므로, 접두사로 빌드하고 `server.mjs` 로 띄운다.
```bash
BASE_PATH=/$JUPYTERHUB_USER npm run build
nohup env BASE_PATH=/$JUPYTERHUB_USER PORT=6000 node server.mjs > web.log 2>&1 &
```
이전 FastAPI 앱(`../main.py`, `../static/`)은 그대로 있다: `cd .. && python3 -m uvicorn main:app --host 0.0.0.0 --port 6000`

## 경험 분석 · 직무 추천 (`/analysis`)
채용판정 AI(협업 로그 → 항목 점수·근거 인용)의 방식을 진로 쪽으로 바꾼 기능.

1. **올리기**: 활동 기록·자기소개서·포트폴리오(txt·md·csv·json·pdf)나 카카오톡 대화 내보내기 파일, 또는 직접 적은 글. 카톡 로그는 내 이름을 적으면 내 메시지만 근거로 쓴다.
2. **특성 추출**: 특성 10개(분석적 사고·문제 해결·꼼꼼함·창의·소통·협업·주도성·실행력·기술 구현·고객 이해)를 0~5점으로 매기고 근거 인용을 붙인다. 인용은 서버가 원문과 글자 대조해 `✓ 원문 확인` / `확인 안 됨`을 표시한다.
3. **추천**: 직업군(직업) 상위 3개, 직무 5~8개를 1순위(바로 도전)·2순위(준비 후 도전)·3순위(탐색)로 나눠 적합도·이유·채울 것과 함께 보여 준다. `목표로 설정`은 프로필의 목표 직무를 바꾼다.
4. **직무별 로드맵**: 직무를 누르면 그 직무의 특성(필요 수준과 내 점수 비교)·하는 일·기술·자격증·단계별 로드맵·채용 방식·출처를 보여 준다. Claude가 web_search·web_fetch로 채용 공고·직업 정보 사이트를 찾아 읽고(크롤링) 정리한다. 검색·읽기는 Anthropic 서버에서 일어나 이 서버의 네트워크 설정과 상관없다. 결과는 직무별로 `.data/job-roadmaps/`에 30일 캐시하고, `웹에서 다시 조사`로 새로 모은다.

| 설정 | 경험 분석 | 직무 로드맵 |
|---|---|---|
| `ANTHROPIC_API_KEY` 있음 | Claude Opus 5.5 (`claude-opus-5-5`, effort `medium`) · 구조화 출력 | 웹 조사 → 정리 (직무당 처음 1~3분) |
| 키 없음 | 낱말 규칙으로 점수·적합도 계산 (PDF 제외, 참고용) | 내장 지식 베이스 (`knowledge/jobs.ts`, 17개 직무) |

키 설정: `.env.example`을 `.env.local`로 복사해 키를 넣고 서버를 다시 켠다. 올린 자료는 Anthropic으로 전송되고 호출마다 요금이 든다. 모델·effort는 `CR_MODEL`·`CR_EFFORT`로 바꿀 수 있다. 안전 분류기가 거절하면 서버 측 대체 모델(`fallbacks: "default"`)로 이어 간다.

서버 코드: `src/server/` (ingest 파일 읽기·카톡 판별·인용 대조 · rules 규칙 분석 · aiAnalyze Claude 분석 · jobRoadmap 웹 조사·캐시), API: `POST /api/analysis`(multipart), `POST /api/job-roadmap`, `GET /api/meta`.

## 구조
- `ds/introtyche/tokens.json` → `npm run tokens` → `src/styles/tokens.css` (색·폰트·간격·라운드·그림자 변수)
- `src/styles/tokens-overrides.css` 시안 `links.css` 가 덮어쓰던 값(라운드 14px, 다크 색). 지우면 tokens.json 원래 값
- `src/styles/design.css` 시안 CSS 중 쓰는 규칙만 이식 (`scripts/port-css.py`)
- `src/shared/ui/` 공통 컴포넌트 · `src/features/career-roadmap/` 화면·API·mock
- 데이터는 `api/CareerApi.ts` 인터페이스로만 접근. 지금은 `api/mock/` (sessionStorage). AI 호출: `chat` · `importActivities` · `getAssessment`

## 검증
`node scripts/shot.mjs <out>` 시안 캡처 조건으로 촬영 · `node scripts/e2e.mjs [baseUrl]` 상호작용 49개 확인 (Playwright 필요)

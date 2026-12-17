/* 경험 분석 · 직무 추천 · 직무별 로드맵 — 화면과 서버가 같이 쓰는 타입 */

/** 경험에서 뽑는 특성 10개. id 는 서버·화면·지식 베이스가 같이 쓴다 */
export const TRAITS = [
  { id: 'analysis', name: '분석적 사고', desc: '자료·숫자를 근거로 판단하고 원인을 따진다' },
  { id: 'problem', name: '문제 해결', desc: '막힌 문제의 원인을 찾아 대안을 내고 고친다' },
  { id: 'detail', name: '꼼꼼함·품질', desc: '검토·검증으로 실수를 줄이고 품질을 지킨다' },
  { id: 'creative', name: '창의·기획', desc: '새 아이디어를 내고 기획안·콘텐츠로 만든다' },
  { id: 'communication', name: '소통·설득', desc: '생각을 글·발표로 전하고 상대를 설득한다' },
  { id: 'collaboration', name: '협업·조율', desc: '의견을 모으고 일정·역할을 맞춘다' },
  { id: 'initiative', name: '주도성·리더십', desc: '먼저 제안하고 팀을 이끈다' },
  { id: 'execution', name: '실행력·완수', desc: '맡은 일을 기한 안에 끝까지 해낸다' },
  { id: 'technical', name: '기술 구현', desc: '코드·도구로 직접 결과물을 만든다' },
  { id: 'empathy', name: '사용자·고객 이해', desc: '사용자·고객의 불편과 필요를 알아챈다' },
] as const;
export type TraitId = (typeof TRAITS)[number]['id'];
export const TRAIT_IDS = TRAITS.map((t) => t.id) as [TraitId, ...TraitId[]];
export const traitName = (id: string) => TRAITS.find((t) => t.id === id)?.name ?? id;

/** 근거 인용. verified 는 서버가 올린 원문에서 글자 그대로 찾았는지 (AI가 지어낸 인용을 걸러 낸다) */
export interface Evidence { quote: string; source: string; verified: boolean }

export interface TraitScore {
  id: TraitId; name: string;
  score: number;              // 1~5, 근거 없으면 0
  summary: string;            // 이 특성이 어떻게 드러났는지 한두 문장
  evidence: Evidence[];
}

export type Priority = 1 | 2 | 3;   // 1순위 바로 도전 · 2순위 준비 후 도전 · 3순위 탐색
export interface JobMatch {
  job: string; family: string;
  match: number;              // 0~100
  priority: Priority;
  why: string;                // 왜 맞는지 (내 특성과 연결)
  gaps: string[];             // 채워야 할 것
  traits: TraitId[];          // 이 직무에서 내 강점으로 쓰이는 특성
}
export interface FamilyMatch { family: string; match: number; why: string }

export interface AnalysisResult {
  mode: 'ai' | 'rule';        // ai: Claude 분석 · rule: 키 없이 규칙 기반
  model?: string;
  createdAt: string;
  sources: { name: string; chars: number; note?: string }[];
  summary: string;            // 한 문단 요약
  traits: TraitScore[];
  families: FamilyMatch[];    // 직업(직업군) 추천
  jobs: JobMatch[];           // 직무 우선 추천 (priority → match 순)
  warnings: string[];
}

/* ── 직무별 로드맵 ─────────────────────── */
export interface JobTraitNeed { id: TraitId; name: string; level: number; why: string }
export interface RoadmapStage {
  stage: string;              // 예: 1단계 기초 다지기
  period: string;             // 예: 1~3개월
  goal: string;
  actions: string[];
  output: string;             // 이 단계를 끝내면 남는 결과물
}
export interface JobRoadmapResult {
  job: string; family: string;
  mode: 'web' | 'base';       // web: 웹에서 조사(크롤링) · base: 내장 지식 베이스
  model?: string;
  fetchedAt: string;
  overview: string;           // 하는 일
  traits: JobTraitNeed[];     // 이 직무의 특성(필요한 성향·역량 수준)
  skills: string[];
  certs: string[];
  projects: string[];
  hiring: string;             // 채용 방식·시기 동향
  stages: RoadmapStage[];
  personal: string[];         // 내 분석 결과 기준 보완점 (분석 결과를 함께 보낸 경우)
  sources: { title: string; url: string }[];
  warnings: string[];
}

/** 서버의 분석 방식 (API 키가 있으면 Claude) */
export interface AnalysisMeta { ai: boolean; model: string; effort: string }
export interface AnalyzeRequest {
  files: File[]; text: string; myName: string;
  rule?: boolean;             // 규칙 기반으로만
  withActivities?: boolean;   // 활동 관리에 저장한 활동도 함께 분석
}

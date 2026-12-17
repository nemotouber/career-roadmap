import type {
  Activity, ActivityDraft, Assessment, ChatReply, ChatRequest, ImportSource, ImportedActivity, ItemKind,
  Profile, ProfileRow, Roadmap, RoadmapDetail,
} from '../model/types';
import type { AnalysisMeta, AnalysisResult, AnalyzeRequest, JobRoadmapResult } from '../model/analysis';

/**
 * 화면은 이 인터페이스로만 데이터를 받는다.
 * 지금은 mockCareerApi 가 연결돼 있고, 인증·DB·외부 서비스는 쓰지 않는다.
 * 나중에 AI/서버 API 로 바꿀 때는 이 인터페이스를 구현한 httpCareerApi 로 index.ts 만 교체하면 된다.
 */
export interface CareerApi {
  /* 프로필 */
  getProfile(): Promise<Profile>;
  saveProfile(patch: Partial<Profile>): Promise<Profile>;
  getProfileRows(): Promise<ProfileRow[]>;

  /* AI — 채팅과 파일·Notion 가져오기는 각각 함수 하나로 모아 둔다 */
  chat(req: ChatRequest): Promise<ChatReply>;
  importActivities(req: { source: Exclude<ImportSource, 'chat'>; url?: string }): Promise<ImportedActivity[]>;
  /** 활동 편집기에서 Notion·파일로 한 번에 채우기 */
  importActivityDraft(): Promise<ActivityDraft>;
  /** AI 역량 분석 */
  getAssessment(): Promise<Assessment>;

  /* 경험 분석 · 직무 로드맵 — Next 서버 /api 가 처리한다 (Claude 키는 서버에만) */
  getAnalysisMeta(): Promise<AnalysisMeta>;
  /** 올린 자료(+ 활동 관리 기록)로 특성을 뽑고 직무를 우선순위로 추천 */
  analyzeExperience(req: AnalyzeRequest): Promise<AnalysisResult>;
  /** 마지막 분석 결과 (없으면 null) */
  getLastAnalysis(): Promise<AnalysisResult | null>;
  /** 직무별 단계 로드맵. 목표 직무면 학기별 로드맵도 이 정보로 다시 채운다 */
  getJobRoadmap(job: string, opts?: { refresh?: boolean }): Promise<JobRoadmapResult>;

  /* 학기별 로드맵 */
  getRoadmap(): Promise<Roadmap>;
  getRoadmapItem(title: string, kind: ItemKind): Promise<RoadmapDetail>;
  setRoadmapSelected(key: string): Promise<void>;
  setItemDone(title: string, done: boolean): Promise<void>;
  markRoadmapFilled(): Promise<void>;

  /* 활동 */
  listActivities(): Promise<Activity[]>;
  saveActivities(list: Activity[]): Promise<void>;
}

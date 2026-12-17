import type { AnalysisResult, JobRoadmapResult, TraitScore } from '../model/analysis';
import { loadRaw, save } from './session';

/** 경험 분석·직무 로드맵은 Next 서버의 /api 라우트가 처리한다 (Claude 호출과 키는 서버에만 있다) */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const KEY = 'cr.analysis';
const JOB_RM = 'cr.jobRoadmaps';

export interface Meta { ai: boolean; model: string; effort: string }

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, init);
  const data = await res.json().catch(() => ({ error: `서버 응답을 읽지 못했어요 (${res.status}).` }));
  if (!res.ok || data.error) throw new Error(data.error ?? `요청 실패 (${res.status})`);
  return data as T;
}

export const analysisApi = {
  getMeta: () => call<Meta>('/api/meta', { method: 'GET' }),

  async analyze(req: { files: File[]; text: string; myName: string; rule?: boolean }): Promise<AnalysisResult> {
    const fd = new FormData();
    req.files.forEach((f) => fd.append('files', f));
    fd.append('text', req.text);
    fd.append('myName', req.myName);
    if (req.rule) fd.append('mode', 'rule');
    const r = await call<AnalysisResult>('/api/analysis', { method: 'POST', body: fd });
    save(KEY, r);
    return r;
  },

  /** 이 탭에서 마지막으로 분석한 결과 */
  last: () => loadRaw<AnalysisResult | null>(KEY, null),

  /** 받은 직무 로드맵은 탭에 모아 둔다 — 학기별 로드맵을 다시 채울 때 이 직무 정보를 쓴다 */
  async getJobRoadmap(job: string, traits?: TraitScore[], refresh = false): Promise<JobRoadmapResult> {
    const r = await call<JobRoadmapResult>('/api/job-roadmap', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job, refresh, traits: traits?.map((t) => ({ id: t.id, score: t.score })) }),
    });
    save(JOB_RM, { ...loadRaw<Record<string, JobRoadmapResult>>(JOB_RM, {}), [job]: r });
    return r;
  },
};

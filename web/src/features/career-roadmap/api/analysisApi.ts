import type { AnalysisMeta, AnalysisResult, JobRoadmapResult, TraitScore } from '../model/analysis';

/**
 * 경험 분석·직무 로드맵의 서버 호출 (Next 서버 /api 라우트). Claude 호출과 키는 서버에만 있다.
 * 화면은 이 파일을 직접 쓰지 않고 careerApi 를 거친다 — 저장·학기별 로드맵 연동은 mockCareerApi 가 맡는다.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, init);
  const data = await res.json().catch(() => ({ error: `서버 응답을 읽지 못했어요 (${res.status}).` }));
  if (!res.ok || data.error) throw new Error(data.error ?? `요청 실패 (${res.status})`);
  return data as T;
}

export const analysisHttp = {
  meta: () => call<AnalysisMeta>('/api/meta', { method: 'GET' }),

  analyze(req: { files: File[]; text: string; myName: string; rule?: boolean; activities?: string }) {
    const fd = new FormData();
    req.files.forEach((f) => fd.append('files', f));
    fd.append('text', req.text);
    fd.append('myName', req.myName);
    if (req.activities) fd.append('activities', req.activities);
    if (req.rule) fd.append('mode', 'rule');
    return call<AnalysisResult>('/api/analysis', { method: 'POST', body: fd });
  },

  jobRoadmap: (job: string, traits?: TraitScore[], refresh = false) =>
    call<JobRoadmapResult>('/api/job-roadmap', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job, refresh, traits: traits?.map((t) => ({ id: t.id, score: t.score })) }),
    }),
};

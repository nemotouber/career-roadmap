import { TRAITS, type TraitId, type TraitScore } from '../model/analysis';
import type { Competency, Level } from '../model/types';
import { findJob } from './jobs';

/**
 * '현재 내 상황'의 역량 비교를 경험 분석과 같은 10가지 특성으로 계산한다.
 * 목표 수준 = 목표 직무가 필요로 하는 특성 수준(지식 베이스), 현재 수준 = 내 특성 점수.
 */
const GROW: Record<TraitId, (skill: string) => string> = {
  analysis: () => '데이터로 결론을 낸 과제 1건 만들기',
  problem: () => '문제 → 원인 → 해결 사례 1건 정리',
  detail: () => '검수 · 테스트 역할 맡아 보기',
  creative: () => '기획안 · 콘텐츠 1건 직접 만들기',
  communication: () => '결과를 발표 · 글로 공유하기',
  collaboration: () => '팀 프로젝트에서 일정 · 역할 조율 맡기',
  initiative: () => '먼저 제안해 작은 프로젝트 이끌기',
  execution: () => '마감 있는 결과물 끝까지 완성하기',
  technical: (s) => `${s}로 직접 결과물 만들기`,
  empathy: () => '사용자 인터뷰 · 설문으로 불편 찾기',
};

const lv = (n: number) => Math.min(5, Math.max(1, Math.round(n))) as Level;

export interface TraitAssessment { comps: Competency[]; overall: number; strengths: string[] }

/** 목표 직무가 내장 지식에 없으면 null */
export function traitAssessment(job: string, traits: TraitScore[]): TraitAssessment | null {
  const k = findJob(job);
  if (!k) return null;
  const mine = Object.fromEntries(traits.map((t) => [t.id, t.score])) as Partial<Record<TraitId, number>>;
  const need = (Object.entries(k.need) as [TraitId, number][]).sort((a, b) => b[1] - a[1]);
  const comps: Competency[] = need.map(([id, v]) => {
    const cur = lv(mine[id] ?? 0), target = lv(v);
    return {
      name: TRAITS.find((t) => t.id === id)!.name, cur, target, w: Math.round((v / 5) * 10) / 10,
      plan: cur < target ? GROW[id](k.skills[0]) : undefined,
    };
  });
  const got = need.reduce((s, [id, v]) => s + Math.min(mine[id] ?? 0, v) * v, 0);
  const all = need.reduce((s, [, v]) => s + v * v, 0);
  // 필요 수준보다 높은 다른 특성도 강점으로 보여 준다
  const extra = traits.filter((t) => t.score >= 4 && !(t.id in k.need)).map((t) => t.name);
  return {
    comps,
    overall: Math.round((got / all) * 100),
    strengths: [...comps.filter((c) => c.cur >= c.target).map((c) => c.name), ...extra],
  };
}

export const readinessText = (n: number) =>
  n >= 85 ? '지원할 준비가 거의 됐어요' : n >= 65 ? '목표에 가까워지고 있어요' : n >= 45 ? '목표까지 절반쯤 왔어요' : '목표까지 절반 전';

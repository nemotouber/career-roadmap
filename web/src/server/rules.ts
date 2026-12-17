/**
 * 규칙 기반 분석 (API 키 없을 때).
 * 특성별 낱말이 나온 문장을 세어 점수를 내고, 직무별 필요 특성과 비교해 적합도를 계산한다.
 * AI 분석의 직무 적합도도 같은 matchJobs 로 다시 계산해 둘을 견줄 수 있게 한다.
 */
import { FAMILIES, JOBS, type JobInfo } from '@/features/career-roadmap/knowledge/jobs';
import {
  TRAITS, traitName, type AnalysisResult, type FamilyMatch, type JobMatch, type Priority, type TraitId, type TraitScore,
} from '@/features/career-roadmap/model/analysis';
import type { Ingested, TextSource } from './ingest';

const TRAIT_WORDS: Record<TraitId, string[]> = {
  analysis: ['분석', '데이터', '통계', '지표', '수치', '비교', '조사', '엑셀', 'sql', '원인', '근거', '가설', '리서치', '측정'],
  problem: ['해결', '문제', '오류', '버그', '개선', '원인', '대안', '고쳤', '수정', '디버깅', '트러블', '해결책', '막혔'],
  detail: ['검토', '확인', '검수', '꼼꼼', '정리', '체크', '테스트', '검증', '실수', '정확', '오타', '점검', '규칙'],
  creative: ['아이디어', '기획', '콘텐츠', '디자인', '제작', '새로운', '컨셉', '브랜딩', '카피', '영상', '창작', '공모전'],
  communication: ['발표', '설명', '설득', '공유', '보고', '글', '작성', '전달', '소개', '피드백', '안내', '프레젠테이션', '인터뷰'],
  collaboration: ['협업', '팀', '함께', '조율', '회의', '역할', '분담', '의견', '합의', '소통', '일정', '도와'],
  initiative: ['제안', '주도', '리더', '팀장', '회장', '먼저', '이끌', '총괄', '대표', '시작', '만들자', '추진', '창업'],
  execution: ['완료', '마감', '끝까지', '기한', '달성', '완성', '제출', '운영', '실행', '진행', '했습니다', '마쳤', '출시'],
  technical: ['코드', '개발', '구현', 'python', 'java', 'react', '서버', 'api', '배포', '프로그래밍', '앱', 'git', '모델', '자동화'],
  empathy: ['사용자', '고객', '손님', '이용자', '문의', '불편', '니즈', '설문', '인터뷰', '만족', '경험', '사용성', '민원', '봉사', '멘토', '상담'],
};

function lines(src: TextSource): string[] {
  const body = src.mine ?? src.text;   // 카톡 로그에 내 이름을 줬으면 내 메시지만
  return body.split(/\r?\n|(?<=[.!?。])\s+/).map((l) => l.trim()).filter((l) => l.length >= 6);
}

const toScore = (n: number) => (n === 0 ? 0 : n === 1 ? 2 : n <= 3 ? 3 : n <= 6 ? 4 : 5);
const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function ruleTraits(input: Ingested): TraitScore[] {
  const all = input.texts.flatMap((t) => lines(t).map((l) => ({ l, low: l.toLowerCase(), src: t.name })));
  return TRAITS.map((t) => {
    const hits = all.filter((x) => TRAIT_WORDS[t.id].some((w) => x.low.includes(w)));
    // 낱말이 많이 겹친 문장을 근거로 먼저 쓴다
    const ranked = hits
      .map((h) => ({ ...h, k: TRAIT_WORDS[t.id].filter((w) => h.low.includes(w)).length }))
      .sort((a, b) => b.k - a.k);
    const score = toScore(hits.length);
    return {
      id: t.id, name: t.name, score,
      summary: score ? `관련 문장 ${hits.length}개에서 '${t.desc}' 모습이 보여요.` : '올린 자료에서 근거를 찾지 못했어요.',
      evidence: ranked.slice(0, 3).map((h) => ({ quote: clip(h.l), source: h.src, verified: true })),
    };
  });
}

/** 직무 적합도: 필요 특성 충족도 75% + 경험 속 직무 낱말 25% */
export function matchJobs(traits: TraitScore[], fullText: string): JobMatch[] {
  const sc = Object.fromEntries(traits.map((t) => [t.id, t.score])) as Record<TraitId, number>;
  const low = fullText.toLowerCase();
  return JOBS.map((j) => {
    const need = Object.entries(j.need) as [TraitId, number][];
    const wsum = need.reduce((s, [, v]) => s + v, 0);
    const fit = need.reduce((s, [id, v]) => s + v * Math.min(1, (sc[id] ?? 0) / v), 0) / wsum;
    const kw = j.keywords.filter((k) => low.includes(k.toLowerCase())).length;
    const kwFit = Math.min(1, kw / 4);
    const match = Math.round(100 * (0.75 * fit + 0.25 * kwFit));
    const strong = need.filter(([id, v]) => (sc[id] ?? 0) >= Math.min(3, v)).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const some = need.filter(([id]) => (sc[id] ?? 0) >= 2).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const weak = need.filter(([id, v]) => (sc[id] ?? 0) < v - 1).sort((a, b) => b[1] - a[1]);
    return {
      job: j.job, family: j.family, match, priority: priorityOf(match),
      why: strong.length
        ? `${strong.slice(0, 3).map(traitName).join('·')}이(가) 이 직무에서 중요하게 쓰여요${kw ? ` · 경험에 직무 관련 낱말 ${kw}개` : ''}.`
        : some.length
          ? `${some.slice(0, 2).map(traitName).join('·')}이(가) 조금 보여요. 이 직무에 맞는 경험을 더 쌓으면 좋아요.`
          : '아직 이 직무와 이어지는 근거가 적어요.',
      gaps: [...weak.slice(0, 2).map(([id, v]) => `${traitName(id)} 경험 더 쌓기 (필요 ${v}/5)`), `${j.skills[0]} 익히기`].slice(0, 3),
      traits: strong.slice(0, 3),
    };
  }).sort(byPriority);
}

export const priorityOf = (m: number): Priority => (m >= 70 ? 1 : m >= 55 ? 2 : 3);
export const byPriority = (a: JobMatch, b: JobMatch) => a.priority - b.priority || b.match - a.match;

export function familiesOf(jobs: JobMatch[]): FamilyMatch[] {
  return FAMILIES.map((f): FamilyMatch | null => {
    const js = jobs.filter((j) => j.family === f).sort((a, b) => b.match - a.match);
    if (!js.length) return null;
    const top = js.slice(0, 2);
    // 직업군 점수는 가장 잘 맞는 직무에 무게를 둔다 (1위 70% + 2위 30%)
    const match = Math.round(top.length > 1 ? top[0].match * 0.7 + top[1].match * 0.3 : top[0].match);
    return { family: f, match, why: `${top.map((j) => j.job).join(', ')} 쪽이 가장 잘 맞아요.` };
  }).filter((x): x is FamilyMatch => !!x).sort((a, b) => b.match - a.match);
}

export function ruleAnalyze(input: Ingested): AnalysisResult {
  const traits = ruleTraits(input);
  const full = input.texts.map((t) => t.mine ?? t.text).join('\n');
  const jobs = matchJobs(traits, full);
  const top = [...traits].sort((a, b) => b.score - a.score).filter((t) => t.score > 0).slice(0, 3);
  const warnings = [...input.skipped];
  if (input.pdfs.length) warnings.push(`PDF ${input.pdfs.length}개는 규칙 기반 분석에서 읽지 못했어요. AI 분석(API 키 설정)을 쓰면 PDF도 읽어요.`);
  if (input.texts.some((t) => t.kakao && !t.mine)) warnings.push('카카오톡 대화가 있어요. 대화 속 내 이름을 적으면 내 메시지만 분석해요.');
  warnings.push('API 키가 없어 낱말 규칙으로 분석했어요. 문맥을 읽지 못하니 참고용으로 보세요.');
  return {
    mode: 'rule', createdAt: new Date().toISOString(),
    sources: [
      ...input.texts.map((t) => ({ name: t.name, chars: (t.mine ?? t.text).length, note: t.kakao ? (t.mine ? '카톡 · 내 메시지만' : '카톡 · 전체') : undefined })),
      ...input.pdfs.map((p) => ({ name: p.name, chars: 0, note: 'PDF · 규칙 분석에서 제외' })),
    ],
    summary: top.length
      ? `올린 경험에서 ${top.map((t) => t.name).join(', ')}이(가) 두드러져요. 우선 추천 직무는 ${jobs.slice(0, 2).map((j) => j.job).join(', ')}이에요.`
      : '경험에서 특성을 찾지 못했어요. 활동 내용·맡은 일·결과를 문장으로 더 적어 주세요.',
    traits, families: familiesOf(jobs), jobs: jobs.slice(0, 8), warnings,
  };
}

export type { JobInfo };

import type { JobRoadmapResult } from '../model/analysis';
import type { RoadmapDetail, RoadmapItem, RoadmapYear } from '../model/types';
import { findJob } from './jobs';

/**
 * 목표 직무에 맞춰 학기별 로드맵을 다시 채운다.
 * - 이미 지난 구간(st: 'done')은 실제로 한 일이라 그대로 둔다.
 * - 지금·앞으로 구간은 직무 정보로 새로 만든다. 웹 조사한 직무 로드맵이 있으면 그걸, 없으면 내장 지식 베이스를 쓴다.
 */
interface Source { skills: string[]; certs: string[]; projects: string[]; titles?: string[]; hiring: string; web: boolean; sources: string[] }

function sourceOf(job: string, web?: JobRoadmapResult | null): Source {
  if (web && web.mode === 'web' && (web.skills.length || web.projects.length)) {   // 내장 정보로 만든 결과면 아래 지식 베이스를 그대로 쓴다
    return { skills: web.skills, certs: web.certs, projects: web.projects, hiring: web.hiring, web: web.mode === 'web', sources: web.sources.map((s) => s.title) };
  }
  const k = findJob(job);
  if (k) return { skills: k.skills, certs: k.certs, projects: k.projects, titles: k.projectTitles, hiring: k.hiring, web: false, sources: [] };
  return {
    skills: [`${job} 핵심 역량`, '직무 관련 도구', '문서 · 발표'], certs: [], projects: [`${job} 관련 프로젝트`, '공모전 · 대외활동'],
    hiring: '', web: false, sources: [],
  };
}

/** '정보처리기사(우대)' → '정보처리기사', '컴퓨터활용능력' 처럼 칸에 넣을 짧은 이름 */
const short = (s: string, n = 16) => {
  const t = s.replace(/\(.*?\)/g, '').split(/[·,/]| 또는 /)[0].trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};
/** 프로젝트 문장 → 칸에 들어갈 제목. 첫 '→' 앞까지, 길면 낱말 경계에서 자르고 '…' (전체 문장은 상세에 남긴다) */
const projTitle = (s: string, n = 14) => {
  const t = s.replace(/\(.*?\)/g, '').split('→')[0].trim();
  if (t.length <= n) return t;
  const cut = t.lastIndexOf(' ', n);
  return `${t.slice(0, cut > 6 ? cut : n)}…`;
};
const pick = <T,>(a: T[], i: number, fb: T): T => a[i] ?? a[a.length - 1] ?? fb;

export interface GeneratedPlan { job: string; plan: RoadmapYear[]; details: Record<string, RoadmapDetail> }

export function buildSemesterPlan(job: string, base: RoadmapYear[], hireTerm: string, web?: JobRoadmapResult | null): GeneratedPlan {
  const s = sourceOf(job, web);
  const cert1 = s.certs[0] ? short(s.certs[0]) : '';
  const cert2 = s.certs[1] ? short(s.certs[1]) : '';
  const sk = (i: number) => short(pick(s.skills, i, `${job} 역량`), 18);
  const pjFull = (i: number) => pick(s.projects, i, `${job} 프로젝트`);
  const pj = (i: number) => s.titles?.[i] ?? projTitle(pjFull(i));
  const details: Record<string, RoadmapDetail> = {};
  const res = s.sources.length ? s.sources.slice(0, 2) : ['[예시] 직무 관련 강의', '[예시] 채용 공고 우대 사항'];

  const add = (title: string, d: Omit<RoadmapDetail, 'res'> & { res?: string[] }) => { details[title] = { res, ...d }; return title; };
  const it = (kind: RoadmapItem['kind'], title: string): RoadmapItem => ({ kind, title });

  // 지금·앞으로 6구간 (3학년 2학기 → 4학년 겨울방학)
  const now = {
    goal: `${job} 기초 갖추기`, skills: [sk(0), sk(1)],
    items: [
      it('study', add(`${sk(0)} 공부`, { skill: sk(0), why: `${job} 공고에서 가장 많이 요구하는 기본기예요`, result: '기초 과정 완주 · 학습 노트', period: '9월 ~ 12월', hours: '주 4시간', steps: [['1~2주', '강의 · 교재 고르기'], ['3~10주', '주차별 학습 · 실습'], ['11~12주', '배운 내용으로 작은 결과물 만들기']], next: '겨울방학 첫 프로젝트에서 바로 써요' })),
      ...(cert1 ? [it('cert', add(`${cert1} 준비`, { skill: cert1, why: `${job} 채용에서 자주 보는 자격이에요`, result: '과목별 1회독 · 기출 1회', period: '11월 ~ 12월', hours: '주 3시간', steps: [['1주', '시험 일정 · 범위 확인'], ['2~6주', '과목별 학습'], ['7~8주', '기출 풀이']], next: `겨울방학 ‘${cert1} 응시’로 이어져요` }))] : []),
      it('study', add(`${sk(1)} 익히기`, { skill: sk(1), why: '실무에서 바로 쓰는 도구 · 역량이에요', result: '연습 과제 3개', period: '10월 ~ 12월', hours: '주 2시간', steps: [['1주', '튜토리얼'], ['2~6주', '연습 과제'], ['7주', '정리']], next: '프로젝트 단계에서 함께 써요' })),
    ],
    months: [['11월', [`${sk(0)} 기초 마치기`, cert1 ? `${cert1} 1회독` : `${sk(1)} 튜토리얼`]], ['12월', [`${sk(1)} 연습 과제`, cert1 ? `${cert1} 기출 1회` : '학기 학습 정리']]] as [string, string[]][],
  };
  const winter3 = {
    goal: '첫 실전 결과물 만들기', skills: [sk(0), sk(2)],
    items: [
      it('proj', add(pj(0), { skill: sk(2), why: `${job}의 일을 직접 해 보는 첫 결과물이에요: ${pjFull(0)}`, result: '포트폴리오 1건', period: '1월 ~ 2월', hours: '주 6시간', steps: [['1주', '주제 · 목표 정하기'], ['2~6주', '만들기 · 기록'], ['7~8주', '결과 정리 · 공유']], next: '포트폴리오 첫 번째 사례가 돼요' })),
      ...(cert1 ? [it('cert', add(`${cert1} 응시`, { skill: cert1, why: '준비한 내용을 자격으로 남겨요', result: `${cert1} 합격`, period: '시행처 일정 확인', hours: '시험 전 2주 집중', steps: [['4주 전', '원서 접수'], ['2주 전', '기출 3회'], ['시험 주', '오답 정리']], next: '지원 서류의 자격 칸을 채워요' }))] : []),
      it('lang', 'TOEIC 850'),
    ],
    months: [['1월', [`${pj(0)} 시작`, 'TOEIC 응시']], ['2월', [cert1 ? `${cert1} 응시` : `${pj(0)} 마무리`, '결과 정리']]] as [string, string[]][],
  };
  const spring4 = {
    goal: '직무 경험 증명하기', skills: [sk(2), sk(3)],
    items: [
      it('proj', add(pj(1), { skill: sk(3), why: `공고의 우대 사항과 닮은 경험을 만들어요: ${pjFull(1)}`, result: '결과물 · 성과 숫자', period: '3월 ~ 6월', hours: '주 6시간', steps: [['3월', '팀 · 주제 정하기'], ['4~5월', '진행 · 중간 점검'], ['6월', '결과 정리 · 발표']], next: '여름 인턴 지원서의 핵심 경험이 돼요' })),
      it('study', add(`${sk(3)} 심화`, { skill: sk(3), why: '기초 다음 단계로 실무 수준을 갖춰요', result: '심화 과제 1개', period: '3월 ~ 6월', hours: '주 3시간', steps: [['1~4주', '심화 학습'], ['5~12주', '과제 적용']], next: '인턴 면접에서 근거가 돼요' })),
      ...(cert2 ? [it('cert', add(cert2, { skill: cert2, why: `${job}에서 우대하는 자격이에요`, result: `${cert2} 취득`, period: '시행처 일정 확인', hours: '주 3시간', steps: [['시작', '범위 확인'], ['중간', '학습'], ['마무리', '응시']], next: '서류 가산점이 돼요' }))] : []),
    ],
    months: [['3~4월', [`${pj(1)} 시작`, `${sk(3)} 심화 학습`]], ['5~6월', [`${pj(1)} 결과 정리`, '인턴 공고 확인']]] as [string, string[]][],
  };
  const summer4 = {
    goal: '현업 경험 쌓기', skills: ['실무 경험'],
    items: [
      it('intern', add(`${job} 인턴`, { skill: '실무 경험', why: '현업 경험은 서류 · 면접에서 가장 강한 근거예요', result: '인턴 · 현장실습 6~8주', period: '7월 ~ 8월', hours: '풀타임', steps: [['4월', '이력서 · 포트폴리오 정리'], ['5월', '10곳 이상 지원'], ['7~8월', '근무 · 성과 기록']], next: '4학년 2학기 서류 준비로 이어져요' })),
      it('proj', add('포트폴리오 완성', { skill: '포트폴리오', why: '경험을 직무 언어로 정리해 둬요', result: '포트폴리오 2~3건', period: '8월', hours: '주 5시간', steps: [['1주', '사례 고르기'], ['2~3주', '문제 → 행동 → 결과로 정리'], ['4주', '피드백 받기']], next: '지원 서류에 그대로 써요' })),
    ],
    months: [['7~8월', [`${job} 인턴 · 현장실습`, '포트폴리오 2~3건 정리']]] as [string, string[]][],
  };
  const fall4 = {
    goal: '서류 · 면접 준비', skills: ['자소서', '면접'],
    items: [
      it('goal', '목표 기업 정리'),
      it('goal', '자소서 · 면접 스터디'),
      ...(s.projects[2] ? [it('proj', add(pj(2), { skill: sk(4), why: `지원 직전 경험을 하나 더 채워요: ${pjFull(2)}`, result: '결과물 1건', period: '9월 ~ 11월', hours: '주 4시간', steps: [['시작', '주제 정하기'], ['중간', '진행'], ['마무리', '정리']], next: '면접 답변 소재가 돼요' }))] : []),
    ],
    months: [['9~10월', ['목표 기업 10곳 정리', '자소서 초안 3개']], ['11~12월', [`${job} 직무 면접 스터디`, '포트폴리오 피드백']]] as [string, string[]][],
  };
  const winter4 = {
    goal: `${hireTerm} 지원`, skills: ['최종 목표'],
    items: [it('goal', add(`${hireTerm} 지원`, { skill: '지원', why: s.hiring || `${job} 채용 일정에 맞춰 지원해요`, result: '서류 · 면접 진행', period: '1월 ~ 2월', hours: '-', steps: [['1월', '공고 확인 · 지원'], ['2월', '면접 대비']], next: '최종 목표예요' }))],
    months: [['1~2월', ['채용 일정 확인 · 지원', '최종 면접 대비']]] as [string, string[]][],
  };
  const fresh = [now, winter3, spring4, summer4, fall4, winter4];

  // 바탕 계획에서 지나간 칸은 두고, 나머지 칸을 순서대로 새로 채운다
  let i = 0;
  const plan = base.map((y) => ({
    year: y.year,
    cells: y.cells.map((c) => {
      if (c.st === 'done') return c;
      const f = fresh[Math.min(i++, fresh.length - 1)];
      return { st: c.st, goal: f.goal, skills: f.skills, items: f.items, months: f.months };
    }),
  }));
  return { job, plan, details };
}

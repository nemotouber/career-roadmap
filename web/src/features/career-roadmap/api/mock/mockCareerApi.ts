import type { CareerApi } from '../CareerApi';
import type { Activity, Assessment, ChatReply, ImportedActivity, Profile, Roadmap } from '../../model/types';
import { KIND, TERMS } from '../../model/options';
import { load, loadRaw, save } from '../session';
import { buildSemesterPlan, type GeneratedPlan } from '../../knowledge/semesterPlan';
import type { AnalysisResult, JobRoadmapResult } from '../../model/analysis';
import { analysisHttp } from '../analysisApi';
import { normJobName } from '../../knowledge/jobs';
import { traitAssessment } from '../../knowledge/competency';
import { ruleTraits } from '@/server/rules';
import {
  ACTS, CHAT_EX, COMPS, DEFAULT_DONE, DEFAULT_PROFILE, DEFAULT_SELECTED, DETAIL, GENERIC_DETAIL,
  GOAL_REPLIES, IMPORT_EX, PLAN, RECS, SRC,
} from './data';

const K = { profile: 'cr.profile', acts: 'cr.acts', rm: 'cr.roadmap', plan: 'cr.plan', jobRm: 'cr.jobRoadmaps', analysis: 'cr.analysis' };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const GUESS = (t: string) =>
  /공모전|대회/.test(t) ? '공모전' : /인턴/.test(t) ? '인턴십' : /프로젝트|팀플/.test(t) ? '프로젝트'
  : /학회|동아리|학생회/.test(t) ? '교내 활동' : /수상|상을|상 받/.test(t) ? '수상' : '대외활동';
const shortCert = (n: string) => n.replace('컴퓨터활용능력', '컴활');
const shortIndustry = (i: string) => i.split(' · ')[0];

const acts = () => loadRaw<Activity[]>(K.acts, ACTS);
/** 목표 직무로 다시 채운 학기 계획. 없으면 시안의 예시 계획(PLAN, 브랜드 마케터) */
const savedPlan = () => loadRaw<GeneratedPlan | null>(K.plan, null);
const analysis = () => loadRaw<AnalysisResult | null>(K.analysis, null);
/** 받아 둔 직무 로드맵 중 이 직무 것 (표기가 조금 달라도 같은 직무로 본다) */
const jobRmOf = (job: string) => {
  const all = loadRaw<Record<string, JobRoadmapResult>>(K.jobRm, {});
  return all[job] ?? Object.entries(all).find(([k]) => normJobName(k) === normJobName(job))?.[1];
};
/** 활동 관리 기록 → 분석에 넣을 글 */
export const activitiesText = (list: Activity[]) => list.map((a) => [
  `[${a.type}] ${a.title.replace(/^\[예시\]\s*/, '')} (${a.period}) — 역할: ${a.role}`,
  a.skills.length ? `쓴 역량: ${a.skills.join(', ')}` : '',
  a.star.s && `상황: ${a.star.s}`, a.star.t && `과제: ${a.star.t}`, a.star.a && `행동: ${a.star.a}`, a.star.r && `결과: ${a.star.r}`,
].filter(Boolean).join('\n')).join('\n\n');
const rmState = () => loadRaw<{ selected: string; doneItems: Record<string, boolean> }>(K.rm, { selected: DEFAULT_SELECTED, doneItems: DEFAULT_DONE });

export const mockCareerApi: CareerApi = {
  async getProfile() { return load<Profile>(K.profile, DEFAULT_PROFILE); },

  async saveProfile(patch) {
    const next = { ...load<Profile>(K.profile, DEFAULT_PROFILE), ...patch };
    save(K.profile, next);
    if (patch.importedActs) {            // 가져온 활동은 활동 관리에도 쌓는다 (같은 제목은 건너뜀)
      const list = acts();
      for (const a of patch.importedActs) {
        if (!list.some((x) => x.title === a.title)) {
          list.push({ type: a.type, title: a.title, period: a.period, role: '역할 미입력', skills: a.skills, star: { s: '', t: '', a: '', r: a.result } });
        }
      }
      save(K.acts, list);
    }
    return next;
  },

  async getProfileRows() {
    const p = load<Profile>(K.profile, DEFAULT_PROFILE);
    const spec = [
      p.noGpa ? '' : p.gpa && `학점 ${p.gpa}`, ...p.certs.map((c) => shortCert(c.name)), ...p.langs.map((l) => `${l.test} ${l.score}`),
    ].filter(Boolean).join(' · ');
    const extra = [p.graduation, p.company, p.region, p.budget, p.altJob].filter(Boolean).join(' · ');
    const inds = p.industries.map(shortIndustry).join('/');
    return [
      { label: '기본 정보', value: `${p.school} · ${p.major} · ${p.grade}`, target: 'onboarding' as const },
      { label: '희망 진로', value: `${p.undecided ? '아직 정하지 않았어요' : p.goalJob}${inds ? ' · ' + inds : ''}`, target: 'onboarding' as const },
      { label: '보유 스펙', value: spec || '입력 전', target: 'onboarding' as const },
      { label: '활동 경험', value: `${acts().length}개`, target: 'activities' as const },
      { label: '학습 조건', value: `주 ${p.hours} · ${p.timing}`, target: 'onboarding' as const },
      { label: '추가 정보', value: extra || '선택 입력', target: 'onboarding' as const },
    ];
  },

  /* ── AI (지금은 정해진 예시 응답) ── */
  async chat(req): Promise<ChatReply> {
    if (req.scope === 'onboarding') {
      if (req.step === 4) {
        const item = CHAT_EX[req.text] ?? {
          type: GUESS(req.text), title: req.text.length > 24 ? req.text.slice(0, 24) + '…' : req.text,
          period: '기간 확인 필요', result: '채팅으로 정리됨', skills: [],
        };
        return { text: `‘${item.type}’ 활동으로 정리했어요. 언제 했던 활동인지 알려 주면 기간도 채워 둘게요.`, activity: item };
      }
      return { text: '입력한 정보는 학기별 로드맵을 짜는 데만 쓰이고, 목표 · 프로필 화면에서 언제든 바꿀 수 있어요.' };
    }
    if (req.scope === 'goal') {
      // '내 경험에 맞는 직무'는 경험 분석을 했으면 그 결과(같은 직무 이름·적합도)로 답한다
      const an = analysis();
      if (an && (req.key === undefined || req.key === 'fit')) {
        return {
          text: '경험 분석 결과에서 우선순위가 높은 직무예요. 자세한 근거는 ‘경험 분석 · 직무 추천’에서 볼 수 있어요.',
          recs: an.jobs.slice(0, 3).map((j) => ({ job: j.job, match: j.match, why: j.why })),
        };
      }
      if (req.key === undefined) return { text: '말씀해 주신 내용과 프로필을 함께 보고 찾아봤어요.', recs: RECS.fit };
      return { text: GOAL_REPLIES[req.key], recs: req.key ? RECS[req.key] : undefined };
    }
    // activity (STAR · 기본 정보 정리)
    if (req.mode === 'info') return { text: (req.keep ? '' : `‘${req.label}’ 적어 뒀어요. `) + (req.next ?? '') };
    return { text: `‘${req.label}’${req.keep ? '은 그대로 둘게요.' : '에 정리했어요.'}${req.next ? ' ' + req.next : ' STAR 정리가 끝났어요. 확인하고 저장해 주세요.'}` };
  },

  async importActivities({ source }): Promise<ImportedActivity[]> {
    await wait(1400);                     // 읽고 정리하는 시간 흉내
    const s = SRC[source];
    return s.items.map((it) => ({ ...it, src: s.label + '에서' }));
  },

  async importActivityDraft() { await wait(300); return structuredClone(IMPORT_EX); },

  async getAssessment(): Promise<Assessment> {
    const p = load<Profile>(K.profile, DEFAULT_PROFILE);
    const rm = await this.getRoadmap();
    let position = '', stage = '기초 역량 단계';
    rm.plan.forEach((y) => y.cells.forEach((c, i) => { if (c.st === 'now') position = `${y.year} ${TERMS[i]}`; }));
    const lang = p.langs[0];
    // 역량 = 경험 분석과 같은 10가지 특성. 분석 결과가 없으면 활동 관리 기록으로 규칙 기반 계산
    const an = analysis();
    const list = acts();
    const traits = an?.traits
      ?? (list.length ? ruleTraits({ texts: [{ name: '활동 관리', text: activitiesText(list), kakao: false }], pdfs: [], skipped: [] }) : null);
    const t = traits && traitAssessment(p.goalJob, traits);
    const basis = !t ? '예시 데이터 — 목표 직무 정보가 없어요'
      : an ? `경험 분석(${an.mode === 'ai' ? 'AI' : '규칙'}) 기준` : '활동 관리 기록 기준 · 경험 분석을 하면 더 정확해요';
    // 준비도 = 목표 직무 특성 충족도 60% + 학기별 로드맵 진행률 40% (특성만 보면 키워드 수에 따라 지나치게 높게 나온다)
    let items = 0, doneN = 0;
    rm.plan.forEach((y) => y.cells.forEach((c) => c.items.forEach((it) => { items++; if (rm.doneItems[it.title] ?? c.st === 'done') doneN++; })));
    const overall = t ? Math.round(0.6 * t.overall + 0.4 * (items ? (100 * doneN) / items : 0)) : 42;
    if (t) stage = overall >= 70 ? '지원 준비 단계' : overall >= 45 ? '실전 경험 단계' : '기초 역량 단계';
    return {
      overall, position, stage, basis,
      specs: [
        { k: '학점', v: p.noGpa ? '-' : p.gpa || '-' }, { k: '자격증', v: `${p.certs.length}개` },
        { k: lang ? lang.test : '어학', v: lang ? lang.score : '-' }, { k: '활동', v: `${acts().length}개` },
      ],
      comps: t?.comps ?? COMPS, strengths: t?.strengths ?? COMPS.filter((c) => c.cur >= c.target).map((c) => c.name),
    };
  },

  /* ── 경험 분석 · 직무 로드맵 (서버 /api 호출, 결과는 탭에 저장) ── */
  getAnalysisMeta: () => analysisHttp.meta(),
  async analyzeExperience(req) {
    const r = await analysisHttp.analyze({ ...req, activities: req.withActivities ? activitiesText(acts()) : undefined });
    save(K.analysis, r);
    return r;
  },
  async getLastAnalysis() { return analysis(); },
  async getJobRoadmap(job, opts) {
    const r = await analysisHttp.jobRoadmap(job, analysis()?.traits, opts?.refresh);
    save(K.jobRm, { ...loadRaw<Record<string, JobRoadmapResult>>(K.jobRm, {}), [job]: r });
    // 목표 직무를 웹 조사했고 학기별 로드맵이 이 목표로 채워져 있으면, 조사 결과로 다시 채운다 (두 로드맵이 같은 정보를 쓰게)
    const p = load<Profile>(K.profile, DEFAULT_PROFILE);
    const filledFor = savedPlan()?.job ?? DEFAULT_PROFILE.goalJob;
    if (r.mode === 'web' && normJobName(job) === normJobName(p.goalJob) && filledFor === p.goalJob) {
      save(K.plan, buildSemesterPlan(p.goalJob, PLAN, p.timing, r));
    }
    return r;
  },

  /* ── 로드맵 ── */
  async getRoadmap(): Promise<Roadmap> {
    const p = load<Profile>(K.profile, DEFAULT_PROFILE);
    const st = rmState();
    const g = savedPlan();
    return {
      goal: p.goalJob, hireTerm: p.timing, selected: st.selected, plan: g?.plan ?? PLAN, doneItems: st.doneItems,
      filledFor: g?.job ?? DEFAULT_PROFILE.goalJob,
    };
  },
  async getRoadmapItem(title, kind) { return savedPlan()?.details[title] ?? DETAIL[title] ?? GENERIC_DETAIL(title, KIND[kind]); },
  async setRoadmapSelected(key) { save(K.rm, { ...rmState(), selected: key }); },
  async setItemDone(title, done) { const st = rmState(); save(K.rm, { ...st, doneItems: { ...st.doneItems, [title]: done } }); },
  /** 목표 직무로 지금·앞으로 학기를 다시 채운다 (직무 로드맵을 웹 조사해 둔 직무면 그 결과를 쓴다) */
  async markRoadmapFilled() {
    const p = load<Profile>(K.profile, DEFAULT_PROFILE);
    const web = jobRmOf(p.goalJob);
    if (p.goalJob === DEFAULT_PROFILE.goalJob && !web) save(K.plan, null);           // 시안의 원래 목표로 돌아오면 원래 예시 계획
    else save(K.plan, buildSemesterPlan(p.goalJob, PLAN, p.timing, web));
    save(K.rm, { ...rmState(), selected: DEFAULT_SELECTED });
    save(K.profile, { ...p, baselineJob: p.goalJob });
  },

  /* ── 활동 ── */
  async listActivities() { return acts(); },
  async saveActivities(list) { save(K.acts, list); },
};

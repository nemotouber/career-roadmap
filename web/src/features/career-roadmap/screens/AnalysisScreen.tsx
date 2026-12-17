'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AppShell, Overlay } from '../components/AppShell';
import { careerApi } from '../api';
import { analysisApi, type Meta } from '../api/analysisApi';
import { SAMPLE_EXPERIENCE } from '../knowledge/sample';
import type { AnalysisResult, JobMatch, JobRoadmapResult, Priority } from '../model/analysis';
import { Button } from '@/shared/ui/Button';
import { Card, CardHead } from '@/shared/ui/Card';
import { Chip } from '@/shared/ui/Chip';
import { Field, Input, Textarea } from '@/shared/ui/Field';
import { ProgressBar } from '@/shared/ui/ProgressBar';

const ACCEPT = '.txt,.md,.csv,.tsv,.json,.log,.pdf';
const PRIORITY: Record<Priority, { t: string; d: string; tone: '' | 'n' | 'hot' | 'line' }> = {
  1: { t: '1순위 · 바로 도전', d: '지금 경험으로 지원서를 쓸 수 있어요', tone: 'hot' },
  2: { t: '2순위 · 준비 후 도전', d: '몇 달 채우면 도전할 수 있어요', tone: '' },
  3: { t: '3순위 · 탐색', d: '성향은 맞지만 경험이 더 필요해요', tone: 'line' },
};
const over = (t: string, s?: CSSProperties) => <div className="cr-over" style={s}>{t}</div>;
const small: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: 'var(--neutral-700)' };
const strong: CSSProperties = { fontSize: 14, fontWeight: 800, color: 'var(--neutral-900)' };
const fmtDate = (s: string) => new Date(s).toLocaleDateString('ko-KR');

export function AnalysisScreen() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState('');
  const [myName, setMyName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [goal, setGoal] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    analysisApi.getMeta().then(setMeta).catch(() => setMeta({ ai: false, model: '', effort: '' }));
    setResult(analysisApi.last());
    careerApi.getProfile().then((p) => setGoal(p.goalJob));
  }, []);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f);
    setFiles(next);
  };
  const run = async (rule = false) => {
    setBusy(true); setError('');
    try { setResult(await analysisApi.analyze({ files, text, myName, rule })); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  /** 목표를 바꾸면 학기별 로드맵도 이 직무로 바로 다시 채운다 */
  const chooseGoal = async (job: string) => {
    await careerApi.saveProfile({ goalJob: job, undecided: false });
    await careerApi.markRoadmapFilled();
    setGoal(job);
  };

  const canRun = !busy && (files.length > 0 || text.trim().length > 0);
  const modeLabel = !meta ? '' : meta.ai ? `AI 분석 · ${meta.model} · effort ${meta.effort}` : '규칙 기반 (API 키 없음)';

  return (
    <AppShell active="/analysis" defaultOpen goal={goal || undefined} mainStyle={{ overflowY: 'auto' }}
      overlay={open && result && <RoadmapDrawer job={open} result={result} goal={goal} onGoal={chooseGoal} onClose={() => setOpen(null)} />}>
      <div className="view active cr-view" style={{ maxWidth: 920, gap: 14 }}>
        <div className="cr-head">
          <div className="view-head" style={{ margin: 0 }}><h1>경험 분석 · 직무 추천</h1></div>
          {modeLabel && <Chip tone={meta?.ai ? '' : 'n'}>{modeLabel}</Chip>}
        </div>

        {/* 1. 올리기 */}
        <Card label="내 경험 올리기" style={{ gap: 12 }}>
          <CardHead title="내 경험 올리기" />
          <p style={{ ...small, margin: 0 }}>
            활동 기록·자기소개서·포트폴리오·팀 프로젝트 카톡 대화처럼 내가 한 일이 담긴 자료를 올리면, 특성을 뽑아 맞는 직업과 직무를 우선순위로 추천해요.
          </p>
          <div
            role="button" tabIndex={0} aria-label="파일 고르기 또는 끌어 놓기"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click(); }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
            style={{ padding: '18px 14px', borderRadius: 'var(--radius-sm)', border: '1.5px dashed var(--blue-300)', background: 'var(--blue-50)', textAlign: 'center', cursor: 'pointer' }}>
            <div style={strong}>파일을 끌어 놓거나 눌러서 고르기</div>
            <div style={{ ...small, marginTop: 4 }}>txt · md · csv · json · pdf (파일당 10MB, 10개까지) · 카카오톡 &lsquo;대화 내보내기&rsquo; 파일 그대로 가능</div>
            <input ref={fileRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          </div>
          {files.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {files.map((f) => (
                <span key={f.name + f.size} className="cr-chip line" style={{ gap: 6 }}>
                  {f.name} <span style={{ opacity: 0.6 }}>{Math.max(1, Math.round(f.size / 1024))}KB</span>
                  <button type="button" aria-label={`${f.name} 빼기`} onClick={() => setFiles(files.filter((x) => x !== f))}
                    style={{ border: 0, background: 'none', cursor: 'pointer', color: 'inherit', padding: 0 }}>✕</button>
                </span>
              ))}
            </div>
          )}
          <Field label="직접 적기 (선택)">
            <Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="예) 학회에서 식당 이용 데이터를 분석해 대기 시간을 20% 줄이는 제안을 했어요…" />
          </Field>
          <Field label="카톡 대화 속 내 이름 (선택)">
            <Input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="대화 로그를 올렸다면 내 이름을 적어 주세요. 내 메시지만 근거로 써요" />
          </Field>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Button variant="outline" onClick={() => setText(SAMPLE_EXPERIENCE)}>예시로 채우기</Button>
            <span style={{ flex: 1 }} />
            {meta?.ai && <Button variant="outline" disabled={!canRun} onClick={() => run(true)}>규칙으로만 빠르게</Button>}
            <Button disabled={!canRun} onClick={() => run(false)}>{busy ? '분석 중…' : '✦ 분석하기'}</Button>
          </div>
          {busy && meta?.ai && <div style={small}>Claude가 자료를 읽고 있어요. 자료 양에 따라 1~2분 걸려요.</div>}
          {error && <div className="cr-banner" role="alert" style={{ padding: '10px 12px' }}><span style={{ ...strong, fontSize: 13 }}>{error}</span></div>}
        </Card>

        {result && <Results result={result} goal={goal} onOpen={setOpen} onGoal={chooseGoal} />}
      </div>
    </AppShell>
  );
}

function Results({ result, goal, onOpen, onGoal }: {
  result: AnalysisResult; goal: string; onOpen: (job: string) => void; onGoal: (job: string) => void;
}) {
  const traits = [...result.traits].sort((a, b) => b.score - a.score);
  return (
    <>
      <Card label="분석 요약" style={{ gap: 10 }}>
        <CardHead title="분석 요약">
          <Chip tone="n">{result.mode === 'ai' ? `AI · ${result.model ?? ''}` : '규칙 기반'}</Chip>
        </CardHead>
        <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.6, color: 'var(--neutral-900)' }}>{result.summary}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {result.sources.map((s) => <Chip key={s.name} tone="line">{s.name}{s.chars ? ` · ${s.chars.toLocaleString()}자` : ''}{s.note ? ` · ${s.note}` : ''}</Chip>)}
          <Chip tone="n">{fmtDate(result.createdAt)} 분석</Chip>
        </div>
        {result.warnings.length > 0 && (
          <ul style={{ margin: 0, paddingLeft: 18, ...small }}>{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        )}
      </Card>

      <Card label="내 특성" style={{ gap: 4 }}>
        <CardHead title="내 특성 10가지" style={{ marginBottom: 6 }}><span style={small}>점수 0~5 · 근거 인용 포함</span></CardHead>
        {traits.map((t) => (
          <details key={t.id} style={{ borderTop: '1px solid var(--border)', padding: '10px 0' }}>
            <summary style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', listStyle: 'none' }}>
              <span style={{ ...strong, width: 120, flexShrink: 0 }}>{t.name}</span>
              <ProgressBar pct={t.score * 20} thin label={`${t.name} ${t.score}점`} style={{ flex: 1 }} />
              <span style={{ ...strong, width: 34, textAlign: 'right' }}>{t.score}</span>
            </summary>
            <div style={{ padding: '8px 0 0 132px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={small}>{t.summary}</div>
              {t.evidence.map((e, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <Chip tone={e.verified ? 'n' : 'line'} style={{ flexShrink: 0 }}>{e.verified ? '✓ 원문 확인' : '확인 안 됨'}</Chip>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--neutral-900)' }}>&ldquo;{e.quote}&rdquo; <span style={{ opacity: 0.55 }}>— {e.source}</span></span>
                </div>
              ))}
            </div>
          </details>
        ))}
      </Card>

      <Card label="추천 직업군" style={{ gap: 10 }}>
        <CardHead title="추천 직업" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
          {result.families.slice(0, 3).map((f, i) => (
            <div key={f.family} style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: i === 0 ? 'var(--blue-50)' : 'var(--surface)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={strong}>{f.family}</span><Chip>{f.match}%</Chip></div>
              <div style={{ ...small, marginTop: 4 }}>{f.why}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card label="직무 우선 추천" style={{ gap: 10 }}>
        <CardHead title="직무 우선 추천"><span style={small}>직무를 누르면 직무별 로드맵</span></CardHead>
        {([1, 2, 3] as Priority[]).map((p) => {
          const list = result.jobs.filter((j) => j.priority === p);
          if (!list.length) return null;
          return (
            <div key={p} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Chip tone={PRIORITY[p].tone}>{PRIORITY[p].t}</Chip><span style={small}>{PRIORITY[p].d}</span></div>
              {list.map((j) => <JobRow key={j.job} j={j} goal={goal} onOpen={onOpen} onGoal={onGoal} />)}
            </div>
          );
        })}
      </Card>
    </>
  );
}

function JobRow({ j, goal, onOpen, onGoal }: { j: JobMatch; goal: string; onOpen: (job: string) => void; onGoal: (job: string) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--border)', background: 'var(--surface)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--neutral-900)' }}>{j.job}</span>
          <Chip tone="n">{j.family}</Chip><Chip>적합도 {j.match}%</Chip>
        </div>
        <div style={{ ...small, marginTop: 4 }}>{j.why}</div>
        {j.gaps.length > 0 && <div style={{ ...small, marginTop: 4, opacity: 0.85 }}>채울 것: {j.gaps.join(' · ')}</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
        <button type="button" className="cr-opt" onClick={() => onOpen(j.job)}>직무 로드맵</button>
        <button type="button" className="cr-opt" aria-pressed={goal === j.job} onClick={() => { if (goal !== j.job) onGoal(j.job); }}>
          {goal === j.job ? '✓ 현재 목표' : '목표로 설정'}
        </button>
      </div>
    </div>
  );
}

function RoadmapDrawer({ job, result, goal, onGoal, onClose }: {
  job: string; result: AnalysisResult; goal: string; onGoal: (job: string) => void; onClose: () => void;
}) {
  const [rm, setRm] = useState<JobRoadmapResult | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const mine = Object.fromEntries(result.traits.map((t) => [t.id, t.score])) as Record<string, number>;

  const load = (refresh = false) => {
    setLoading(true); setErr('');
    analysisApi.getJobRoadmap(job, result.traits, refresh)
      .then(setRm).catch((e) => setErr(e instanceof Error ? e.message : String(e))).finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [job]);

  return (
    <Overlay>
      <div className="cr-scrim" onClick={onClose} />
      <aside className="cr-drawer" role="dialog" aria-modal="true" aria-label={`${job} 직무 로드맵`} style={{ overflowY: 'auto', width: 'min(560px, 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <Chip>직무 로드맵</Chip>
              {rm && <Chip tone="n">{rm.family}</Chip>}
              {rm && <Chip tone={rm.mode === 'web' ? 'hot' : 'line'}>{rm.mode === 'web' ? `웹 조사 · ${fmtDate(rm.fetchedAt)}` : '내장 정보'}</Chip>}
            </div>
            <h2 style={{ margin: '10px 0 0', fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--neutral-900)' }}>{job}</h2>
          </div>
          <button type="button" className="cr-icon-btn" aria-label="닫기" onClick={onClose}>✕</button>
        </div>

        {loading && <div style={small}>&lsquo;{job}&rsquo; 정보를 모으는 중이에요. 웹 조사는 직무마다 처음 한 번 1~3분 걸리고, 그다음부터는 저장된 결과를 바로 보여 줘요.</div>}
        {err && <div className="cr-banner" role="alert" style={{ padding: '10px 12px' }}><span style={{ ...strong, fontSize: 13 }}>{err}</span></div>}

        {rm && !loading && (
          <>
            <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--blue-50)' }}>
              {over('하는 일')}<div style={{ ...strong, fontSize: 13.5, marginTop: 4, lineHeight: 1.55 }}>{rm.overview}</div>
            </div>

            {rm.traits.length > 0 && (
              <div>
                {over('이 직무의 특성 · 필요 수준과 내 점수')}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  {rm.traits.map((t) => (
                    <div key={t.id}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ ...strong, fontSize: 13, width: 110, flexShrink: 0 }}>{t.name}</span>
                        <ProgressBar pct={(mine[t.id] ?? 0) * 20} mark={t.level * 20} thin label={`${t.name} 내 점수 ${mine[t.id] ?? 0}, 필요 ${t.level}`} style={{ flex: 1 }} />
                        <span style={{ ...small, width: 64, textAlign: 'right' }}>{mine[t.id] ?? 0} / {t.level}</span>
                      </div>
                      <div style={{ ...small, fontSize: 12, marginTop: 2, paddingLeft: 118 }}>{t.why}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rm.personal.length > 0 && (
              <div>{over('나에게 맞춘 보완점')}<ul style={{ margin: '6px 0 0', paddingLeft: 18, ...small, color: 'var(--neutral-900)' }}>{rm.personal.map((p) => <li key={p}>{p}</li>)}</ul></div>
            )}

            {rm.stages.length > 0 && (
              <div>
                {over('단계별 로드맵')}
                <ol style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {rm.stages.map((s) => (
                    <li key={s.stage} style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><span style={{ ...strong, fontSize: 13.5 }}>{s.stage}</span><Chip tone="n">{s.period}</Chip></div>
                      <div style={{ ...small, marginTop: 4 }}>{s.goal}</div>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5, fontWeight: 600, color: 'var(--neutral-900)' }}>{s.actions.map((a) => <li key={a}>{a}</li>)}</ul>
                      <div style={{ ...small, marginTop: 6 }}>→ 결과물: {s.output}</div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {rm.skills.length > 0 && <div>{over('핵심 기술·도구')}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{rm.skills.map((s) => <Chip key={s} tone="line">{s}</Chip>)}</div></div>}
            {rm.certs.length > 0 && <div>{over('자격증')}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{rm.certs.map((s) => <Chip key={s} tone="n">{s}</Chip>)}</div></div>}
            {rm.projects.length > 0 && <div>{over('해 볼 만한 경험')}<ul style={{ margin: '6px 0 0', paddingLeft: 18, ...small, color: 'var(--neutral-900)' }}>{rm.projects.map((p) => <li key={p}>{p}</li>)}</ul></div>}
            {rm.hiring && <div>{over('채용 방식')}<div style={{ ...small, marginTop: 4 }}>{rm.hiring}</div></div>}

            {rm.sources.length > 0 && (
              <div>{over('출처 (웹 조사)')}
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12, fontWeight: 600 }}>
                  {rm.sources.map((s) => <li key={s.url}><a className="cr-link" href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>)}
                </ul>
              </div>
            )}
            {rm.warnings.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, ...small }}>{rm.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          </>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
          <Button variant="outline" disabled={loading} onClick={() => load(true)} style={{ flex: 1, justifyContent: 'center' }}>웹에서 다시 조사</Button>
          <Button disabled={goal === job} onClick={() => onGoal(job)} style={{ flex: 1, justifyContent: 'center' }}>{goal === job ? '✓ 현재 목표' : '목표로 설정'}</Button>
        </div>
      </aside>
    </Overlay>
  );
}

'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { Overlay } from './AppShell';
import { careerApi } from '../api';
import { normJobName } from '../knowledge/jobs';
import type { JobRoadmapResult, TraitScore } from '../model/analysis';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { ProgressBar } from '@/shared/ui/ProgressBar';

const over = (t: string, s?: CSSProperties) => <div className="cr-over" style={s}>{t}</div>;
const small: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: 'var(--neutral-700)' };
const strong: CSSProperties = { fontSize: 14, fontWeight: 800, color: 'var(--neutral-900)' };
const fmtDate = (s: string) => new Date(s).toLocaleDateString('ko-KR');

/** 직무별 단계 로드맵. 경험 분석 화면과 학기별 로드맵 화면이 같이 쓴다 */
export function JobRoadmapDrawer({ job, traits, goal, onGoal, onClose }: {
  job: string; traits?: TraitScore[]; goal: string; onGoal?: (job: string) => void; onClose: () => void;
}) {
  const [rm, setRm] = useState<JobRoadmapResult | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const mine = Object.fromEntries((traits ?? []).map((t) => [t.id, t.score])) as Record<string, number>;
  const isGoal = normJobName(job) === normJobName(goal);

  const load = (refresh = false) => {
    setLoading(true); setErr('');
    careerApi.getJobRoadmap(job, { refresh })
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

            {isGoal && (
              <div className="cr-banner" style={{ padding: '10px 12px' }}>
                <span style={{ ...small, color: 'var(--neutral-900)' }}>
                  {rm.mode === 'web'
                    ? '현재 목표 직무예요. 학기별 로드맵의 지금 · 앞으로 학기를 이 조사 결과로 채웠어요.'
                    : '현재 목표 직무예요. 학기별 로드맵은 이 직무의 내장 정보로 채워져 있어요. ‘웹에서 다시 조사’하면 조사 결과로 다시 채워요.'}
                </span>
              </div>
            )}

            {rm.traits.length > 0 && (
              <div>
                {over('이 직무의 특성 · 필요 수준과 내 점수')}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  {rm.traits.map((t) => (
                    <div key={t.id}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ ...strong, fontSize: 13, width: 110, flexShrink: 0 }}>{t.name}</span>
                        <ProgressBar pct={(mine[t.id] ?? 0) * 20} mark={t.level * 20} thin label={`${t.name} 내 점수 ${mine[t.id] ?? 0}, 필요 ${t.level}`} style={{ flex: 1 }} />
                        <span style={{ ...small, width: 64, textAlign: 'right' }}>{traits ? `${mine[t.id] ?? 0} / ${t.level}` : `필요 ${t.level}`}</span>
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
          {onGoal && <Button disabled={isGoal} onClick={() => onGoal(job)} style={{ flex: 1, justifyContent: 'center' }}>{isGoal ? '✓ 현재 목표' : '목표로 설정'}</Button>}
        </div>
      </aside>
    </Overlay>
  );
}

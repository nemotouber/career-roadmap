import { NextResponse } from 'next/server';
import { explain } from '@/server/claude';
import { getJobRoadmap } from '@/server/jobRoadmap';
import { TRAIT_IDS, type TraitId } from '@/features/career-roadmap/model/analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** { job, refresh?, traits?: {id, score}[] } → 직무별 로드맵 (웹 조사 결과는 직무별로 캐시) */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { job?: unknown; refresh?: unknown; traits?: unknown } | null;
  if (!body || typeof body.job !== 'string') return NextResponse.json({ error: '직무 이름이 필요해요.' }, { status: 400 });
  const mine: Partial<Record<TraitId, number>> = {};
  if (Array.isArray(body.traits)) {
    for (const t of body.traits as { id?: unknown; score?: unknown }[]) {
      if (TRAIT_IDS.includes(t?.id as TraitId) && typeof t.score === 'number') mine[t.id as TraitId] = t.score;
    }
  }
  try {
    return NextResponse.json(await getJobRoadmap(body.job, { refresh: body.refresh === true, mine: Object.keys(mine).length ? mine : undefined }));
  } catch (e) {
    return NextResponse.json({ error: explain(e) }, { status: 502 });
  }
}

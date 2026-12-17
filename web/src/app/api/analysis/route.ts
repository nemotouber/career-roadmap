import { NextResponse } from 'next/server';
import { aiAnalyze } from '@/server/aiAnalyze';
import { explain, hasKey } from '@/server/claude';
import { InputError, ingest } from '@/server/ingest';
import { ruleAnalyze } from '@/server/rules';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** 경험 자료(multipart: files[], text, myName, mode) → 특성·직무 추천 */
export async function POST(req: Request) {
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: '올린 내용을 읽지 못했어요.' }, { status: 400 }); }
  try {
    const input = await ingest(form);
    const wantRule = form.get('mode') === 'rule';
    if (wantRule || !hasKey()) return NextResponse.json(ruleAnalyze(input));
    return NextResponse.json(await aiAnalyze(input, String(form.get('myName') ?? '').trim()));
  } catch (e) {
    const status = e instanceof InputError ? 400 : 502;
    return NextResponse.json({ error: explain(e) }, { status });
  }
}

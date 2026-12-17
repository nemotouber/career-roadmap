import { NextResponse } from 'next/server';
import { EFFORT, MODEL, hasKey } from '@/server/claude';

export const dynamic = 'force-dynamic';

/** 화면에서 AI 분석·웹 조사를 쓸 수 있는지 (키 값은 보내지 않는다) */
export function GET() {
  return NextResponse.json({ ai: hasKey(), model: MODEL, effort: EFFORT });
}

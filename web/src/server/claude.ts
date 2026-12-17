import Anthropic from '@anthropic-ai/sdk';

/** 모델 설정: Claude Opus 5.5, effort medium (요청한 설정. 바꾸려면 환경변수로) */
export const MODEL = process.env.CR_MODEL || 'claude-opus-5-5';
export const EFFORT = (process.env.CR_EFFORT || 'medium') as 'low' | 'medium' | 'high' | 'xhigh' | 'max';
/** 안전 분류기가 거절하면 서버가 다른 모델로 이어서 답하게 한다 */
export const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const };

export const hasKey = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

let client: Anthropic | null = null;
export function claude(): Anthropic {
  client ??= new Anthropic();
  return client;
}

export class AiError extends Error {}

/** SDK 오류를 화면에 보여 줄 한국어 문장으로 */
export function explain(e: unknown): string {
  if (e instanceof AiError) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return 'API 키가 올바르지 않아요. .env.local 의 ANTHROPIC_API_KEY 를 확인해 주세요.';
  if (e instanceof Anthropic.RateLimitError) return '요청이 많아 잠시 막혔어요. 1분쯤 뒤에 다시 시도해 주세요.';
  if (e instanceof Anthropic.BadRequestError) return `요청이 거절됐어요: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'Claude API 에 연결하지 못했어요. 서버의 인터넷 연결을 확인해 주세요.';
  if (e instanceof Anthropic.APIError) return `Claude API 오류 (${e.status}): ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}

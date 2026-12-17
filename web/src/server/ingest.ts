/**
 * 올린 파일·붙여 넣은 글을 분석할 수 있는 글로 바꾼다.
 * - txt·md·csv·tsv·json: 글자 그대로 (UTF-8이 아니면 EUC-KR로 다시 읽는다)
 * - pdf: AI 분석에서는 Claude에 문서로 그대로 보낸다. 규칙 기반 분석은 PDF를 읽지 못한다.
 * - 카카오톡 내보내기(txt·csv): 그대로 두되, 내 이름을 주면 내 메시지만 따로 모은다.
 */
export interface TextSource { name: string; text: string; mine?: string; kakao: boolean }
export interface PdfSource { name: string; base64: string }
export interface Ingested { texts: TextSource[]; pdfs: PdfSource[]; skipped: string[] }

export const LIMITS = { files: 10, fileBytes: 10 * 1024 * 1024, totalChars: 400_000 };
const TEXT_EXT = ['txt', 'md', 'csv', 'tsv', 'json', 'log'];

export class InputError extends Error {}

function decode(buf: ArrayBuffer): string {
  const utf8 = new TextDecoder('utf-8').decode(buf);
  const broken = (utf8.match(/\uFFFD/g) ?? []).length;
  if (broken > 3) {
    try { return new TextDecoder('euc-kr').decode(buf); } catch { /* ICU 없는 환경은 UTF-8 그대로 */ }
  }
  return utf8.replace(/^\uFEFF/, '');
}

/* 카카오톡 내보내기 한 줄 → 발화자·내용 (형식은 채용판정 AI 의 kakao.py 와 같다) */
const KAKAO = [
  /^\[(.+?)\] \[(?:오전|오후) \d{1,2}:\d{2}\] (.*)$/,                                  // PC
  /^\d{4}년 \d{1,2}월 \d{1,2}일 (?:오전|오후) \d{1,2}:\d{2}, (.+?) : (.*)$/,          // 안드로이드
  /^\d{4}\. \d{1,2}\. \d{1,2}\.? (?:오전|오후) \d{1,2}:\d{2}, (.+?) : (.*)$/,         // 아이폰
  /^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}(?::\d{2})?,"?(.+?)"?,"?(.*?)"?$/,                // Mac csv (Date,User,Message)
];
export function kakaoLine(line: string): { speaker: string; msg: string } | null {
  for (const re of KAKAO) {
    const m = line.match(re);
    if (m) return { speaker: m[1].trim(), msg: m[2].trim() };
  }
  return null;
}

function splitKakao(text: string, myName: string): { kakao: boolean; mine?: string } {
  const lines = text.split(/\r?\n/);
  const parsed = lines.map(kakaoLine);
  const hits = parsed.filter(Boolean).length;
  const kakao = hits >= 5 && hits / Math.max(1, lines.filter((l) => l.trim()).length) > 0.3;
  if (!kakao || !myName) return { kakao };
  const names = myName.split(/[,\s]+/).filter(Boolean);
  const mine = parsed.filter((p) => p && names.includes(p.speaker)).map((p) => p!.msg).join('\n');
  return { kakao, mine };
}

export async function ingest(form: FormData): Promise<Ingested> {
  const myName = String(form.get('myName') ?? '').trim();
  const files = form.getAll('files').filter((f): f is File => typeof f === 'object' && 'arrayBuffer' in f);
  if (files.length > LIMITS.files) throw new InputError(`파일은 한 번에 ${LIMITS.files}개까지 올릴 수 있어요.`);

  const texts: TextSource[] = [];
  const pdfs: PdfSource[] = [];
  const skipped: string[] = [];

  const pasted = String(form.get('text') ?? '').trim();
  if (pasted) texts.push({ name: '직접 입력', text: pasted, ...splitKakao(pasted, myName) });
  const acts = String(form.get('activities') ?? '').trim();   // 활동 관리에 저장한 활동 (화면이 글로 바꿔 보낸다)
  if (acts) texts.push({ name: '활동 관리', text: acts, kakao: false });

  for (const f of files) {
    if (f.size > LIMITS.fileBytes) throw new InputError(`'${f.name}'이(가) 10MB보다 커요. 나눠서 올려 주세요.`);
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    const buf = await f.arrayBuffer();
    if (TEXT_EXT.includes(ext)) {
      const text = decode(buf).trim();
      if (text) texts.push({ name: f.name, text, ...splitKakao(text, myName) });
    } else if (ext === 'pdf') {
      pdfs.push({ name: f.name, base64: Buffer.from(buf).toString('base64') });
    } else {
      skipped.push(`'${f.name}'은(는) 읽을 수 없는 형식이에요 (txt·md·csv·json·pdf만 가능). Word·한글 파일은 PDF로 저장해 올려 주세요.`);
    }
  }
  const total = texts.reduce((n, t) => n + t.text.length, 0);
  if (total > LIMITS.totalChars) {
    throw new InputError(`글이 너무 길어요 (${total.toLocaleString()}자, 최대 ${LIMITS.totalChars.toLocaleString()}자). 내 경험이 담긴 부분만 골라 올려 주세요.`);
  }
  if (!texts.length && !pdfs.length) throw new InputError('분석할 내용이 없어요. 파일을 올리거나 경험을 직접 적어 주세요.');
  return { texts, pdfs, skipped };
}

/** 인용이 원문에 글자 그대로 있는지 (띄어쓰기·대소문자·따옴표 차이는 무시) */
const norm = (s: string) => s.toLowerCase().replace(/[\s"'“”‘’`]/g, '');
export function makeVerifier(texts: TextSource[]) {
  const hay = texts.map((t) => ({ name: t.name, n: norm(t.text) }));
  return (quote: string): { verified: boolean; source?: string } => {
    const q = norm(quote.replace(/\.\.\.|…/g, ''));
    if (q.length < 4) return { verified: false };
    const hit = hay.find((h) => h.n.includes(q));
    return hit ? { verified: true, source: hit.name } : { verified: false };
  };
}

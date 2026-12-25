import type { L } from '@/lib/i18n';
import type { NoteColor } from './types';

/** The colour tags a note can carry: a dot in the list and a stripe on the card. */
export const NOTE_COLORS: Record<NoteColor, { label: L; dot: string; stripe: string }> = {
  none: { label: { en: 'No colour', sr: 'Bez boje' }, dot: 'bg-white ring-1 ring-inset ring-zinc-300', stripe: 'bg-transparent' },
  sky: { label: { en: 'Blue', sr: 'Plava' }, dot: 'bg-sky-500', stripe: 'bg-sky-500' },
  emerald: { label: { en: 'Green', sr: 'Zelena' }, dot: 'bg-emerald-500', stripe: 'bg-emerald-500' },
  amber: { label: { en: 'Yellow', sr: 'Žuta' }, dot: 'bg-amber-400', stripe: 'bg-amber-400' },
  rose: { label: { en: 'Red', sr: 'Crvena' }, dot: 'bg-rose-500', stripe: 'bg-rose-500' },
  violet: { label: { en: 'Purple', sr: 'Ljubičasta' }, dot: 'bg-violet-500', stripe: 'bg-violet-500' },
};
export const NOTE_COLOR_KEYS = Object.keys(NOTE_COLORS) as NoteColor[];

const CHECK = /^\s*[-*] \[( |x|X)\] /;

/** How many checklist lines a note has, and how many are ticked. */
export function checklist(body: string) {
  let total = 0;
  let done = 0;
  for (const line of body.split('\n')) {
    const m = CHECK.exec(line);
    if (m) {
      total++;
      if (m[1] !== ' ') done++;
    }
  }
  return { total, done };
}

/** The first lines of a note as plain text, for the list. */
export function excerpt(body: string, max = 160) {
  return body
    .split('\n')
    .map((l) => l.replace(CHECK, '').replace(/^\s*(#{1,3}|[-*]|\d+\.|>)\s+/, '').replace(/\*\*|__|`/g, '').trim())
    .filter((l) => l && l !== '---')
    .join(' · ')
    .slice(0, max);
}

/** A note without a title is shown by its first line. */
export function noteTitle(note: { title: string; body: string }, fallback: string) {
  return note.title.trim() || excerpt(note.body, 60) || fallback;
}

/** Ticks or unticks the checklist item on a given line. */
export function toggleLine(body: string, index: number) {
  const lines = body.split('\n');
  const m = CHECK.exec(lines[index] ?? '');
  if (!m) return body;
  lines[index] = lines[index].replace(CHECK, (s) => s.replace(/\[( |x|X)\]/, m[1] === ' ' ? '[x]' : '[ ]'));
  return lines.join('\n');
}

export type Block =
  | { kind: 'h1' | 'h2' | 'p' | 'quote'; text: string; line: number }
  | { kind: 'check'; text: string; done: boolean; line: number }
  | { kind: 'bullet' | 'number'; text: string; line: number; n?: number }
  | { kind: 'hr'; line: number }
  | { kind: 'gap'; line: number };

/** Light Markdown, line by line: # and ## headings, - lists, 1. lists, - [ ] checklists, > quotes and ---. */
export function parseNote(body: string): Block[] {
  return body.split('\n').map((raw, line): Block => {
    const check = CHECK.exec(raw);
    if (check) return { kind: 'check', text: raw.replace(CHECK, ''), done: check[1] !== ' ', line };
    if (/^\s*$/.test(raw)) return { kind: 'gap', line };
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(raw)) return { kind: 'hr', line };
    if (raw.startsWith('## ')) return { kind: 'h2', text: raw.slice(3), line };
    if (raw.startsWith('# ')) return { kind: 'h1', text: raw.slice(2), line };
    if (raw.startsWith('> ')) return { kind: 'quote', text: raw.slice(2), line };
    const bullet = /^\s*[-*•] (.*)$/.exec(raw);
    if (bullet) return { kind: 'bullet', text: bullet[1], line };
    const num = /^\s*(\d+)[.)] (.*)$/.exec(raw);
    if (num) return { kind: 'number', text: num[2], n: Number(num[1]), line };
    return { kind: 'p', text: raw, line };
  });
}

export type Inline = { kind: 'text' | 'bold' | 'italic' | 'code' | 'link'; text: string };

/** **bold**, *italic*, `code` and bare links inside a line. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|https?:\/\/[^\s)]+)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) });
    const s = m[0];
    if (s.startsWith('**')) out.push({ kind: 'bold', text: s.slice(2, -2) });
    else if (s.startsWith('`')) out.push({ kind: 'code', text: s.slice(1, -1) });
    else if (s.startsWith('*')) out.push({ kind: 'italic', text: s.slice(1, -1) });
    else out.push({ kind: 'link', text: s });
    last = m.index + s.length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}

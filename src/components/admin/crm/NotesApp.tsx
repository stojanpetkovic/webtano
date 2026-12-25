'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  ArrowLeft,
  Bold,
  Check,
  CheckSquare,
  CircleAlert,
  FolderKanban,
  FolderOpen,
  Heading1,
  Heading2,
  Inbox,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Minus,
  NotebookPen,
  Pin,
  Plus,
  Quote,
  Search,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { createNote, deleteNote, updateNote, type NotePatch } from '@/app/(admin)/admin/(panel)/crm/notes/actions';
import { NOTE_COLORS, NOTE_COLOR_KEYS, checklist, excerpt, noteTitle, parseInline, parseNote, toggleLine } from '@/lib/admin/crm/notes';
import { PROJECT_STATUS } from '@/lib/admin/crm/labels';
import type { Note, ProjectStatus } from '@/lib/admin/crm/types';
import { useLang } from '@/components/i18n/LangProvider';
import { HTML_LANG, translator, type Lang } from '@/lib/i18n';

type ProjectOption = { id: string; name: string; status: ProjectStatus; client: string | null };
type Filter = { kind: 'all' | 'pinned' | 'loose' } | { kind: 'project'; id: string };
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const TZ = 'Europe/Belgrade';
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));

function listTime(iso: string, lang: Lang) {
  const today = dayKey(new Date().toISOString());
  if (dayKey(iso) === today) return new Intl.DateTimeFormat(HTML_LANG[lang], { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso));
  return new Intl.DateTimeFormat(HTML_LANG[lang], { day: 'numeric', month: 'short', timeZone: TZ }).format(new Date(iso));
}

function fullTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(HTML_LANG[lang], { dateStyle: 'long', timeStyle: 'short', timeZone: TZ }).format(new Date(iso));
}

/** Pinned first, then the most recently changed. */
const sortNotes = (list: Note[]) => [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));

const isEmpty = (n: Note) => !n.title.trim() && !n.body.trim();

/**
 * Notes as a three-pane app: folders (all, pinned, by project) on the left, the list
 * in the middle and the editor on the right. Changes save on their own a moment after
 * typing stops. On phones the list and the editor take turns.
 */
export function NotesApp({
  initialNotes,
  projects,
  initialNoteId,
  initialProject,
}: {
  initialNotes: Note[];
  projects: ProjectOption[];
  initialNoteId?: string;
  initialProject?: string;
}) {
  const lang = useLang();
  const t = translator(lang);
  const [notes, setNotes] = useState<Note[]>(() => sortNotes(initialNotes));
  const startNote = initialNotes.find((n) => n.id === initialNoteId);
  const [filter, setFilter] = useState<Filter>(() =>
    initialProject && projects.some((p) => p.id === initialProject) ? { kind: 'project', id: initialProject } : { kind: 'all' },
  );
  const [selectedId, setSelectedId] = useState<string | null>(startNote?.id ?? null);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'write' | 'read'>(startNote && startNote.body.trim() ? 'read' : 'write');
  const [pane, setPane] = useState<'list' | 'editor'>(startNote ? 'editor' : 'list');
  const [save, setSave] = useState<SaveState>('idle');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [creating, setCreating] = useState(false);

  const pending = useRef(new Map<string, NotePatch>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const selected = notes.find((n) => n.id === selectedId) ?? null;

  /* ── Saving ──────────────────────────────────────────────────────────── */

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const batch = [...pending.current.entries()];
    pending.current.clear();
    if (!batch.length) return;
    setSave('saving');
    const results = await Promise.all(batch.map(([id, patch]) => updateNote(id, patch).then((at) => [id, at] as const)));
    let failed = false;
    setNotes((list) =>
      list.map((n) => {
        const hit = results.find(([id]) => id === n.id);
        if (!hit) return n;
        if (!hit[1]) failed = true;
        return hit[1] ? { ...n, updated_at: hit[1] } : n;
      }),
    );
    if (results.some(([, at]) => !at)) failed = true;
    if (failed) {
      // Put the changes back, so the next save tries them again.
      for (const [id, patch] of batch) pending.current.set(id, { ...patch, ...pending.current.get(id) });
    }
    setSave(failed ? 'error' : 'saved');
  }, []);

  const change = useCallback(
    (id: string, patch: NotePatch, delay = 700) => {
      setNotes((list) => list.map((n) => (n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n)));
      pending.current.set(id, { ...pending.current.get(id), ...patch });
      setSave('saving');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [flush],
  );

  // Warn before closing the tab with changes that have not reached the server.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size) {
        void flush();
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [flush]);

  /* ── Choosing, creating, deleting ────────────────────────────────────── */

  // The open note and folder are kept in the address, so a reload or a shared link lands on the same place.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete('note');
    url.searchParams.delete('project');
    if (selectedId) url.searchParams.set('note', selectedId);
    if (filter.kind === 'project') url.searchParams.set('project', filter.id);
    window.history.replaceState(null, '', url);
  }, [selectedId, filter]);

  /** Leaving a note that is still empty throws it away, as in Apple Notes. */
  const leave = useCallback(async () => {
    await flush();
    const current = notes.find((n) => n.id === selectedId);
    if (current && isEmpty(current)) {
      setNotes((list) => list.filter((n) => n.id !== current.id));
      void deleteNote(current.id);
    }
  }, [flush, notes, selectedId]);

  const open = async (id: string) => {
    if (id === selectedId) {
      setPane('editor');
      return;
    }
    await leave();
    const next = notes.find((n) => n.id === id);
    setSelectedId(id);
    setMode(next && next.body.trim() ? 'read' : 'write');
    setConfirmDelete(false);
    setPane('editor');
  };

  const create = async () => {
    if (creating) return;
    setCreating(true);
    await leave();
    const note = await createNote(filter.kind === 'project' ? { project_id: filter.id } : filter.kind === 'pinned' ? { pinned: true } : {});
    setCreating(false);
    if (!note) {
      setSave('error');
      return;
    }
    setNotes((list) => sortNotes([note, ...list]));
    setSelectedId(note.id);
    setMode('write');
    setSearch('');
    setConfirmDelete(false);
    setPane('editor');
  };

  const remove = async () => {
    if (!selected) return;
    const id = selected.id;
    pending.current.delete(id);
    const rest = notes.filter((n) => n.id !== id);
    setNotes(rest);
    setSelectedId(null);
    setConfirmDelete(false);
    setPane('list');
    await deleteNote(id);
  };

  const chooseFilter = async (f: Filter) => {
    setFilter(f);
    setSearch('');
    if (selected && !matchesFilter(selected, f)) {
      await leave();
      setSelectedId(null);
    }
  };

  /* ── Keyboard ────────────────────────────────────────────────────────── */

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flush();
      } else if (mod && e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void create();
      } else if (mod && e.key.toLowerCase() === 'e' && selected) {
        e.preventDefault();
        setMode((m) => (m === 'write' ? 'read' : 'write'));
      } else if (!typing && !mod && e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (!typing && !mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void create();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ── What the list shows ─────────────────────────────────────────────── */

  function matchesFilter(n: Note, f: Filter) {
    if (f.kind === 'pinned') return n.pinned;
    if (f.kind === 'loose') return !n.project_id;
    if (f.kind === 'project') return n.project_id === f.id;
    return true;
  }

  const q = search.trim().toLowerCase();
  const visible = notes.filter((n) => matchesFilter(n, filter) && (!q || `${n.title}\n${n.body}`.toLowerCase().includes(q)));
  const groups = groupNotes(visible, lang);

  const counts = {
    all: notes.length,
    pinned: notes.filter((n) => n.pinned).length,
    loose: notes.filter((n) => !n.project_id).length,
    byProject: new Map<string, number>(),
  };
  for (const n of notes) if (n.project_id) counts.byProject.set(n.project_id, (counts.byProject.get(n.project_id) ?? 0) + 1);
  // Projects with notes or still running are listed; finished ones without notes stay out of the way.
  const folderProjects = projects.filter((p) => counts.byProject.has(p.id) || ['not_started', 'in_progress', 'on_hold'].includes(p.status));

  const filterTitle =
    filter.kind === 'project'
      ? (projectById.get(filter.id)?.name ?? t('Project', 'Projekat'))
      : filter.kind === 'pinned'
        ? t('Pinned', 'Zakačene')
        : filter.kind === 'loose'
          ? t('Without a project', 'Bez projekta')
          : t('All notes', 'Sve beleške');

  const folderItem = (f: Filter, label: string, icon: ReactNode, count: number, key: string) => {
    const active = filter.kind === f.kind && (f.kind !== 'project' || (filter.kind === 'project' && filter.id === f.id));
    return (
      <li key={key}>
        <button
          type="button"
          onClick={() => chooseFilter(f)}
          className={`group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
            active ? 'bg-white font-medium text-ink shadow-[0_1px_2px_rgb(10_14_30/0.08),0_0_0_1px_rgb(10_14_30/0.05)]' : 'text-zinc-600 hover:bg-zinc-200/50 hover:text-ink'
          }`}
        >
          <span className={active ? 'text-primary' : 'text-zinc-400 group-hover:text-zinc-500'}>{icon}</span>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {count > 0 && <span className="font-mono text-[11px] text-zinc-400 tabular-nums">{count}</span>}
        </button>
      </li>
    );
  };

  return (
    <div className="card h-[calc(100dvh-13rem)] min-h-[560px] flex-row overflow-hidden max-md:h-[calc(100dvh-10.5rem)]">
      {/* ── Folders ─────────────────────────────────────────────────── */}
      <aside className="hidden w-60 shrink-0 flex-col border-e border-line bg-zinc-50/70 lg:flex">
        <div className="flex h-14 items-center gap-2 border-b border-line px-4">
          <NotebookPen className="size-4 text-primary" />
          <span className="text-[13px] font-semibold text-ink">{t('Notes', 'Beleške')}</span>
        </div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label={t('Folders', 'Folderi')}>
          <ul className="space-y-0.5">
            {folderItem({ kind: 'all' }, t('All notes', 'Sve beleške'), <Inbox className="size-4" />, counts.all, 'all')}
            {folderItem({ kind: 'pinned' }, t('Pinned', 'Zakačene'), <Pin className="size-4" />, counts.pinned, 'pinned')}
            {folderItem({ kind: 'loose' }, t('Without a project', 'Bez projekta'), <SquarePen className="size-4" />, counts.loose, 'loose')}
          </ul>
          <div className="mt-5 mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-medium tracking-wider text-zinc-400 uppercase">{t('Projects', 'Projekti')}</span>
            <Link href="/admin/crm/projects" className="text-[11px] text-zinc-400 hover:text-primary">
              {t('All', 'Svi')}
            </Link>
          </div>
          <ul className="space-y-0.5">
            {folderProjects.length === 0 && <li className="px-2.5 py-2 text-xs text-zinc-400">{t('No active projects.', 'Nema aktivnih projekata.')}</li>}
            {folderProjects.map((p) =>
              folderItem({ kind: 'project', id: p.id }, p.name, <FolderKanban className="size-4" />, counts.byProject.get(p.id) ?? 0, p.id),
            )}
          </ul>
        </nav>
        <div className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-zinc-400">
          <Kbd>N</Kbd> {t('new note', 'nova beleška')} · <Kbd>/</Kbd> {t('search', 'pretraga')}
        </div>
      </aside>

      {/* ── List ────────────────────────────────────────────────────── */}
      <section className={`min-w-0 shrink-0 flex-col border-e border-line md:flex md:w-80 ${pane === 'list' ? 'flex w-full' : 'hidden'}`}>
        <div className="flex h-14 items-center justify-between gap-2 border-b border-line px-4">
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-semibold text-ink">{filterTitle}</h2>
            <p className="text-[11px] text-zinc-400">
              {visible.length} {t(visible.length === 1 ? 'note' : 'notes', visible.length === 1 ? 'beleška' : visible.length % 10 >= 2 && visible.length % 10 <= 4 && (visible.length < 10 || visible.length > 20) ? 'beleške' : 'beleški')}
            </p>
          </div>
          <button type="button" onClick={create} disabled={creating} className="btn btn-primary btn-sm shrink-0" title={`${t('New note', 'Nova beleška')} (N)`}>
            {creating ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} {t('New', 'Nova')}
          </button>
        </div>

        <div className="space-y-2 border-b border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && (setSearch(''), e.currentTarget.blur())}
              placeholder={t('Search notes…', 'Pretraži beleške…')}
              className="form-input h-9 py-0 ps-8.5 text-[13px]"
              aria-label={t('Search notes', 'Pretraži beleške')}
            />
          </div>
          {/* Phones and tablets have no folder column: the folders are a menu here. */}
          <select
            className="form-input h-9 py-0 text-[13px] lg:hidden"
            value={filter.kind === 'project' ? `p:${filter.id}` : filter.kind}
            onChange={(e) => {
              const v = e.target.value;
              void chooseFilter(v.startsWith('p:') ? { kind: 'project', id: v.slice(2) } : { kind: v as 'all' | 'pinned' | 'loose' });
            }}
            aria-label={t('Folder', 'Folder')}
          >
            <option value="all">{t('All notes', 'Sve beleške')} ({counts.all})</option>
            <option value="pinned">{t('Pinned', 'Zakačene')} ({counts.pinned})</option>
            <option value="loose">{t('Without a project', 'Bez projekta')} ({counts.loose})</option>
            <optgroup label={t('Projects', 'Projekti')}>
              {folderProjects.map((p) => (
                <option key={p.id} value={`p:${p.id}`}>
                  {p.name} ({counts.byProject.get(p.id) ?? 0})
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto">
          {visible.length === 0 && (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto grid size-11 place-items-center rounded-2xl bg-zinc-100 text-zinc-400">
                <NotebookPen className="size-5" />
              </div>
              <p className="mt-3 text-[13px] font-medium text-ink">{q ? t('Nothing found', 'Ništa nije pronađeno') : t('No notes here yet', 'Ovde još nema beleški')}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {q ? t('Try another word.', 'Probaj drugu reč.') : t('Press N or the New button to write one.', 'Pritisni N ili dugme Nova da napišeš prvu.')}
              </p>
            </div>
          )}
          {groups.map((g) => (
            <div key={g.label}>
              <div className="sticky top-0 z-10 border-b border-line/70 bg-white/90 px-4 py-1.5 text-[10.5px] font-medium tracking-wider text-zinc-400 uppercase backdrop-blur">
                {g.label}
              </div>
              <ul className="divide-y divide-line/70">
                {g.notes.map((n) => {
                  const active = n.id === selectedId;
                  const project = n.project_id ? projectById.get(n.project_id) : undefined;
                  const cl = checklist(n.body);
                  const preview = excerpt(n.title.trim() ? n.body : n.body.split('\n').slice(1).join('\n'));
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => open(n.id)}
                        className={`relative block w-full cursor-pointer px-4 py-3 text-left transition ${active ? 'bg-sky-50/80' : 'hover:bg-zinc-50'}`}
                        aria-current={active ? 'true' : undefined}
                      >
                        {active && <span className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-accent" />}
                        <div className="flex items-start gap-2">
                          {n.color !== 'none' && <span className={`mt-1.5 size-2 shrink-0 rounded-full ${NOTE_COLORS[n.color].dot}`} />}
                          <span className={`min-w-0 flex-1 truncate text-[13.5px] font-semibold ${isEmpty(n) ? 'text-zinc-400' : 'text-ink'}`}>
                            {noteTitle(n, t('New note', 'Nova beleška'))}
                          </span>
                          {n.pinned && <Pin className="mt-0.5 size-3 shrink-0 fill-current text-amber-500" />}
                        </div>
                        <div className="mt-0.5 flex gap-2 text-[12.5px]">
                          <span className="shrink-0 text-zinc-500 tabular-nums">{listTime(n.updated_at, lang)}</span>
                          <span className="line-clamp-2 min-w-0 text-zinc-400">{preview || t('No more text', 'Nema dodatnog teksta')}</span>
                        </div>
                        {(project || cl.total > 0) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {project && filter.kind !== 'project' && (
                              <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-600">
                                <FolderKanban className="size-3 shrink-0" /> <span className="truncate">{project.name}</span>
                              </span>
                            )}
                            {cl.total > 0 && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                                  cl.done === cl.total ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'
                                }`}
                              >
                                <CheckSquare className="size-3" /> {cl.done}/{cl.total}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Editor ──────────────────────────────────────────────────── */}
      <section className={`min-w-0 flex-1 flex-col md:flex ${pane === 'editor' ? 'flex' : 'hidden'}`}>
        {selected ? (
          <Editor
            key={selected.id}
            note={selected}
            projects={projects}
            project={selected.project_id ? projectById.get(selected.project_id) : undefined}
            mode={mode}
            setMode={setMode}
            save={save}
            onChange={(patch, delay) => change(selected.id, patch, delay)}
            onBack={async () => {
              await leave();
              if (selected && isEmpty(selected)) setSelectedId(null);
              setPane('list');
            }}
            confirmDelete={confirmDelete}
            setConfirmDelete={setConfirmDelete}
            onDelete={remove}
            titleRef={titleRef}
            bodyRef={bodyRef}
          />
        ) : (
          <div className="grid flex-1 place-items-center bg-[radial-gradient(circle_at_center,rgb(1_175_233/0.05),transparent_60%)] p-8 text-center">
            <div>
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink-975 text-accent shadow-pop">
                <NotebookPen className="size-6" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-ink">{t('Pick a note or start a new one', 'Izaberi belešku ili započni novu')}</h3>
              <p className="mx-auto mt-1 max-w-xs text-[13px] text-zinc-500">
                {t('Notes save themselves while you type. Tie one to a project and it shows on the project page too.', 'Beleške se same čuvaju dok kucaš. Veži belešku za projekat i videćeš je i na stranici projekta.')}
              </p>
              <button type="button" onClick={create} className="btn btn-primary mt-5">
                <Plus className="size-4" /> {t('New note', 'Nova beleška')}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function groupNotes(list: Note[], lang: Lang) {
  const t = translator(lang);
  const now = Date.now();
  const today = dayKey(new Date(now).toISOString());
  const yesterday = dayKey(new Date(now - 86_400_000).toISOString());
  const week = new Date(now - 7 * 86_400_000).toISOString();
  const buckets: { label: string; notes: Note[] }[] = [
    { label: t('Pinned', 'Zakačene'), notes: [] },
    { label: t('Today', 'Danas'), notes: [] },
    { label: t('Yesterday', 'Juče'), notes: [] },
    { label: t('Previous 7 days', 'Prethodnih 7 dana'), notes: [] },
    { label: t('Earlier', 'Ranije'), notes: [] },
  ];
  for (const n of list) {
    const d = dayKey(n.updated_at);
    const i = n.pinned ? 0 : d === today ? 1 : d === yesterday ? 2 : n.updated_at >= week ? 3 : 4;
    buckets[i].notes.push(n);
  }
  return buckets.filter((b) => b.notes.length);
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-white px-1 py-px font-mono text-[10px] text-zinc-500">{children}</kbd>;
}

/* ── The editor pane ───────────────────────────────────────────────────── */

// Line starts that the Enter key carries on to the next line.
const CONTINUE = /^(\s*)([-*] \[[ xX]\] |[-*•] |(\d+)[.)] |> )/;

function Editor({
  note,
  projects,
  project,
  mode,
  setMode,
  save,
  onChange,
  onBack,
  confirmDelete,
  setConfirmDelete,
  onDelete,
  titleRef,
  bodyRef,
}: {
  note: Note;
  projects: ProjectOption[];
  project?: ProjectOption;
  mode: 'write' | 'read';
  setMode: (m: 'write' | 'read') => void;
  save: SaveState;
  onChange: (patch: NotePatch, delay?: number) => void;
  onBack: () => void;
  confirmDelete: boolean;
  setConfirmDelete: (v: boolean) => void;
  onDelete: () => void;
  titleRef: React.RefObject<HTMLInputElement | null>;
  bodyRef: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const lang = useLang();
  const t = translator(lang);
  const cl = checklist(note.body);
  const words = note.body.trim() ? note.body.trim().split(/\s+/).length : 0;
  const [colorOpen, setColorOpen] = useState(false);

  // The text area grows with the text; the pane around it scrolls.
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.max(el.scrollHeight, 320)}px`;
  }, [note.body, mode, bodyRef]);

  /** Replaces the selected text (or the lines it touches) and keeps the cursor where it belongs. */
  const edit = (fn: (body: string, start: number, end: number) => { body: string; start: number; end: number }) => {
    const el = bodyRef.current;
    if (!el) return;
    const r = fn(note.body, el.selectionStart, el.selectionEnd);
    onChange({ body: r.body });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(r.start, r.end);
    });
  };

  const wrap = (mark: string) =>
    edit((body, s, e) => {
      const inner = body.slice(s, e) || t('text', 'tekst');
      return { body: body.slice(0, s) + mark + inner + mark + body.slice(e), start: s + mark.length, end: s + mark.length + inner.length };
    });

  /** Adds a line prefix to every selected line, or takes it off if all of them have it. */
  const prefix = (p: string, numbered = false) =>
    edit((body, s, e) => {
      const from = body.lastIndexOf('\n', s - 1) + 1;
      const toIdx = body.indexOf('\n', e);
      const to = toIdx === -1 ? body.length : toIdx;
      const lines = body.slice(from, to).split('\n');
      const strip = /^(\s*)(#{1,2} |[-*] \[[ xX]\] |[-*•] |\d+[.)] |> )/;
      const has = (l: string, i: number) => (numbered ? /^\s*\d+[.)] /.test(l) : l.startsWith(p.replace('N', String(i + 1))));
      const all = lines.every(has);
      const next = lines.map((l, i) => (all ? l.replace(strip, '$1') : (numbered ? `${i + 1}. ` : p) + l.replace(strip, '$1')));
      const out = next.join('\n');
      return { body: body.slice(0, from) + out + body.slice(to), start: from + out.length, end: from + out.length };
    });

  const divider = () =>
    edit((body, s) => {
      const before = body.slice(0, s);
      const ins = `${before && !before.endsWith('\n') ? '\n' : ''}---\n`;
      return { body: before + ins + body.slice(s), start: s + ins.length, end: s + ins.length };
    });

  const onBodyKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrap('**');
      return;
    }
    if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrap('*');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !mod && !e.nativeEvent.isComposing) {
      const el = e.currentTarget;
      const s = el.selectionStart;
      if (s !== el.selectionEnd) return;
      const lineStart = note.body.lastIndexOf('\n', s - 1) + 1;
      const line = note.body.slice(lineStart, s);
      const m = CONTINUE.exec(line);
      if (!m) return;
      e.preventDefault();
      if (line.trim() === m[0].trim()) {
        // Enter on an empty list item ends the list.
        edit((body) => ({ body: body.slice(0, lineStart) + body.slice(s), start: lineStart, end: lineStart }));
        return;
      }
      const next = m[3] ? `${m[1]}${Number(m[3]) + 1}. ` : m[1] + m[2].replace(/\[[xX]\]/, '[ ]');
      edit((body) => ({ body: `${body.slice(0, s)}\n${next}${body.slice(s)}`, start: s + 1 + next.length, end: s + 1 + next.length }));
    }
  };

  type Tool = 'h1' | 'h2' | 'bold' | 'italic' | 'list' | 'number' | 'check' | 'quote' | 'hr';
  const tools: { key: Tool; icon: typeof Bold; label: string }[] = [
    { key: 'h1', icon: Heading1, label: t('Heading', 'Naslov') },
    { key: 'h2', icon: Heading2, label: t('Subheading', 'Podnaslov') },
    { key: 'bold', icon: Bold, label: `${t('Bold', 'Podebljano')} (⌘B)` },
    { key: 'italic', icon: Italic, label: `${t('Italic', 'Kurziv')} (⌘I)` },
    { key: 'list', icon: List, label: t('List', 'Lista') },
    { key: 'number', icon: ListOrdered, label: t('Numbered list', 'Numerisana lista') },
    { key: 'check', icon: CheckSquare, label: t('Checklist', 'Čeklista') },
    { key: 'quote', icon: Quote, label: t('Quote', 'Citat') },
    { key: 'hr', icon: Minus, label: t('Divider', 'Linija') },
  ];
  const runTool = (key: Tool) => {
    if (key === 'h1') prefix('# ');
    else if (key === 'h2') prefix('## ');
    else if (key === 'bold') wrap('**');
    else if (key === 'italic') wrap('*');
    else if (key === 'list') prefix('- ');
    else if (key === 'number') prefix('', true);
    else if (key === 'check') prefix('- [ ] ');
    else if (key === 'quote') prefix('> ');
    else divider();
  };

  const activeProjects = projects.filter((p) => ['not_started', 'in_progress', 'on_hold'].includes(p.status) || p.id === note.project_id);
  const otherProjects = projects.filter((p) => !activeProjects.includes(p));

  return (
    <>
      {/* Top bar: back (phones), project, colour, pin, delete and the save state. */}
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4">
        <button type="button" onClick={onBack} className="btn btn-outline size-8 shrink-0 p-0 md:hidden" aria-label={t('Back to the list', 'Nazad na listu')}>
          <ArrowLeft className="size-4" />
        </button>

        <label className="relative flex min-w-0 items-center">
          <FolderOpen className="pointer-events-none absolute start-2.5 size-3.5 text-zinc-400" />
          <select
            value={note.project_id ?? ''}
            onChange={(e) => onChange({ project_id: e.target.value || null }, 0)}
            className="form-input h-8 max-w-56 truncate py-0 ps-8 text-[12.5px]"
            aria-label={t('Project', 'Projekat')}
          >
            <option value="">{t('No project', 'Bez projekta')}</option>
            <optgroup label={t('Active projects', 'Aktivni projekti')}>
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.client ? ` · ${p.client}` : ''}
                </option>
              ))}
            </optgroup>
            {otherProjects.length > 0 && (
              <optgroup label={t('Finished', 'Završeni')}>
                {otherProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {PROJECT_STATUS[p.status].label[lang]}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>

        <div className="relative">
          <button
            type="button"
            onClick={() => setColorOpen((o) => !o)}
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-zinc-500 transition hover:bg-zinc-100"
            aria-label={t('Colour', 'Boja')}
            aria-expanded={colorOpen}
            title={t('Colour', 'Boja')}
          >
            <span className={`size-3.5 rounded-full ${NOTE_COLORS[note.color].dot}`} />
          </button>
          {colorOpen && (
            <div className="absolute start-0 top-10 z-30 flex gap-1.5 rounded-xl bg-white p-2 shadow-pop ring-1 ring-zinc-900/[0.08]">
              {NOTE_COLOR_KEYS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onChange({ color: c }, 0);
                    setColorOpen(false);
                  }}
                  className={`grid size-7 cursor-pointer place-items-center rounded-lg transition hover:bg-zinc-100 ${note.color === c ? 'bg-zinc-100' : ''}`}
                  title={NOTE_COLORS[c].label[lang]}
                  aria-label={NOTE_COLORS[c].label[lang]}
                >
                  <span className={`grid size-4 place-items-center rounded-full ${NOTE_COLORS[c].dot}`}>
                    {note.color === c && <Check className={`size-2.5 ${c === 'none' ? 'text-zinc-500' : 'text-white'}`} strokeWidth={3} />}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onChange({ pinned: !note.pinned }, 0)}
          className={`grid size-8 cursor-pointer place-items-center rounded-lg transition hover:bg-zinc-100 ${note.pinned ? 'text-amber-500' : 'text-zinc-500'}`}
          aria-label={note.pinned ? t('Unpin', 'Otkači') : t('Pin to the top', 'Zakači na vrh')}
          title={note.pinned ? t('Unpin', 'Otkači') : t('Pin to the top', 'Zakači na vrh')}
        >
          <Pin className={`size-4 ${note.pinned ? 'fill-current' : ''}`} />
        </button>

        <div className="ms-auto flex items-center gap-2">
          <SaveBadge state={save} />
          <div className="segmented hidden sm:inline-flex" role="tablist" aria-label={t('View', 'Prikaz')}>
            <button type="button" role="tab" aria-current={mode === 'write' ? 'true' : undefined} onClick={() => setMode('write')} className="cursor-pointer" title="⌘E">
              {t('Write', 'Piši')}
            </button>
            <button type="button" role="tab" aria-current={mode === 'read' ? 'true' : undefined} onClick={() => setMode('read')} className="cursor-pointer" title="⌘E">
              {t('Read', 'Čitaj')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMode(mode === 'write' ? 'read' : 'write')}
            className={`grid size-8 cursor-pointer place-items-center rounded-lg transition hover:bg-zinc-100 sm:hidden ${mode === 'write' ? 'bg-zinc-100 text-ink' : 'text-zinc-500'}`}
            aria-label={mode === 'write' ? t('Read', 'Čitaj') : t('Write', 'Piši')}
          >
            {mode === 'write' ? <Check className="size-4" /> : <SquarePen className="size-4" />}
          </button>
          {confirmDelete ? (
            <span className="flex items-center gap-1">
              <button type="button" onClick={onDelete} className="btn btn-sm bg-rose-600 text-white hover:bg-rose-700">
                {t('Delete', 'Obriši')}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="grid size-8 cursor-pointer place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100" aria-label={t('Cancel', 'Otkaži')}>
                <X className="size-4" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="grid size-8 cursor-pointer place-items-center rounded-lg text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
              aria-label={t('Delete note', 'Obriši belešku')}
              title={t('Delete note', 'Obriši belešku')}
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Formatting, only while writing. */}
      {mode === 'write' && (
        <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-line bg-zinc-50/60 px-3 py-1.5 sm:px-6">
          {tools.map((tool, i) => (
            <span key={tool.key} className="contents">
              {(i === 2 || i === 4 || i === 7) && <span className="mx-1 h-5 w-px shrink-0 bg-line" />}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runTool(tool.key)}
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-zinc-500 transition hover:bg-white hover:text-ink hover:shadow-[0_1px_2px_rgb(10_14_30/0.08)]"
                title={tool.label}
                aria-label={tool.label}
              >
                <tool.icon className="size-4" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative flex-1 overflow-y-auto">
        {note.color !== 'none' && <div className={`absolute inset-x-0 top-0 h-1 ${NOTE_COLORS[note.color].stripe}`} />}
        <div className="mx-auto max-w-3xl px-5 pt-7 pb-16 sm:px-10">
          <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-zinc-400">
            <span>{fullTime(note.updated_at, lang)}</span>
            {project && (
              <Link href={`/admin/crm/projects/${project.id}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                <FolderKanban className="size-3" /> {project.name}
              </Link>
            )}
          </div>

          <input
            ref={titleRef}
            // A new, empty note starts with the cursor in the title.
            autoFocus={isEmpty(note)}
            value={note.title}
            onChange={(e) => onChange({ title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                setMode('write');
                requestAnimationFrame(() => bodyRef.current?.focus());
              }
            }}
            placeholder={t('Title', 'Naslov')}
            className="w-full border-0 bg-transparent p-0 text-[26px] leading-tight font-semibold tracking-tight text-ink placeholder:text-zinc-300 focus:ring-0 focus:outline-none"
            aria-label={t('Title', 'Naslov')}
          />

          {cl.total > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-500 transition-all" style={{ width: `${Math.round((cl.done / cl.total) * 100)}%` }} />
              </div>
              <span className="text-[11.5px] font-medium text-zinc-500 tabular-nums">
                {cl.done}/{cl.total} {t('done', 'gotovo')}
              </span>
            </div>
          )}

          {mode === 'write' ? (
            <textarea
              ref={bodyRef}
              value={note.body}
              onChange={(e) => onChange({ body: e.target.value })}
              onKeyDown={onBodyKey}
              placeholder={t(
                'Start writing…\n\n- [ ] a checklist item\n- a list item\n# a heading',
                'Počni da pišeš…\n\n- [ ] stavka za čeklistu\n- stavka liste\n# naslov',
              )}
              className="mt-4 block w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[15px] leading-7 text-zinc-800 placeholder:text-zinc-300 focus:ring-0 focus:outline-none"
              aria-label={t('Note', 'Beleška')}
              spellCheck
            />
          ) : (
            <div className="mt-4 min-h-80 cursor-text" onDoubleClick={() => setMode('write')}>
              {note.body.trim() ? (
                <NoteBody body={note.body} onToggle={(line) => onChange({ body: toggleLine(note.body, line) }, 300)} />
              ) : (
                <button type="button" onClick={() => setMode('write')} className="cursor-pointer text-[15px] text-zinc-400 hover:text-zinc-600">
                  {t('Empty note. Click to write.', 'Prazna beleška. Klikni da pišeš.')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-2 text-[11px] text-zinc-400 sm:px-6">
        <span>
          {words} {t(words === 1 ? 'word' : 'words', 'reči')}
          {' · '}
          {t('created', 'napravljena')} {fullTime(note.created_at, lang)}
        </span>
        <span className="hidden sm:inline">
          <Kbd>⌘S</Kbd> {t('save', 'sačuvaj')} · <Kbd>⌘E</Kbd> {t('write / read', 'piši / čitaj')} · <Kbd>⌘⌥N</Kbd> {t('new', 'nova')}
        </span>
      </div>
    </>
  );
}

function SaveBadge({ state }: { state: SaveState }) {
  const t = translator(useLang());
  if (state === 'idle') return null;
  if (state === 'saving')
    return (
      <span className="hidden items-center gap-1 text-[11.5px] text-zinc-400 sm:inline-flex">
        <Loader2 className="size-3 animate-spin" /> {t('Saving…', 'Čuva se…')}
      </span>
    );
  if (state === 'error')
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-rose-600">
        <CircleAlert className="size-3.5" /> {t('Not saved, retrying', 'Nije sačuvano, pokušavam ponovo')}
      </span>
    );
  return (
    <span className="hidden items-center gap-1 text-[11.5px] text-zinc-400 sm:inline-flex">
      <Check className="size-3 text-emerald-500" /> {t('Saved', 'Sačuvano')}
    </span>
  );
}

/** The note in reading view: headings, lists and checklists you can tick. */
export function NoteBody({ body, onToggle, compact = false }: { body: string; onToggle?: (line: number) => void; compact?: boolean }) {
  const blocks = parseNote(body);
  const text = compact ? 'text-[13px] leading-6' : 'text-[15px] leading-7';
  return (
    <div className={`text-zinc-800 ${text}`}>
      {blocks.map((b) => {
        switch (b.kind) {
          case 'gap':
            return <div key={b.line} className={compact ? 'h-2' : 'h-3'} />;
          case 'hr':
            return <hr key={b.line} className="my-4 border-line" />;
          case 'h1':
            return (
              <h3 key={b.line} className={`mt-3 mb-1 font-semibold tracking-tight text-ink ${compact ? 'text-[15px]' : 'text-[20px]'}`}>
                <Inline text={b.text} />
              </h3>
            );
          case 'h2':
            return (
              <h4 key={b.line} className={`mt-2 mb-0.5 font-semibold text-ink ${compact ? 'text-[13.5px]' : 'text-[16.5px]'}`}>
                <Inline text={b.text} />
              </h4>
            );
          case 'quote':
            return (
              <blockquote key={b.line} className="border-s-[3px] border-accent/60 ps-3 text-zinc-600 italic">
                <Inline text={b.text} />
              </blockquote>
            );
          case 'bullet':
            return (
              <div key={b.line} className="flex gap-2.5 ps-1">
                <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-zinc-400" />
                <span className="min-w-0">
                  <Inline text={b.text} />
                </span>
              </div>
            );
          case 'number':
            return (
              <div key={b.line} className="flex gap-2 ps-1">
                <span className="w-5 shrink-0 text-end font-medium text-zinc-400 tabular-nums">{b.n}.</span>
                <span className="min-w-0">
                  <Inline text={b.text} />
                </span>
              </div>
            );
          case 'check':
            return (
              <label key={b.line} className={`group flex items-start gap-2.5 rounded-md ps-0.5 ${onToggle ? 'cursor-pointer' : ''}`}>
                <input
                  type="checkbox"
                  checked={b.done}
                  disabled={!onToggle}
                  onChange={() => onToggle?.(b.line)}
                  className="peer sr-only"
                />
                <span
                  className={`mt-[0.32em] grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition peer-focus-visible:ring-4 peer-focus-visible:ring-accent/20 ${
                    b.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-zinc-300 bg-white group-hover:border-zinc-400'
                  } ${compact ? 'size-4' : ''}`}
                >
                  {b.done && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className={`min-w-0 ${b.done ? 'text-zinc-400 line-through decoration-zinc-300' : ''}`}>
                  <Inline text={b.text} />
                </span>
              </label>
            );
          default:
            return (
              <p key={b.line}>
                <Inline text={b.text} />
              </p>
            );
        }
      })}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, i) => {
        if (part.kind === 'bold') return <strong key={i} className="font-semibold text-ink">{part.text}</strong>;
        if (part.kind === 'italic') return <em key={i}>{part.text}</em>;
        if (part.kind === 'code')
          return (
            <code key={i} className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.88em] text-ink">
              {part.text}
            </code>
          );
        if (part.kind === 'link')
          return (
            <a key={i} href={part.text} target="_blank" rel="noopener noreferrer" className="break-all text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary" onClick={(e) => e.stopPropagation()}>
              {part.text.replace(/^https?:\/\//, '')}
            </a>
          );
        return <span key={i}>{part.text}</span>;
      })}
    </>
  );
}

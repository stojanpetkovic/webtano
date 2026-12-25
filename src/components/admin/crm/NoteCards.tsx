import Link from 'next/link';
import { CheckSquare, FolderKanban, MoveRight, NotebookPen, Pin, Plus } from 'lucide-react';
import { newProjectNote } from '@/app/(admin)/admin/(panel)/crm/notes/actions';
import { NOTE_COLORS, checklist, excerpt, noteTitle } from '@/lib/admin/crm/notes';
import { timeAgo } from '@/lib/admin/format';
import { getAdminI18n } from '@/lib/admin/i18n';
import type { Note } from '@/lib/admin/crm/types';

/** One note as a small card that opens it in Notes. */
async function NoteTile({ note, projectName }: { note: Note; projectName?: string }) {
  const { lang, t } = await getAdminI18n();
  const cl = checklist(note.body);
  const text = excerpt(note.title.trim() ? note.body : note.body.split('\n').slice(1).join('\n'), 200);
  return (
    <Link
      href={`/admin/crm/notes?note=${note.id}`}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-white p-4 ring-1 ring-zinc-900/[0.07] transition hover:shadow-pop hover:ring-zinc-900/[0.1]"
    >
      {note.color !== 'none' && <span className={`absolute inset-x-0 top-0 h-[3px] ${NOTE_COLORS[note.color].stripe}`} />}
      <div className="flex items-start gap-2">
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink group-hover:text-primary">{noteTitle(note, t('New note', 'Nova beleška'))}</span>
        {note.pinned && <Pin className="mt-0.5 size-3 shrink-0 fill-current text-amber-500" />}
      </div>
      <p className="mt-1 line-clamp-3 min-h-[3.75em] text-[12.5px] leading-[1.25rem] text-zinc-500">{text || '—'}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span className="text-zinc-400">{timeAgo(note.updated_at, lang)}</span>
        {cl.total > 0 && (
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium tabular-nums ${cl.done === cl.total ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'}`}>
            <CheckSquare className="size-3" /> {cl.done}/{cl.total}
          </span>
        )}
        {projectName && (
          <span className="ms-auto inline-flex max-w-[60%] items-center gap-1 truncate rounded-md bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-600">
            <FolderKanban className="size-3 shrink-0" /> <span className="truncate">{projectName}</span>
          </span>
        )}
      </div>
    </Link>
  );
}

/** The project page card: this project's latest notes and a button for a new one. */
export async function ProjectNotes({ projectId, notes, missing }: { projectId: string; notes: Note[]; missing: boolean }) {
  const { t } = await getAdminI18n();
  return (
    <div className="card">
      <div className="card-header">
        <div className="flex items-center gap-2">
          <NotebookPen className="size-4 text-primary" />
          <h2 className="card-title">{t('Notes', 'Beleške')}</h2>
          {notes.length > 0 && <span className="font-mono text-[11px] text-zinc-400">{notes.length}</span>}
        </div>
        {!missing && (
          <form action={newProjectNote}>
            <input type="hidden" name="project_id" value={projectId} />
            <button type="submit" className="btn btn-sm btn-light">
              <Plus className="size-3.5" /> {t('New note', 'Nova beleška')}
            </button>
          </form>
        )}
      </div>
      {missing ? (
        <p className="p-5 text-[13px] text-muted">
          {t('Run supabase/migrations/20261225_crm_notes.sql to turn notes on.', 'Pokreni supabase/migrations/20261225_crm_notes.sql da uključiš beleške.')}
        </p>
      ) : notes.length === 0 ? (
        <p className="p-5 text-[13px] text-muted">{t('No notes for this project yet. Meeting notes, logins to ask for, ideas: keep them here.', 'Još nema beleški za ovaj projekat. Beleške sa sastanaka, pristupi koje treba tražiti, ideje: drži ih ovde.')}</p>
      ) : (
        <>
          <div className="grid gap-3 bg-zinc-50/60 p-4">
            {notes.slice(0, 4).map((n) => (
              <NoteTile key={n.id} note={n} />
            ))}
          </div>
          <Link href={`/admin/crm/notes?project=${projectId}`} className="flex items-center justify-center gap-1.5 border-t border-line px-5 py-2.5 text-[12.5px] font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-ink">
            {notes.length > 4 ? t(`All ${notes.length} notes`, `Sve beleške (${notes.length})`) : t('Open in Notes', 'Otvori u Beleškama')} <MoveRight className="size-3.5" />
          </Link>
        </>
      )}
    </div>
  );
}

/** The dashboard card: pinned notes first, then the latest. */
export async function DashboardNotes({ notes, projectNames }: { notes: Note[]; projectNames: Map<string, string> }) {
  const { t } = await getAdminI18n();
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{t('Notes', 'Beleške')}</h2>
          <p className="card-sub">{t('Pinned and latest', 'Zakačene i najnovije')}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/crm/notes" className="btn btn-sm btn-light">
            {t('All notes', 'Sve beleške')} <MoveRight className="size-4" />
          </Link>
        </div>
      </div>
      {notes.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-[13px] text-muted">{t('Write down ideas, calls and to-dos, and tie them to a project.', 'Zapiši ideje, pozive i obaveze, i veži ih za projekat.')}</p>
          <Link href="/admin/crm/notes" className="btn btn-sm btn-primary">
            <Plus className="size-3.5" /> {t('First note', 'Prva beleška')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 bg-zinc-50/60 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {notes.slice(0, 4).map((n) => (
            <NoteTile key={n.id} note={n} projectName={n.project_id ? projectNames.get(n.project_id) : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

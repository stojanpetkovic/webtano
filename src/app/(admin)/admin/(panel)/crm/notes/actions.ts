'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/admin/supabase';
import { NOTE_COLOR_KEYS } from '@/lib/admin/crm/notes';
import type { Note, NoteColor } from '@/lib/admin/crm/types';

const UUID = /^[0-9a-f-]{36}$/;

export type NotePatch = Partial<Pick<Note, 'title' | 'body' | 'project_id' | 'color' | 'pinned'>>;

/** Keeps only the fields a note may change, checked and length-capped. */
function clean(patch: NotePatch) {
  const out: NotePatch = {};
  if (typeof patch.title === 'string') out.title = patch.title.slice(0, 300);
  if (typeof patch.body === 'string') out.body = patch.body.slice(0, 50_000);
  if (patch.project_id === null || (typeof patch.project_id === 'string' && UUID.test(patch.project_id))) out.project_id = patch.project_id;
  if (NOTE_COLOR_KEYS.includes(patch.color as NoteColor)) out.color = patch.color;
  if (typeof patch.pinned === 'boolean') out.pinned = patch.pinned;
  return out;
}

// The project page and the dashboard show notes too.
function refreshViews(projectIds: (string | null | undefined)[] = []) {
  revalidatePath('/admin');
  for (const p of projectIds) if (p) revalidatePath(`/admin/crm/projects/${p}`);
}

/** Creates an empty note (in a project, if given) and returns it for the editor. */
export async function createNote(patch: NotePatch = {}): Promise<Note | null> {
  const { data } = await db().from('crm_notes').insert(clean(patch)).select('*').single<Note>();
  if (data) refreshViews([data.project_id]);
  return data ?? null;
}

/** Saves changes from the editor; returns the new updated_at, or null when saving failed. */
export async function updateNote(noteId: string, patch: NotePatch): Promise<string | null> {
  if (!UUID.test(noteId)) return null;
  const values = clean(patch);
  const { data: before } = await db().from('crm_notes').select('project_id').eq('id', noteId).maybeSingle<{ project_id: string | null }>();
  const updated_at = new Date().toISOString();
  const { error } = await db().from('crm_notes').update({ ...values, updated_at }).eq('id', noteId);
  if (error) return null;
  refreshViews([before?.project_id, values.project_id]);
  return updated_at;
}

export async function deleteNote(noteId: string): Promise<boolean> {
  if (!UUID.test(noteId)) return false;
  const { data } = await db().from('crm_notes').delete().eq('id', noteId).select('project_id').maybeSingle<{ project_id: string | null }>();
  refreshViews([data?.project_id]);
  return true;
}

/** "New note" on a project page: makes the note and opens it in Notes. */
export async function newProjectNote(form: FormData) {
  const projectId = String(form.get('project_id') ?? '');
  const note = await createNote(UUID.test(projectId) ? { project_id: projectId } : {});
  redirect(note ? `/admin/crm/notes?note=${note.id}` : '/admin/crm/notes');
}

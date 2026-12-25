import type { Metadata } from 'next';
import { PageHeading } from '@/components/admin/PageHeading';
import { NotesApp } from '@/components/admin/crm/NotesApp';
import { db } from '@/lib/admin/supabase';
import { customerName } from '@/lib/admin/crm/labels';
import { toParams } from '@/lib/admin/params';
import { getAdminI18n } from '@/lib/admin/i18n';
import type { Note, ProjectStatus } from '@/lib/admin/crm/types';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getAdminI18n();
  return { title: t('Notes', 'Beleške') };
}

type ProjectRow = { id: string; name: string; status: ProjectStatus; crm_customers: { company: string | null; contact_name: string | null } | null };

export default async function NotesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { lang, t } = await getAdminI18n();
  const query = toParams(await searchParams);
  const [notesRes, { data: projectData }] = await Promise.all([
    db().from('crm_notes').select('*').order('updated_at', { ascending: false }).limit(1000),
    db().from('crm_projects').select('id, name, status, crm_customers(company, contact_name)').order('created_at', { ascending: false }),
  ]);
  const projects = ((projectData ?? []) as unknown as ProjectRow[]).map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    client: p.crm_customers ? customerName(p.crm_customers, lang) : null,
  }));

  return (
    <>
      <PageHeading
        title={t('Notes', 'Beleške')}
        crumbs={[{ label: 'WebTano CRM' }]}
        description={t('Ideas, call notes and checklists, on their own or with a project.', 'Ideje, beleške sa poziva i čekliste, samostalno ili uz projekat.')}
      />
      {notesRes.error ? (
        <div className="alert alert-info">
          {t('Notes need one table in the database. Run ', 'Beleškama treba jedna tabela u bazi. Pokreni ')}
          <code className="font-mono">supabase/migrations/20261225_crm_notes.sql</code>
          {t(' in the Supabase SQL Editor, then reload this page.', ' u Supabase SQL Editoru, pa osveži stranicu.')}
        </div>
      ) : (
        <NotesApp
          initialNotes={(notesRes.data ?? []) as Note[]}
          projects={projects}
          initialNoteId={query.get('note') ?? undefined}
          initialProject={query.get('project') ?? undefined}
        />
      )}
    </>
  );
}

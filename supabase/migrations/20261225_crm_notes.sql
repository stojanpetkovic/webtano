-- Notes in the admin (Beleške): free text with checklists, optionally tied to a project.
-- Only adds a new table. Deleting a project keeps its notes, without the link.
create table if not exists crm_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references crm_projects (id) on delete set null,
  title text not null default '',
  body text not null default '',
  color text not null default 'none' check (color in ('none', 'sky', 'amber', 'emerald', 'rose', 'violet')),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists crm_notes_project_idx on crm_notes (project_id, updated_at desc);
create index if not exists crm_notes_updated_idx on crm_notes (pinned desc, updated_at desc);

alter table crm_notes enable row level security;

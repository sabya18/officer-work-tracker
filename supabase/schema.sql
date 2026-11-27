-- Officer Work Tracker — Directorate of Ground Water Development, Odisha
-- Run this in Supabase SQL Editor to set up tables, RLS policies, and storage.

-- 1. Profiles & Roles
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create policy "Users can view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Admin can manage profiles"
  on public.profiles for all
  using (public.is_admin());

-- Auto-create profile on signup (first user becomes admin, subsequent default to viewer)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  user_count int;
begin
  select count(*) into user_count from public.profiles;
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when user_count = 0 then 'admin' else 'viewer' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. App Settings
create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  payment_pending_days int not null default 30,
  mb_low_pages_threshold int not null default 20,
  morning_summary_time text not null default '08:30',
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
create policy "Authenticated users can read settings" on public.app_settings for select to authenticated using (true);
create policy "Admin can update settings" on public.app_settings for all to authenticated using (public.is_admin());

insert into public.app_settings (id, payment_pending_days, mb_low_pages_threshold, morning_summary_time)
values (1, 30, 20, '08:30') on conflict (id) do nothing;

-- 3. Saved Lists (Blocks, Villages, Schemes, Departments)
create table if not exists public.saved_lists (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('block', 'village', 'scheme', 'department')),
  name text not null,
  parent_block text,
  created_at timestamptz not null default now(),
  unique(category, name)
);

alter table public.saved_lists enable row level security;
create policy "Authenticated read saved_lists" on public.saved_lists for select to authenticated using (true);
create policy "Admin manage saved_lists" on public.saved_lists for all to authenticated using (public.is_admin());

-- 4. MB Books
create table if not exists public.mb_books (
  id uuid primary key default gen_random_uuid(),
  book_number text not null unique,
  total_pages int not null default 200 check (total_pages > 0),
  status text not null default 'upcoming' check (status in ('archived', 'active', 'upcoming')),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.mb_books enable row level security;
create policy "Authenticated read mb_books" on public.mb_books for select to authenticated using (true);
create policy "Admin manage mb_books" on public.mb_books for all to authenticated using (public.is_admin());

insert into public.mb_books (book_number, total_pages, status, notes) values
  ('24/24-25', 200, 'archived', 'Fully used, archived (past entries importable)'),
  ('09/26-27', 200, 'active', 'Active MB book for current entries'),
  ('10/26-27', 200, 'upcoming', 'Next MB book, not yet started')
on conflict (book_number) do nothing;

-- 5. MB Entries (Unified Register for all 3 Bill Types — NO Aadhaar/sensitive IDs)
create table if not exists public.mb_entries (
  id uuid primary key default gen_random_uuid(),
  mb_book_id uuid not null references public.mb_books(id) on delete restrict,
  start_page int not null check (start_page >= 1),
  end_page int not null check (end_page >= start_page),
  entry_date date not null default current_date,
  bill_type text not null check (bill_type in ('field_measurement', 'monitoring', 'street_play_workshop')),
  work_order_no text not null,
  work_order_date date,
  work_details text not null,
  block text,
  village text,
  scheme text,
  beneficiary_name text,
  visit_date date,
  measurements text,
  monitoring_period text,
  event_type text,
  event_date date,
  amount numeric(12, 2),
  bill_status text not null default 'Not started' check (bill_status in ('Not started', 'Entered on WAMIS', 'Submitted', 'Approved')),
  payment_date date,
  letter_no text,
  letter_date date,
  letter_brief text,
  attachments jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.mb_entries enable row level security;
create policy "Authenticated read mb_entries" on public.mb_entries for select to authenticated using (true);
create policy "Admin manage mb_entries" on public.mb_entries for all to authenticated using (public.is_admin());

-- 6. MB Page Audit Logs
create table if not exists public.mb_page_audit_logs (
  id uuid primary key default gen_random_uuid(),
  mb_entry_id uuid not null references public.mb_entries(id) on delete cascade,
  mb_book_id uuid not null references public.mb_books(id) on delete cascade,
  old_start_page int not null,
  old_end_page int not null,
  new_start_page int not null,
  new_end_page int not null,
  reason text,
  changed_by text,
  changed_at timestamptz not null default now()
);

alter table public.mb_page_audit_logs enable row level security;
create policy "Authenticated read mb_page_audit_logs" on public.mb_page_audit_logs for select to authenticated using (true);
create policy "Admin insert mb_page_audit_logs" on public.mb_page_audit_logs for insert to authenticated with check (public.is_admin());

-- 7. Head Office Works
create table if not exists public.head_office_works (
  id uuid primary key default gen_random_uuid(),
  task_type text not null check (task_type in ('Letter to line department', 'Report preparation', 'Report verification', 'Meeting', 'Other')),
  title text not null,
  description text,
  department text,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  assigned_date date not null default current_date,
  due_date date,
  status text not null default 'Pending' check (status in ('Pending', 'In progress', 'Sent', 'Awaiting reply', 'Closed')),
  remarks text,
  letter_no text,
  letter_date date,
  letter_brief text,
  follow_up_days int,
  follow_up_date date,
  attachments jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.head_office_works enable row level security;
create policy "Authenticated read head_office_works" on public.head_office_works for select to authenticated using (true);
create policy "Admin manage head_office_works" on public.head_office_works for all to authenticated using (public.is_admin());

-- 8. Reminders & Google Calendar Links
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null check (category in ('field_visit', 'wamis_bill', 'pending_payment', 'head_office', 'follow_up')),
  due_date timestamptz not null,
  linked_entity_type text,
  linked_entity_id uuid,
  google_event_id text,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.reminders enable row level security;
create policy "Authenticated read reminders" on public.reminders for select to authenticated using (true);
create policy "Admin manage reminders" on public.reminders for all to authenticated using (public.is_admin());

-- 9. Storage Bucket for Attachments (Photos & PDFs)
insert into storage.buckets (id, name, public)
values ('officer-attachments', 'officer-attachments', false)
on conflict (id) do nothing;

create policy "Authenticated read attachments"
  on storage.objects for select to authenticated
  using (bucket_id = 'officer-attachments');

create policy "Admin upload/delete attachments"
  on storage.objects for all to authenticated
  using (bucket_id = 'officer-attachments' and public.is_admin());

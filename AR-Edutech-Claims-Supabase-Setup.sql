-- AR Edutech Claims: private cloud database + receipt storage
-- Run this entire script once in Supabase Dashboard > SQL Editor.

create table if not exists public.claim_expenses (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists claim_expenses_user_updated_idx
  on public.claim_expenses (user_id, updated_at desc);

alter table public.claim_expenses enable row level security;

drop policy if exists "claim_expenses_select_own" on public.claim_expenses;
drop policy if exists "claim_expenses_insert_own" on public.claim_expenses;
drop policy if exists "claim_expenses_update_own" on public.claim_expenses;
drop policy if exists "claim_expenses_delete_own" on public.claim_expenses;

create policy "claim_expenses_select_own"
  on public.claim_expenses for select to authenticated
  using (auth.uid() = user_id);

create policy "claim_expenses_insert_own"
  on public.claim_expenses for insert to authenticated
  with check (auth.uid() = user_id);

create policy "claim_expenses_update_own"
  on public.claim_expenses for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "claim_expenses_delete_own"
  on public.claim_expenses for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.claim_expenses to authenticated;

-- Private bucket for receipt images. The app stores receipt metadata in the table
-- and stores image files under: <user-id>/<expense-id>.<extension>
insert into storage.buckets (id, name, public, file_size_limit)
values ('claim-receipts', 'claim-receipts', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists "claim_receipts_read_own" on storage.objects;
drop policy if exists "claim_receipts_insert_own" on storage.objects;
drop policy if exists "claim_receipts_update_own" on storage.objects;
drop policy if exists "claim_receipts_delete_own" on storage.objects;

create policy "claim_receipts_read_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'claim-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "claim_receipts_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'claim-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "claim_receipts_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'claim-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'claim-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "claim_receipts_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'claim-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

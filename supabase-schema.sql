-- Run this entire script in Supabase > SQL Editor.
-- The table is private per signed-in user. The browser uses only the public anon key.
create table if not exists public.claim_expenses (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  transaction_date date not null,
  category text not null,
  purchase_source text not null default '',
  particulars text not null default '',
  purpose text not null default '',
  amount numeric(14,2) not null default 0,
  distance numeric(12,2),
  transaction_timestamp timestamptz,
  updated_at timestamptz not null default now(),
  receipt_name text,
  receipt_data text,
  receipt_width integer,
  receipt_height integer,
  is_deleted boolean not null default false,
  primary key (user_id, id)
);

alter table public.claim_expenses enable row level security;

drop policy if exists "Users can read their own claim expenses" on public.claim_expenses;
drop policy if exists "Users can insert their own claim expenses" on public.claim_expenses;
drop policy if exists "Users can update their own claim expenses" on public.claim_expenses;

create policy "Users can read their own claim expenses"
on public.claim_expenses for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert their own claim expenses"
on public.claim_expenses for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own claim expenses"
on public.claim_expenses for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

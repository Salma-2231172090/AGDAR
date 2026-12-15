create table public.budget_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  monthly_salary_fils bigint,
  new_installment_amount_fils bigint,
  new_installment_term_months integer,
  updated_at timestamptz not null default now(),
  constraint budget_settings_salary_range
    check (monthly_salary_fils is null or monthly_salary_fils between 0 and 9007199254740991),
  constraint budget_settings_new_installment_pair
    check (
      (new_installment_amount_fils is null and new_installment_term_months is null)
      or (
        new_installment_amount_fils between 1 and 9007199254740991
        and new_installment_term_months between 1 and 600
      )
    )
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  monthly_amount_fils bigint not null check (monthly_amount_fils between 1 and 9007199254740991),
  created_at timestamptz not null default now()
);

create table public.installments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  kind text not null check (kind in ('personal-finance', 'vehicle', 'housing', 'card', 'other')),
  monthly_amount_fils bigint not null check (monthly_amount_fils between 1 and 9007199254740991),
  final_payment_date date not null,
  created_at timestamptz not null default now()
);

create table public.what_if_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  monthly_amount_fils bigint not null check (monthly_amount_fils between 1 and 9007199254740991),
  term_months integer not null check (term_months between 1 and 600),
  created_at timestamptz not null default now()
);

create index expenses_user_id_idx on public.expenses (user_id);
create index installments_user_id_idx on public.installments (user_id);
create index what_if_options_user_id_idx on public.what_if_options (user_id);

alter table public.budget_settings enable row level security;
alter table public.expenses enable row level security;
alter table public.installments enable row level security;
alter table public.what_if_options enable row level security;

grant select, insert, update, delete on public.budget_settings to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.installments to authenticated;
grant select, insert, update, delete on public.what_if_options to authenticated;

create policy budget_settings_select_own
  on public.budget_settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy budget_settings_insert_own
  on public.budget_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy budget_settings_update_own
  on public.budget_settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy budget_settings_delete_own
  on public.budget_settings for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy expenses_select_own
  on public.expenses for select to authenticated
  using ((select auth.uid()) = user_id);
create policy expenses_insert_own
  on public.expenses for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy expenses_update_own
  on public.expenses for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy expenses_delete_own
  on public.expenses for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy installments_select_own
  on public.installments for select to authenticated
  using ((select auth.uid()) = user_id);
create policy installments_insert_own
  on public.installments for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy installments_update_own
  on public.installments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy installments_delete_own
  on public.installments for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy what_if_options_select_own
  on public.what_if_options for select to authenticated
  using ((select auth.uid()) = user_id);
create policy what_if_options_insert_own
  on public.what_if_options for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy what_if_options_update_own
  on public.what_if_options for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy what_if_options_delete_own
  on public.what_if_options for delete to authenticated
  using ((select auth.uid()) = user_id);

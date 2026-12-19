create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now(),
  constraint todos_text_not_empty check (length(btrim(text)) > 0)
);

alter table public.todos enable row level security;

grant select, insert, delete on table public.todos to authenticated;
revoke all on table public.todos from anon;

drop policy if exists "Users can read their own todos" on public.todos;
drop policy if exists "Users can create their own todos" on public.todos;
drop policy if exists "Users can delete their own todos" on public.todos;

create or replace function public.set_todo_user_id()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.user_id := (select auth.uid());
  return new;
end;
$$;

drop trigger if exists set_todo_user_id on public.todos;

create trigger set_todo_user_id
before insert on public.todos
for each row
execute function public.set_todo_user_id();

create policy "Users can read their own todos"
on public.todos
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own todos"
on public.todos
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own todos"
on public.todos
for delete
to authenticated
using ((select auth.uid()) = user_id);

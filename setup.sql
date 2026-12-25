-- Run once in Supabase: SQL Editor. Put your webhook URL below first.
-- Do NOT upload this file to GitHub after adding the webhook.
create extension if not exists pg_net;

create table public.wishes (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 1 and 24),
  wish text not null check (char_length(trim(wish)) between 1 and 200),
  created_at timestamptz not null default now()
);

-- visitors can read and add wishes, but not edit or delete them
alter table public.wishes enable row level security;
revoke all on public.wishes from anon, authenticated;
grant select on public.wishes to anon;
grant insert (name, wish) on public.wishes to anon;
create policy "read wishes" on public.wishes for select to anon using (true);
create policy "add wishes" on public.wishes for insert to anon with check (true);

create function public.on_new_wish() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- spam limit: 5 wishes per minute for the whole site
  if (select count(*) from public.wishes
      where created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Too many wishes, try again soon';
  end if;

  perform net.http_post(
    url := 'https://discord.com/api/webhooks/1586128277683306589/dvhqHhWNLLZymmjNCx3jYSK64Luh3Og2x9KFwvuAm1-iE6sbpCMAI5oM3rIciJyBL8EM',
    body := jsonb_build_object(
      'content', '🎄 New wish from ' || new.name || ': ' || new.wish,
      'allowed_mentions', jsonb_build_object('parse', jsonb_build_array())
    )
  );
  return new;
end $$;

create trigger new_wish before insert on public.wishes
for each row execute function public.on_new_wish();

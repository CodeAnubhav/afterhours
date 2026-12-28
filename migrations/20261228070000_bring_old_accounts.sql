-- The first accounts were made with an email code, before Google was the only way in, and Amplify does not join
-- the two by itself. So when Google confirms the same email, everything moves to the new sign-in, once.
create table public.old_accounts (email text primary key, old_id text not null unique);
alter table public.old_accounts enable row level security;
revoke all on public.old_accounts from public, anon, authenticated;
insert into public.old_accounts select lower(email), id from auth."user" where "emailVerified";

create function public.bring_over() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me text := auth.uid(); was text; p profiles;
begin
  -- only an email that is confirmed on the account signed in now; taking the row first means two open tabs can't both do it
  delete from old_accounts o using auth."user" u
    where u.id = me and u."emailVerified" and o.email = lower(u.email) and o.old_id <> me returning o.old_id into was;
  if was is null then return; end if;
  insert into blocked (user_id) select me from blocked where user_id = was on conflict do nothing;
  update admins set user_id = me where user_id = was and not exists (select 1 from admins where user_id = me);
  select * into p from profiles where id = was;
  if p.id is null then return; end if;
  p.id := me; p.last_seen := now();
  insert into profiles select p.*;
  update photos set user_id = me where user_id = was;
  update matches set a = least(me, case when a = was then b else a end), b = greatest(me, case when a = was then b else a end) where was in (a, b);
  update first_answers set user_id = me where user_id = was;
  update decisions set user_id = me where user_id = was;
  update messages set sender = me where sender = was;
  update typing set user_id = me where user_id = was;
  update reports set reporter = me where reporter = was;
  update reports set reported = me where reported = was;
  delete from profiles where id = was;
end $$;
revoke execute on function public.bring_over() from public, anon, authenticated;

create or replace function public.me() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p profiles; ended record; out jsonb;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  update profiles set last_seen = now() where id = auth.uid() returning * into p;
  if p.id is null then
    perform bring_over();
    select * into p from profiles where id = auth.uid();
  end if;
  perform tick();
  out := jsonb_build_object('id', auth.uid(), 'live', (select live from settings), 'is_admin', is_admin(), 'joined', p.id is not null);
  if p.id is null then return out; end if;
  select m.id, q.name into ended from matches m join profiles q on q.id = case when m.a = p.id then m.b else m.a end
    where p.id in (m.a, m.b) and m.state = 'closed' and m.closed_at > now() - interval '24 hours' order by m.closed_at desc limit 1;
  return out || jsonb_build_object('name', p.name, 'age', age_of(p.dob), 'gender', p.gender, 'meet', p.meet,
    'intention', p.intention, 'zone', p.zone, 'age_min', p.age_min, 'age_max', p.age_max, 'answers', p.answers,
    'status', p.status, 'note', p.note, 'paused', p.paused,
    'ended', case when ended.id is null then null else jsonb_build_object('id', ended.id, 'name', ended.name) end);
end $$;

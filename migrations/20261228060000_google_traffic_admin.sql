-- Live selfie pose, where people come from, a fuller admin page, and lighter chat checks.

alter table public.profiles add column pose int, add column source text, add column medium text, add column campaign text;

-- Daily totals only. No person, device or IP address is stored here.
create table public.traffic (
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  source text not null, medium text not null default '', campaign text not null default '',
  step text not null check (step in ('visit','start','form')),
  n int not null default 0,
  primary key (day, source, medium, campaign, step)
);
alter table public.traffic enable row level security;

create function public.tidy(t text) returns text language sql immutable set search_path = public, pg_temp as
$$ select left(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9_.-]', '', 'g'), 40) $$;

-- The only function a signed-out visitor can call. It adds one to a daily total and returns nothing.
create function public.track(p_step text, p_source text, p_medium text default '', p_campaign text default '')
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date; s text := coalesce(nullif(tidy(p_source), ''), 'direct'); m text := tidy(p_medium); c text := tidy(p_campaign);
  agent text := nullif(current_setting('request.headers', true), '')::jsonb->>'user-agent';
begin
  if agent ~* 'bot|crawl|spider|slurp|headless|phantom|curl|wget|python|scrapy|okhttp|go-http|facebookexternalhit|preview' then return; end if;
  if (select sum(n) from traffic where day = d) >= 50000 then return; end if;
  if p_step not in ('visit','start','form') then return; end if;
  -- made-up links can't fill the table: after 300 different ones in a day, the rest count as "other"
  if not exists (select 1 from traffic where day = d and source = s and medium = m and campaign = c and step = p_step)
     and (select count(*) from traffic where day = d) >= 300 then s := 'other'; m := ''; c := ''; end if;
  insert into traffic values (d, s, m, c, p_step, 1) on conflict (day, source, medium, campaign, step) do update set n = traffic.n + 1;
end $$;

-- How often one person may do something in a day. Stops a script from hammering the slow parts.
create table public.limits (user_id text references auth."user"(id) on delete cascade, day date not null default current_date, what text not null, n int not null default 1, primary key (user_id, day, what));
alter table public.limits enable row level security;
create function public.at_most(p_what text, p_max int) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c int;
begin
  insert into limits (user_id, what) values (auth.uid(), p_what) on conflict (user_id, day, what) do update set n = limits.n + 1 returning n into c;
  if c > p_max then raise exception 'Aaj ke liye bahut baar ho gaya. Kal try karo.'; end if;
end $$;

drop function public.join_waitlist(text,date,text,text[],text,text);
create function public.join_waitlist(p_name text, p_dob date, p_gender text, p_meet text[], p_intention text, p_zone text,
  p_source text default null, p_medium text default null, p_campaign text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  -- only Google can create accounts, and Google has checked the email
  if not exists (select 1 from auth."user" where id = auth.uid() and "emailVerified") then raise exception 'Pehle Google se sign in karo.'; end if;
  if exists (select 1 from blocked where user_id = auth.uid()) then raise exception 'This account can''t join afterhours.'; end if;
  if age_of(p_dob) < 18 then raise exception 'afterhours is only for people who are 18 or older.'; end if;
  if age_of(p_dob) > 99 then raise exception 'Please check your date of birth.'; end if;
  insert into profiles (id, name, dob, gender, meet, intention, zone, source, medium, campaign)
    values (auth.uid(), trim(p_name), p_dob, p_gender, p_meet, p_intention, p_zone, coalesce(nullif(tidy(p_source), ''), 'direct'), tidy(p_medium), tidy(p_campaign))
  on conflict (id) do nothing;
end $$;

-- The database picks how many fingers to show, so an old selfie won't have the right number.
create function public.new_pose() returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare p int;
begin
  perform at_most('pose', 40);
  update profiles set pose = (array[1,2,3,4,5])[1 + (coalesce(pose, 0) + floor(random() * 4)::int) % 5] where id = auth.uid() and status = 'waitlist' returning pose into p;
  if p is null then raise exception 'Your photos are locked now.'; end if;
  return p;
end $$;

create or replace function public.save_photo(p_kind text, p_data text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and status = 'waitlist') then raise exception 'Your photos are locked now.'; end if;
  perform at_most('photo', 60);
  if length(p_data) > 2000000 or left(p_data, 4) <> '/9j/' then raise exception 'That photo can''t be used. Try another one.'; end if;
  insert into photos values (auth.uid(), p_kind, decode(p_data, 'base64'))
    on conflict (user_id, kind) do update set jpg = excluded.jpg;
end $$;

-- "s" changes when the match itself changes, "v" also changes with every message, so a phone fetches only what it needs.
create or replace function public.news(p_match uuid) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m matches; ready boolean; s text;
begin
  perform tick();
  select * into m from matches where id = p_match and auth.uid() in (a, b);
  if m.id is null then return jsonb_build_object('v', 'gone', 's', 'gone', 'typing', false); end if;
  ready := both_answered(m.id); s := concat_ws('-', m.state, ready);
  return jsonb_build_object('s', s, 'v', concat_ws('-', s, case when ready then (select max(id) from messages where match_id = m.id) end),
    'typing', ready and exists (select 1 from typing where match_id = m.id and user_id <> auth.uid() and at > now() - interval '6 seconds'));
end $$;

create or replace function public.admin_home() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare since date := (now() at time zone 'Asia/Kolkata')::date - 29;
begin
  perform need_admin();
  return jsonb_build_object('live', (select live from settings),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', age_of(p.dob), 'gender', p.gender, 'meet', p.meet, 'zone', p.zone,
        'intention', p.intention, 'status', p.status, 'email', u.email, 'answers', p.answers, 'age_min', p.age_min, 'age_max', p.age_max, 'paused', p.paused, 'pose', p.pose,
        'source', p.source, 'medium', p.medium, 'campaign', p.campaign, 'joined', p.created_at, 'approved', p.approved_at, 'seen', p.last_seen) order by p.created_at desc), '[]')
      from profiles p join auth."user" u on u.id = p.id),
    'pairs', (select coalesce(jsonb_agg(jsonb_build_object('a', a, 'b', b, 'state', state, 'at', starts_at,
        'answered', both_answered(id)) order by starts_at desc), '[]') from matches),
    'reports', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at), '[]') from reports r where reviewed_at is null),
    'traffic', (select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]') from traffic t where day >= since),
    'matches', (select count(*) from matches), 'both_wrote', (select count(*) from (select match_id from first_answers group by 1 having count(*) = 2) z),
    'kept', (select count(*) from (select match_id from decisions where choice = 'keep' group by 1 having count(*) = 2) z));
end $$;

revoke all on public.traffic, public.limits from public, anon, authenticated;
revoke execute on function public.tidy(text), public.at_most(text,int), public.track(text,text,text,text), public.new_pose(),
  public.join_waitlist(text,date,text,text[],text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.track(text,text,text,text) to anon, authenticated;
grant execute on function public.new_pose(), public.join_waitlist(text,date,text,text[],text,text,text,text,text) to authenticated;

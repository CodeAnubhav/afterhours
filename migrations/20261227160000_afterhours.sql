-- afterhours: tables, rules and matching. Amplify applies this file by itself on deploy.
-- Never edit it after a deploy. Add a new file in this folder instead.
-- Nobody can read or write tables directly. The app only calls the functions
-- marked "app" below, and each one checks who is asking.

create table public.settings (
  one boolean primary key default true check (one),
  live boolean not null default false,
  last_run timestamptz not null default now()
);
insert into public.settings default values;

create table public.profiles (
  id text primary key references auth."user"(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  dob date not null,
  gender text not null check (gender in ('woman','man','nonbinary')),
  meet text[] not null check (cardinality(meet) > 0 and meet <@ array['woman','man','nonbinary']),
  intention text not null check (intention in ('friends','dating')),
  zone text not null check (char_length(zone) <= 40),
  age_min int not null default 18 check (age_min >= 18),
  age_max int not null default 35 check (age_max <= 99),
  answers jsonb not null default '{}',
  status text not null default 'waitlist' check (status in ('waitlist','review','approved','banned')),
  note text,
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  last_seen timestamptz not null default now(),
  check (age_min <= age_max)
);

create table public.admins (user_id text primary key references auth."user"(id) on delete cascade);
-- People who were banned, or deleted their account with a report still open. They can't rejoin.
create table public.blocked (user_id text primary key, created_at timestamptz not null default now());

-- photo, a tiny blurred copy (shown before both answer), and the selfie
create table public.photos (
  user_id text references public.profiles(id) on delete cascade,
  kind text check (kind in ('photo','blur','selfie')),
  jpg bytea not null check (octet_length(jpg) <= 1500000),
  primary key (user_id, kind)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  a text not null references public.profiles(id) on delete cascade,
  b text not null references public.profiles(id) on delete cascade,
  score numeric not null,
  question text not null,
  state text not null default 'open' check (state in ('open','going','closed')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  closed_at timestamptz,
  check (a < b), unique (a, b)
);
create index on public.matches (a, state);
create index on public.matches (b, state);

create table public.first_answers (
  match_id uuid references public.matches(id) on delete cascade,
  user_id text references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  primary key (match_id, user_id)
);
create table public.decisions (
  match_id uuid references public.matches(id) on delete cascade,
  user_id text references public.profiles(id) on delete cascade,
  choice text not null check (choice in ('keep','move')),
  primary key (match_id, user_id)
);
create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  sender text not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.messages (match_id, id);
create index on public.messages (sender, created_at);
create index on public.first_answers (user_id);
create index on public.decisions (user_id);

create table public.typing (
  match_id uuid references public.matches(id) on delete cascade,
  user_id text references public.profiles(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (match_id, user_id)
);
create index on public.typing (user_id);

-- The chat is copied into the report, so deleting an account can't erase evidence.
create table public.reports (
  id bigint generated always as identity primary key,
  reporter text references public.profiles(id) on delete set null,
  reported text references public.profiles(id) on delete set null,
  reporter_name text, reported_name text,
  reason text not null check (char_length(reason) <= 60),
  details text check (char_length(details) <= 1000),
  chat jsonb not null default '[]',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index on public.reports (reporter);
create index on public.reports (reported);

alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.matches enable row level security;
alter table public.first_answers enable row level security;
alter table public.decisions enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocked enable row level security;
alter table public.photos enable row level security;
alter table public.typing enable row level security;

-- ---------- helpers (not callable from the app) ----------
create function public.is_admin() returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;

create function public.need_admin() returns void language plpgsql stable security definer set search_path = public, pg_temp as
$$ begin if not is_admin() then raise exception 'Only the afterhours team can do that.'; end if; end $$;

create function public.age_of(d date) returns int language sql stable set search_path = public, pg_temp as
$$ select extract(year from age((now() at time zone 'Asia/Kolkata')::date, d))::int $$;

create function public.shared(x jsonb, y jsonb, k text) returns jsonb language sql immutable set search_path = public, pg_temp as
$$ select coalesce(jsonb_agg(v), '[]') from (
     select jsonb_array_elements_text(coalesce(x->k,'[]')) v
     intersect select jsonb_array_elements_text(coalesce(y->k,'[]'))) s $$;

-- 0 to 1: three things in common counts as full marks
create function public.closeness(x jsonb, y jsonb, k text) returns numeric language sql immutable set search_path = public, pg_temp as
$$ select least(1, jsonb_array_length(shared(x,y,k))::numeric
     / greatest(1, least(3, jsonb_array_length(coalesce(x->k,'[]')), jsonb_array_length(coalesce(y->k,'[]'))))) $$;

-- Out of 100: personality 35, lifestyle 25, places 20, music 20. Change the numbers here.
create function public.match_score(x jsonb, y jsonb) returns numeric language sql immutable set search_path = public, pg_temp as
$$ select
    15 * closeness(x,y,'topics') + 8 * closeness(x,y,'sunday')
    + case when x->>'pace' = y->>'pace' then 6 else 2 end
    + case when x->>'talk' = 'listener' and y->>'talk' = 'listener' then 2 else 6 end
    + 15 * closeness(x,y,'evenings')
    + case when x->>'drink' = y->>'drink' then 5 else 2 end
    + case when x->>'food' = y->>'food' then 5 else 2 end
    + 20 * closeness(x,y,'places') + 20 * closeness(x,y,'music') $$;

create function public.next_eight() returns timestamptz language plpgsql stable set search_path = public, pg_temp as $$
declare t timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '20 hours') at time zone 'Asia/Kolkata';
begin
  while t < now() + interval '12 hours' loop t := t + interval '1 day'; end loop;
  return t;
end $$;

create function public.both_answered(m uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select count(*) = 2 from first_answers where match_id = m $$;

create function public.my_match(m uuid) returns public.matches language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r matches;
begin
  select * into r from matches where id = m and auth.uid() in (a, b) and state <> 'closed';
  if r.id is null then raise exception 'This chat has ended.'; end if;
  return r;
end $$;

-- ---------- the 8 pm job ----------
create function public.run_daily() returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; used text[] := '{}'; made int := 0;
  questions text[] := array[
    'Is hafte ki sabse chhoti si acchi cheez kya thi?',
    'Delhi mein kahan jaate ho jab kisi se milna na ho?',
    '15 saal ki age mein jo pasand tha, aur aaj bhi chupke se pasand hai?',
    'Phone band, poora Wednesday free. Kya karoge?',
    'Kisi ajnabi ko khud ko samjhana ho, toh kaunsa gaana sunaoge?',
    '200 rupaye se kam mein sabse accha khaana kahan mila?',
    'Dost tumhare paas kis cheez ke liye aate hain?',
    'Is saal kis baat par tumhari soch badli?',
    'Kharab din ke baad ek acchi shaam kaisi dikhti hai?',
    'Bachpan ki kaunsi jagah kisi ko sabse pehle dikhaoge?',
    'Kis cheez par chupchaap proud ho?',
    'Log tumse kya poochhein, yeh mann karta hai?',
    'Kya seekhna hai jo baar baar taal dete ho?',
    'Kisi ajnabi ne sabse acchi cheez kya ki tumhare liye?'];
begin
  perform pg_advisory_xact_lock(8008);
  if not (select live from settings) then return 0; end if;

  update matches m set
    state = case when (select count(*) from decisions d where d.match_id = m.id and d.choice = 'keep') = 2
                 then 'going' else 'closed' end,
    closed_at = case when (select count(*) from decisions d where d.match_id = m.id and d.choice = 'keep') = 2
                 then null else now() end
  where state = 'open' and expires_at <= now() + interval '5 minutes';

  for r in
    with pool as (
      select p.*, age_of(p.dob) as age,
        least(20, 4 * extract(epoch from now() - coalesce(
          (select max(starts_at) from matches m where p.id in (m.a, m.b)), p.approved_at, now())) / 86400) as waiting
      from profiles p
      where p.status = 'approved' and not p.paused and p.last_seen > now() - interval '3 days'
        and not exists (select 1 from matches m where p.id in (m.a, m.b) and m.state <> 'closed')
        and not exists (select 1 from reports x where x.reported = p.id and x.reviewed_at is null)
    )
    select x.id as a, y.id as b, match_score(x.answers, y.answers) as score
    from pool x join pool y on x.id < y.id
    where x.intention = y.intention
      and x.gender = any(y.meet) and y.gender = any(x.meet)
      and x.age between y.age_min and y.age_max and y.age between x.age_min and x.age_max
      and jsonb_array_length(shared(x.answers, y.answers, 'zones')) > 0
      and jsonb_array_length(shared(x.answers, y.answers, 'languages')) > 0
      and not exists (select 1 from matches m where m.a = x.id and m.b = y.id)
    order by match_score(x.answers, y.answers) + x.waiting + y.waiting desc, random()
  loop
    if r.a = any(used) or r.b = any(used) then continue; end if;
    insert into matches (a, b, score, question, expires_at)
      values (r.a, r.b, r.score, questions[1 + floor(random() * array_length(questions,1))::int], next_eight());
    used := used || r.a || r.b; made := made + 1;
  end loop;
  return made;
end $$;

-- There is no scheduler. The first person to use the app after 8 pm runs the job for everyone.
create function public.tick() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare eight timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '20 hours') at time zone 'Asia/Kolkata';
begin
  if eight > now() then eight := eight - interval '1 day'; end if;
  if not exists (select 1 from settings where live and last_run < eight) then return; end if;
  perform pg_advisory_xact_lock(8008);
  update settings set last_run = now() where live and last_run < eight; -- a second caller waits above, then changes nothing here
  if found then perform run_daily(); end if;
end $$;

-- ---------- app: my account ----------
create function public.me() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p profiles; ended record; out jsonb;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  update profiles set last_seen = now() where id = auth.uid() returning * into p;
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

create function public.join_waitlist(p_name text, p_dob date, p_gender text, p_meet text[], p_intention text, p_zone text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  if exists (select 1 from blocked where user_id = auth.uid()) then raise exception 'This account can''t join afterhours.'; end if;
  if age_of(p_dob) < 18 then raise exception 'afterhours is only for people who are 18 or older.'; end if;
  if age_of(p_dob) > 99 then raise exception 'Please check your date of birth.'; end if;
  insert into profiles (id, name, dob, gender, meet, intention, zone)
    values (auth.uid(), trim(p_name), p_dob, p_gender, p_meet, p_intention, p_zone)
  on conflict (id) do nothing;
end $$;

create function public.save_answers(p_answers jsonb, p_age_min int, p_age_max int)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare k text; clean jsonb := '{}';
begin
  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 6000 then raise exception 'Those answers are too long.'; end if;
  foreach k in array array['topics','sunday','evenings','places','music','languages','zones'] loop
    if p_answers ? k then
      if jsonb_typeof(p_answers->k) <> 'array' or exists (select 1 from jsonb_array_elements(p_answers->k) e where jsonb_typeof(e) <> 'string')
        then raise exception 'Something in your answers was not readable.'; end if;
      clean := clean || jsonb_build_object(k, p_answers->k);
    end if;
  end loop;
  foreach k in array array['pace','talk','food','drink','work','song','about'] loop
    if p_answers ? k then clean := clean || jsonb_build_object(k, left(p_answers->>k, 300)); end if;
  end loop;
  update profiles set answers = clean, age_min = p_age_min, age_max = p_age_max
    where id = auth.uid() and status <> 'banned';
end $$;

create function public.submit_profile() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare p profiles; k text;
begin
  select * into p from profiles where id = auth.uid();
  if p.id is null or p.status <> 'waitlist' then raise exception 'Your profile has already been sent.'; end if;
  foreach k in array array['topics','sunday','evenings','places','music','languages','zones'] loop
    if jsonb_array_length(coalesce(p.answers->k,'[]')) = 0 then raise exception 'Some questions are still blank.'; end if;
  end loop;
  foreach k in array array['pace','talk','food','drink'] loop
    if coalesce(p.answers->>k,'') = '' then raise exception 'Some questions are still blank.'; end if;
  end loop;
  if (select count(*) from photos where user_id = p.id) < 3 then raise exception 'Add both your photo and your selfie.'; end if;
  update profiles set status = 'review', note = null where id = p.id;
end $$;

create function public.set_paused(p_paused boolean) returns void language sql security definer set search_path = public, pg_temp as
$$ update profiles set paused = p_paused where id = auth.uid() $$;

-- Removes everything except the sign-in email, which only the admin console can delete.
create function public.delete_me() returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into blocked (user_id) select id from profiles p where id = auth.uid()
    and (status = 'banned' or exists (select 1 from reports where reported = p.id and reviewed_at is null)) on conflict do nothing;
  delete from admins where user_id = auth.uid();
  delete from profiles where id = auth.uid();
end $$;

-- ---------- app: tonight's letter ----------
create function public.tonight() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m matches; o profiles; mine profiles; ready boolean;
begin
  perform tick();
  if not (select live from settings) then return null; end if;
  select * into mine from profiles where id = auth.uid() and status = 'approved';
  if mine.id is null then return null; end if;
  select * into m from matches where mine.id in (a, b) and state <> 'closed' order by starts_at desc limit 1;
  if m.id is null then return null; end if;
  select * into o from profiles where id = case when m.a = mine.id then m.b else m.a end;
  ready := both_answered(m.id);
  return jsonb_build_object('id', m.id, 'state', m.state, 'question', m.question, 'starts_at', m.starts_at, 'expires_at', m.expires_at,
    'name', o.name, 'age', age_of(o.dob), 'zone', o.zone, 'intention', o.intention,
    'about', o.answers->>'about', 'song', o.answers->>'song', 'pace', o.answers->>'pace', 'talk', o.answers->>'talk',
    'shared', jsonb_build_object('places', shared(mine.answers,o.answers,'places'), 'music', shared(mine.answers,o.answers,'music'),
      'topics', shared(mine.answers,o.answers,'topics'), 'evenings', shared(mine.answers,o.answers,'evenings')),
    'my_answer', (select body from first_answers where match_id = m.id and user_id = mine.id),
    'their_answer', case when ready then (select body from first_answers where match_id = m.id and user_id = o.id) end,
    'photo', case when ready then o.id || '/photo.jpg' end, 'blur', o.id || '/blur.jpg',
    'my_choice', (select choice from decisions where match_id = m.id and user_id = mine.id));
end $$;

create function public.answer_first(p_match uuid, p_body text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform my_match(p_match);
  insert into first_answers values (p_match, auth.uid(), trim(p_body)) on conflict do nothing;
end $$;

create function public.chat(p_match uuid, p_after bigint) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform my_match(p_match);
  if not both_answered(p_match) then return '[]'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'mine', sender = auth.uid(), 'body', body, 'at', created_at) order by id), '[]')
    from (select * from messages where match_id = p_match and id > p_after order by id desc limit 300) t);
end $$;

create function public.send_message(p_match uuid, p_body text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform my_match(p_match);
  if not both_answered(p_match) then raise exception 'Chat opens when you have both answered.'; end if;
  if (select count(*) from messages where sender = auth.uid() and created_at > now() - interval '1 minute') >= 30
    then raise exception 'Slow down for a minute, then send again.'; end if;
  insert into messages (match_id, sender, body) values (p_match, auth.uid(), trim(p_body));
  delete from typing where match_id = p_match and user_id = auth.uid();
end $$;

-- An open chat asks this every couple of seconds. "v" changes when there is something new to fetch.
create function public.news(p_match uuid) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m matches; ready boolean;
begin
  perform tick();
  select * into m from matches where id = p_match and auth.uid() in (a, b);
  if m.id is null then return jsonb_build_object('v', 'gone', 'typing', false); end if;
  ready := both_answered(m.id);
  return jsonb_build_object('v', concat_ws('-', m.state, ready, case when ready then (select max(id) from messages where match_id = m.id) end),
    'typing', ready and exists (select 1 from typing where match_id = m.id and user_id <> auth.uid() and at > now() - interval '4 seconds'));
end $$;

create function public.im_typing(p_match uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform my_match(p_match);
  insert into typing values (p_match, auth.uid(), now()) on conflict (match_id, user_id) do update set at = now();
end $$;

create function public.decide(p_match uuid, p_choice text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (my_match(p_match)).state <> 'open' then raise exception 'You have both already chosen to keep going.'; end if;
  insert into decisions values (p_match, auth.uid(), p_choice)
    on conflict (match_id, user_id) do update set choice = excluded.choice;
end $$;

create function public.end_chat(p_match uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform my_match(p_match);
  update matches set state = 'closed', closed_at = now() where id = p_match;
end $$;

-- Works on ended chats too, so people can report afterwards.
create function public.report(p_match uuid, p_reason text, p_details text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare m matches; other text;
begin
  select * into m from matches where id = p_match and auth.uid() in (a, b);
  if m.id is null then raise exception 'We could not find that chat.'; end if;
  other := case when m.a = auth.uid() then m.b else m.a end;
  insert into reports (reporter, reported, reporter_name, reported_name, reason, details, chat)
    values (auth.uid(), other, (select name from profiles where id = auth.uid()), (select name from profiles where id = other), p_reason, p_details,
      (select coalesce(jsonb_agg(l order by n), '[]') from (
        select 0 as n, jsonb_build_object('from', p.name, 'body', f.body) l from first_answers f join profiles p on p.id = f.user_id where f.match_id = m.id
        union all select g.id, jsonb_build_object('from', p.name, 'body', g.body) from messages g join profiles p on p.id = g.sender where g.match_id = m.id) t));
  update matches set state = 'closed', closed_at = coalesce(closed_at, now()) where id = m.id;
end $$;

-- ---------- app: admin ----------
create function public.admin_home() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform need_admin();
  return jsonb_build_object('live', (select live from settings),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', age_of(p.dob), 'gender', p.gender, 'zone', p.zone,
        'intention', p.intention, 'status', p.status, 'email', u.email, 'about', p.answers->>'about', 'joined', p.created_at) order by p.created_at desc), '[]')
      from profiles p join auth."user" u on u.id = p.id),
    'reports', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at), '[]') from reports r where reviewed_at is null),
    'matches', (select count(*) from matches), 'both_wrote', (select count(*) from (select match_id from first_answers group by 1 having count(*) = 2) z),
    'kept', (select count(*) from (select match_id from decisions where choice = 'keep' group by 1 having count(*) = 2) z));
end $$;

create function public.admin_set_live(p_live boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); update settings set live = p_live, last_run = now() where one; end $$;

create function public.admin_set_status(p_user text, p_status text, p_note text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform need_admin();
  update profiles set status = p_status, note = p_note,
    approved_at = case when p_status = 'approved' then now() else approved_at end where id = p_user;
  if p_status = 'approved' then delete from photos where user_id = p_user and kind = 'selfie'; end if;
  if p_status <> 'approved' then
    update matches set state = 'closed', closed_at = now() where p_user in (a, b) and state <> 'closed';
  end if;
end $$;

create function public.admin_close_report(p_id bigint) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); update reports set reviewed_at = now() where id = p_id; end $$;

create function public.admin_run() returns int language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); return run_daily(); end $$;

-- ---------- photos ----------
create function public.can_view_photo(p_user text, p_kind text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select is_admin() or p_user = auth.uid()
     or exists (select 1 from matches m where m.state <> 'closed' and auth.uid() in (m.a, m.b)
          and p_user = case when m.a = auth.uid() then m.b else m.a end
          and (p_kind = 'blur' or p_kind = 'photo' and both_answered(m.id))) $$;

create function public.get_photo(p_path text) returns text language plpgsql stable security definer set search_path = public, pg_temp as $$
declare who text := split_part(p_path, '/', 1); k text := split_part(split_part(p_path, '/', 2), '.', 1);
begin
  if not coalesce(can_view_photo(who, k), false) then return null; end if;
  return (select translate(encode(jpg, 'base64'), E'\n', '') from photos where user_id = who and kind = k);
end $$;

-- Photos lock once sent for checking, so nobody can swap theirs after approval.
create function public.save_photo(p_kind text, p_data text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and status = 'waitlist') then raise exception 'Your photos are locked now.'; end if;
  if length(p_data) > 2000000 or left(p_data, 4) <> '/9j/' then raise exception 'That photo can''t be used. Try another one.'; end if;
  insert into photos values (auth.uid(), p_kind, decode(p_data, 'base64'))
    on conflict (user_id, kind) do update set jpg = excluded.jpg;
end $$;

-- ---------- who may call what ----------
revoke all on all tables in schema public from public, anon, authenticated;
revoke execute on function public.is_admin(),
  public.need_admin(),
  public.age_of(date),
  public.shared(jsonb,jsonb,text),
  public.closeness(jsonb,jsonb,text),
  public.match_score(jsonb,jsonb),
  public.next_eight(),
  public.both_answered(uuid),
  public.my_match(uuid),
  public.run_daily(),
  public.tick(),
  public.me(),
  public.submit_profile(),
  public.set_paused(boolean),
  public.delete_me(),
  public.tonight(),
  public.answer_first(uuid,text),
  public.chat(uuid,bigint),
  public.send_message(uuid,text),
  public.news(uuid),
  public.im_typing(uuid),
  public.decide(uuid,text),
  public.end_chat(uuid),
  public.report(uuid,text,text),
  public.admin_home(),
  public.admin_set_live(boolean),
  public.admin_set_status(text,text,text),
  public.admin_close_report(bigint),
  public.admin_run(),
  public.can_view_photo(text,text),
  public.get_photo(text),
  public.save_photo(text,text)
  from public, anon, authenticated;

grant execute on function public.me(), public.join_waitlist(text,date,text,text[],text,text), public.save_answers(jsonb,int,int),
  public.submit_profile(), public.set_paused(boolean), public.delete_me(), public.tonight(), public.answer_first(uuid,text),
  public.chat(uuid,bigint), public.send_message(uuid,text), public.decide(uuid,text), public.end_chat(uuid), public.report(uuid,text,text),
  public.admin_home(), public.admin_set_live(boolean), public.admin_set_status(text,text,text), public.admin_close_report(bigint), public.admin_run(),
  public.news(uuid), public.im_typing(uuid), public.get_photo(text), public.save_photo(text,text) to authenticated;

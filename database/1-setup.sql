-- afterhours: tables, rules and matching. Run once in Supabase > SQL Editor.
-- Nobody can read or write tables directly. The app only calls the functions
-- marked "app" below, and each one checks who is asking.

create table public.settings (
  one boolean primary key default true check (one),
  live boolean not null default false
);
insert into public.settings default values;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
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

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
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
  user_id uuid references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  primary key (match_id, user_id)
);
create table public.decisions (
  match_id uuid references public.matches(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  choice text not null check (choice in ('keep','move')),
  primary key (match_id, user_id)
);
create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.messages (match_id, id);

-- The chat is copied into the report, so deleting an account can't erase evidence.
create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles(id) on delete set null,
  reported uuid references public.profiles(id) on delete set null,
  reporter_name text, reported_name text,
  reason text not null check (char_length(reason) <= 60),
  details text check (char_length(details) <= 1000),
  chat jsonb not null default '[]',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.matches enable row level security;
alter table public.first_answers enable row level security;
alter table public.decisions enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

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
declare r record; used uuid[] := '{}'; made int := 0;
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

-- ---------- app: my account ----------
create function public.me() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p profiles; ended record; out jsonb;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  update profiles set last_seen = now() where id = auth.uid() returning * into p;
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
  if (select count(*) from storage.objects where bucket_id = 'photos'
      and name in (p.id || '/photo.jpg', p.id || '/blur.jpg', p.id || '/selfie.jpg')) < 3 then raise exception 'Add both your photo and your selfie.'; end if;
  update profiles set status = 'review', note = null where id = p.id;
end $$;

create function public.set_paused(p_paused boolean) returns void language sql security definer set search_path = public, pg_temp as
$$ update profiles set paused = p_paused where id = auth.uid() $$;

create function public.delete_me() returns void language sql security definer set search_path = public, pg_temp as
$$ delete from auth.users where id = auth.uid() $$;

-- ---------- app: tonight's letter ----------
create function public.tonight() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare m matches; o profiles; mine profiles; ready boolean;
begin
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
declare m matches; other uuid;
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
create function public.admin_home() returns jsonb language plpgsql stable security definer set search_path = public, auth, pg_temp as $$
begin
  perform need_admin();
  return jsonb_build_object('live', (select live from settings),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'age', age_of(p.dob), 'gender', p.gender, 'zone', p.zone,
        'intention', p.intention, 'status', p.status, 'email', u.email, 'about', p.answers->>'about', 'joined', p.created_at) order by p.created_at desc), '[]')
      from profiles p join auth.users u on u.id = p.id),
    'reports', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at), '[]') from reports r where reviewed_at is null),
    'matches', (select count(*) from matches), 'both_wrote', (select count(*) from (select match_id from first_answers group by 1 having count(*) = 2) z),
    'kept', (select count(*) from (select match_id from decisions where choice = 'keep' group by 1 having count(*) = 2) z));
end $$;

create function public.admin_set_live(p_live boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); update settings set live = p_live where one; end $$;

create function public.admin_set_status(p_user uuid, p_status text, p_note text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform need_admin();
  update profiles set status = p_status, note = p_note,
    approved_at = case when p_status = 'approved' then now() else approved_at end where id = p_user;
  if p_status <> 'approved' then
    update matches set state = 'closed', closed_at = now() where p_user in (a, b) and state <> 'closed';
  end if;
end $$;

create function public.admin_close_report(p_id bigint) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); update reports set reviewed_at = now() where id = p_id; end $$;

create function public.admin_run() returns int language plpgsql security definer set search_path = public, pg_temp as $$
begin perform need_admin(); return run_daily(); end $$;

-- ---------- photos ----------
-- Three files per person: photo, a tiny blurred copy (shown before both answer), and the selfie.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', false, 2000000, array['image/jpeg']);

create function public.can_view_photo(path text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select is_admin() or split_part(path,'/',1) = auth.uid()::text
     or exists (select 1 from matches m where m.state <> 'closed' and auth.uid() in (m.a, m.b)
          and (path = (case when m.a = auth.uid() then m.b else m.a end) || '/blur.jpg'
            or both_answered(m.id) and path = (case when m.a = auth.uid() then m.b else m.a end) || '/photo.jpg')) $$;

-- Photos lock once sent for checking, so nobody can swap theirs after approval.
create function public.can_change_photo(path text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select path in (auth.uid() || '/photo.jpg', auth.uid() || '/blur.jpg', auth.uid() || '/selfie.jpg')
     and exists (select 1 from profiles where id = auth.uid() and status = 'waitlist') $$;

create policy "afterhours view" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.can_view_photo(name));
create policy "afterhours add" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.can_change_photo(name));
create policy "afterhours replace" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and public.can_change_photo(name)) with check (bucket_id = 'photos' and public.can_change_photo(name));
create policy "afterhours remove" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (public.is_admin() or split_part(name,'/',1) = auth.uid()::text));

-- ---------- live chat ----------
-- When something happens in a match, both phones get an empty "poke" on a private
-- channel and then fetch the news through chat() or tonight(). The message itself is
-- never put on the channel, so the rules above still decide who can read what.
create function public.can_join_match(topic text) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists (select 1 from matches m where 'match:' || m.id = topic and m.state <> 'closed' and auth.uid() in (m.a, m.b)) $$;

create function public.poke() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    perform realtime.send('{}'::jsonb, 'poke', 'match:' || coalesce(to_jsonb(new)->>'match_id', to_jsonb(new)->>'id'), true);
  exception when others then null; -- a live-update problem must never stop a message being saved
  end;
  return null;
end $$;
create trigger poke_message after insert on public.messages for each row execute function public.poke();
create trigger poke_answer after insert on public.first_answers for each row execute function public.poke();
create trigger poke_state after update of state on public.matches for each row execute function public.poke();

create policy "afterhours listen" on realtime.messages for select to authenticated
  using (public.can_join_match((select realtime.topic())));
create policy "afterhours typing" on realtime.messages for insert to authenticated
  with check (extension = 'broadcast' and public.can_join_match((select realtime.topic())));

-- ---------- who may call what ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.me(), public.join_waitlist(text,date,text,text[],text,text), public.save_answers(jsonb,int,int),
  public.submit_profile(), public.set_paused(boolean), public.delete_me(), public.tonight(), public.answer_first(uuid,text),
  public.chat(uuid,bigint), public.send_message(uuid,text), public.decide(uuid,text), public.end_chat(uuid), public.report(uuid,text,text),
  public.admin_home(), public.admin_set_live(boolean), public.admin_set_status(uuid,text,text), public.admin_close_report(bigint), public.admin_run(),
  public.is_admin(), public.can_join_match(text), public.can_view_photo(text), public.can_change_photo(text) to authenticated;

-- A shorter profile, and matching that tries to give everyone someone each night.
-- The best pairs are made first. Then pairs are rearranged, as little as possible, to fit in anyone left over.

-- 0 to 1: how much of what two people picked is the same. Picking everything no longer helps.
create or replace function public.closeness(x jsonb, y jsonb, k text) returns numeric language sql immutable set search_path = public, pg_temp as
$$ select 2.0 * jsonb_array_length(shared(x,y,k))
     / greatest(1, jsonb_array_length(coalesce(x->k,'[]')) + jsonb_array_length(coalesce(y->k,'[]'))) $$;

-- Out of 100. Change the numbers here, in a new file.
-- The kind of person they want 25, topics 20, life right now 15, when and where they can meet 15, Sunday 10, places 5, music 5, style 5.
-- People who joined before the two new questions get a middle score for them until they answer.
create or replace function public.match_score(x jsonb, y jsonb) returns numeric language sql immutable set search_path = public, pg_temp as
$$ select
    case when x ? 'want' and y ? 'want' then 25 * closeness(x,y,'want') else 10 end
    + 20 * closeness(x,y,'topics')
    + case when x->>'phase' = y->>'phase' then 15 else 5 end
    + 8 * least(1, jsonb_array_length(shared(x,y,'evenings')) / 2.0) + 7 * least(1, jsonb_array_length(shared(x,y,'zones')))
    + 10 * closeness(x,y,'sunday') + 5 * closeness(x,y,'places') + 5 * closeness(x,y,'music')
    + case when x->>'pace' = y->>'pace' then 2.5 else 1 end
    + case when x->>'talk' = 'listener' and y->>'talk' = 'listener' then 1 else 2.5 end $$;

-- Scratch space for the 8 pm job: every pair that could meet tonight, in both directions. Emptied when the job ends.
create table public.tonight_pairs (x text, y text, score numeric not null, rank numeric not null, primary key (x, y));
create index on public.tonight_pairs (rank desc);
alter table public.tonight_pairs enable row level security;
revoke all on public.tonight_pairs from public, anon, authenticated;

create or replace function public.run_daily() returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; made int := 0; mate jsonb := '{}'; from_ jsonb; seen text[]; line text[]; nxt text[]; z text; w text; hit text; start text;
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

  -- Must fit: same goal, gender and age both ways, a language in common, never matched before.
  -- Distance is only part of the score, so a far-off area lowers a pair but never leaves someone with nobody.
  delete from tonight_pairs where true;
  insert into tonight_pairs
    with pool as (
      select p.*, age_of(p.dob) as age,
        least(40, 8 * extract(epoch from now() - coalesce(
          (select max(starts_at) from matches m where p.id in (m.a, m.b)), p.approved_at, now())) / 86400) as waiting
      from profiles p
      where p.status = 'approved' and not p.paused and p.last_seen > now() - interval '3 days'
        and not exists (select 1 from matches m where p.id in (m.a, m.b) and m.state <> 'closed')
        and not exists (select 1 from reports x where x.reported = p.id and x.reviewed_at is null)
    ), fits as (
      select x.id as a, y.id as b, match_score(x.answers, y.answers) as score, x.waiting + y.waiting + random() / 100 as extra
      from pool x join pool y on x.id < y.id
      where x.intention = y.intention
        and x.gender = any(y.meet) and y.gender = any(x.meet)
        and x.age between y.age_min and y.age_max and y.age between x.age_min and x.age_max
        and jsonb_array_length(shared(x.answers, y.answers, 'languages')) > 0
        and not exists (select 1 from matches m where m.a = x.id and m.b = y.id)
    )
    select a, b, score, score + extra from fits union all select b, a, score, score + extra from fits;

  -- 1. Best pairs first
  for r in select x, y from tonight_pairs where x < y order by rank desc loop
    if not mate ? r.x and not mate ? r.y then mate := mate || jsonb_build_object(r.x, r.y, r.y, r.x); end if;
  end loop;

  -- 2. For each person left over, look for the shortest chain of swaps that ends at someone else who is free.
  --    Nobody who already has a match loses it; they may get a different person.
  for start in select x from tonight_pairs where not mate ? x group by x order by max(rank) desc loop
    if mate ? start then continue; end if;
    from_ := '{}'; seen := array[start]; line := array[start]; hit := null;
    while hit is null and cardinality(line) > 0 loop
      select p.y, p.x into hit, w from tonight_pairs p where p.x = any(line) and not p.y = any(seen) and not mate ? p.y order by p.rank desc limit 1;
      if hit is not null then from_ := from_ || jsonb_build_object(hit, w); exit; end if;
      nxt := '{}';
      for r in select p.x, p.y from tonight_pairs p where p.x = any(line) and not p.y = any(seen) order by p.rank desc loop
        z := mate->>r.y;
        if r.y = any(seen) or z = any(seen) then continue; end if;
        from_ := from_ || jsonb_build_object(r.y, r.x); seen := seen || r.y || z; nxt := nxt || z;
      end loop;
      line := nxt;
    end loop;
    while hit is not null loop
      w := from_->>hit; z := mate->>w;
      mate := mate || jsonb_build_object(hit, w, w, hit);
      hit := case when w <> start then z end;
    end loop;
  end loop;

  insert into matches (a, b, score, question, expires_at)
    select p.x, p.y, p.score, questions[1 + floor(random() * array_length(questions,1))::int], next_eight()
    from tonight_pairs p where p.x < p.y and mate->>p.x = p.y;
  get diagnostics made = row_count;
  delete from tonight_pairs where true;
  return made;
end $$;

create or replace function public.join_waitlist(p_name text, p_dob date, p_gender text, p_meet text[], p_intention text, p_zone text,
  p_source text default null, p_medium text default null, p_campaign text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  -- only Google can create accounts, and Google has checked the email
  if not exists (select 1 from auth."user" where id = auth.uid() and "emailVerified") then raise exception 'Pehle Google se sign in karo.'; end if;
  if exists (select 1 from blocked where user_id = auth.uid()) then raise exception 'This account can''t join afterhours.'; end if;
  if age_of(p_dob) < 18 then raise exception 'afterhours is only for people who are 18 or older.'; end if;
  if age_of(p_dob) > 99 then raise exception 'Please check your date of birth.'; end if;
  -- five years either side of their own age; they see it and can change it before sending the profile
  insert into profiles (id, name, dob, gender, meet, intention, zone, age_min, age_max, source, medium, campaign)
    values (auth.uid(), trim(p_name), p_dob, p_gender, p_meet, p_intention, p_zone,
      greatest(18, least(55, age_of(p_dob) - 5)), least(60, age_of(p_dob) + 5),
      coalesce(nullif(tidy(p_source), ''), 'direct'), tidy(p_medium), tidy(p_campaign))
  on conflict (id) do nothing;
end $$;

create or replace function public.tonight() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
      'topics', shared(mine.answers,o.answers,'topics'), 'evenings', shared(mine.answers,o.answers,'evenings'),
      'want', shared(mine.answers,o.answers,'want'),
      'phase', case when mine.answers->>'phase' = o.answers->>'phase' then o.answers->>'phase' end),
    'my_answer', (select body from first_answers where match_id = m.id and user_id = mine.id),
    'their_answer', case when ready then (select body from first_answers where match_id = m.id and user_id = o.id) end,
    'photo', case when ready then o.id || '/photo.jpg' end, 'blur', o.id || '/blur.jpg',
    'my_choice', (select choice from decisions where match_id = m.id and user_id = mine.id));
end $$;

-- Three picks at most, so an answer says something. Food and drinks are no longer asked or kept.
create or replace function public.save_answers(p_answers jsonb, p_age_min int, p_age_max int)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare k text; most int; clean jsonb := '{}';
begin
  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 6000 then raise exception 'Those answers are too long.'; end if;
  foreach k in array array['want','topics','sunday','places','music','evenings','languages','zones'] loop
    if p_answers ? k then
      if jsonb_typeof(p_answers->k) <> 'array' or exists (select 1 from jsonb_array_elements(p_answers->k) e where jsonb_typeof(e) <> 'string')
        then raise exception 'Something in your answers was not readable.'; end if;
      most := case when k = 'want' then 2 when k in ('topics','sunday','places','music') then 3 else 20 end;
      clean := clean || jsonb_build_object(k, (select coalesce(jsonb_agg(left(v, 60) order by i), '[]')
        from (select v, min(i) as i from jsonb_array_elements_text(p_answers->k) with ordinality t(v, i) group by v order by min(i) limit most) s));
    end if;
  end loop;
  foreach k in array array['phase','pace','talk','song','about'] loop
    if p_answers ? k then clean := clean || jsonb_build_object(k, left(p_answers->>k, 300)); end if;
  end loop;
  update profiles set answers = clean, age_min = p_age_min, age_max = p_age_max
    where id = auth.uid() and status <> 'banned';
end $$;

create or replace function public.submit_profile() returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare p profiles; k text;
begin
  select * into p from profiles where id = auth.uid();
  if p.id is null or p.status <> 'waitlist' then raise exception 'Your profile has already been sent.'; end if;
  foreach k in array array['want','topics','sunday','places','music','evenings','languages','zones'] loop
    if jsonb_array_length(coalesce(p.answers->k,'[]')) = 0 then raise exception 'Some questions are still blank.'; end if;
  end loop;
  foreach k in array array['phase','pace','talk'] loop
    if coalesce(p.answers->>k,'') = '' then raise exception 'Some questions are still blank.'; end if;
  end loop;
  if (select count(*) from photos where user_id = p.id) < 3 then raise exception 'Add both your photo and your selfie.'; end if;
  update profiles set status = 'review', note = null where id = p.id;
end $$;

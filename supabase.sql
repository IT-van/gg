-- Suorita tämä kokonaisuudessaan Supabase Dashboardin SQL Editorissa.
-- Taulut ovat tarkoituksella anonyymeille käyttäjille: RLS rajaa vain välttämättömät operaatiot.

create table if not exists public.quiz_rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]{10,18}$'),
  title text not null check (char_length(title) between 2 and 80),
  creator_name text check (char_length(creator_name) <= 40),
  questions jsonb not null,
  status text not null default 'published' check (status in ('published')),
  created_at timestamptz not null default now(),
  constraint questions_are_an_array check (jsonb_typeof(questions) = 'array'),
  constraint between_4_and_30_questions check (jsonb_array_length(questions) between 4 and 30)
);

create table if not exists public.quiz_responses (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.quiz_rooms(id) on delete cascade,
  respondent_name text check (char_length(respondent_name) <= 40),
  score smallint not null check (score >= 0),
  total smallint not null check (total between 4 and 30),
  answers jsonb not null check (jsonb_typeof(answers) = 'array'),
  created_at timestamptz not null default now(),
  constraint score_cannot_exceed_total check (score <= total)
);

alter table public.quiz_rooms enable row level security;
alter table public.quiz_responses enable row level security;

-- Kuka tahansa voi avata julkaistun huoneen linkillä ja luoda oman huoneensa.
create policy "Published rooms are readable" on public.quiz_rooms
  for select using (status = 'published');
create policy "Anyone can create a valid published room" on public.quiz_rooms
  for insert with check (status = 'published');

-- Vastaukset tallennetaan anonyymisti. Niitä ei lueta selaimesta, joten muiden tulokset eivät vuoda.
create policy "Anyone can submit a response" on public.quiz_responses
  for insert with check (true);

grant usage on schema public to anon;
grant select, insert on public.quiz_rooms to anon;
grant insert on public.quiz_responses to anon;

-- S5. 손님이 다녀와서 맞았는지 남긴다
-- Supabase 대시보드 → SQL Editor 에 전체를 붙여 넣고 Run 을 눌러요. (한 번만 실행)

create table public.checks (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  anon_id uuid not null,  -- 손님 브라우저의 익명 번호 (이름·이메일은 받지 않아요)

  laptop text not null default 'skip' check (laptop in ('match', 'differ', 'skip')),
  dog text not null default 'skip' check (dog in ('match', 'differ', 'skip')),
  parking text not null default 'skip' check (parking in ('match', 'differ', 'skip')),

  created_at timestamptz not null default now(),

  -- 셋 다 "못 봤어요"인 기록은 저장하지 않아요
  constraint checks_at_least_one check (
    laptop <> 'skip' or dog <> 'skip' or parking <> 'skip'
  )
);

create index checks_cafe_id_idx on public.checks (cafe_id);

-- 권한: RLS를 켜고 "누구나 넣기" 규칙 하나만 만들어요.
-- 읽기·고치기·지우기 규칙이 없으니, 손님은 넣기만 할 수 있어요.
-- 메이커는 Supabase 대시보드에서 모든 기록을 볼 수 있어요.
alter table public.checks enable row level security;

create policy "누구나 확인 기록을 남길 수 있어요"
  on public.checks
  for insert
  to anon, authenticated
  with check (true);

grant insert on public.checks to anon, authenticated;
revoke select, update, delete on public.checks from anon, authenticated;

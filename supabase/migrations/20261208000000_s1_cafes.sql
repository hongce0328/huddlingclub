-- S1. 메이커가 카페 정보를 채운다
-- Supabase 대시보드 → SQL Editor 에 전체를 붙여 넣고 Run 을 눌러요. (한 번만 실행)
-- 값 이름은 docs/slices.md 의 "미리 정해 둔 값 이름" 표를 따라요.

create table public.cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  neighborhood text not null,

  -- 노트북
  laptop_work text not null default 'unknown'
    check (laptop_work in ('ok', 'limited', 'no', 'unknown')),
  outlet text not null default 'unknown'
    check (outlet in ('many', 'few', 'none', 'unknown')),

  -- 애견
  dog_area text not null default 'unknown'
    check (dog_area in ('indoor', 'terrace', 'no', 'unknown')),

  -- 주차
  parking_place text not null default 'unknown'
    check (parking_place in ('own', 'public', 'no', 'unknown')),
  parking_fee text not null default 'unknown'
    check (parking_fee in ('free', 'paid', 'partial', 'unknown')),
  parking_hours numeric check (parking_hours >= 0),  -- 비어 있으면 "확인 필요"
  parking_register_note text,                        -- 예: 나갈 때 차량 번호 등록

  -- 조건별 메이커 확인 날짜 (비어 있으면 아직 확인 안 함)
  laptop_checked_at date,
  dog_checked_at date,
  parking_checked_at date,

  created_at timestamptz not null default now()
);

-- 권한: RLS(행 보안)를 켜고 "누구나 읽기" 규칙 하나만 만들어요.
-- 넣기·고치기·지우기 규칙이 없으니, 손님은 읽기만 할 수 있어요.
-- 메이커는 Supabase 대시보드에서 모두 할 수 있어요.
alter table public.cafes enable row level security;

create policy "누구나 카페 정보를 읽을 수 있어요"
  on public.cafes
  for select
  to anon, authenticated
  using (true);

-- 앱(공개 키)에서 표를 읽을 수 있게 열어 주고, 쓰기는 한 번 더 막아요.
grant select on public.cafes to anon, authenticated;
revoke insert, update, delete on public.cafes from anon, authenticated;

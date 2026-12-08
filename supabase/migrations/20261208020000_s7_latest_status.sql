-- S7. 다음 손님이 더 최근 정보를 본다
-- Supabase 대시보드 → SQL Editor 에 전체를 붙여 넣고 Run 을 눌러요. (한 번만 실행)
--
-- 손님은 checks 를 읽을 수 없어요(S5). 그래서 확인이 들어올 때마다
-- DB가 cafes 의 "마지막 맞았어요 / 마지막 달랐어요" 시간을 자동으로 바꿔 줘요(트리거).

-- 1) cafes 에 날짜 칸 6개 더하기
alter table public.cafes
  add column laptop_last_match_at timestamptz,
  add column laptop_last_differ_at timestamptz,
  add column dog_last_match_at timestamptz,
  add column dog_last_differ_at timestamptz,
  add column parking_last_match_at timestamptz,
  add column parking_last_differ_at timestamptz;

-- 2) 확인이 들어오면 cafes 날짜 칸을 바꾸는 함수
--    security definer: 손님이 cafes 를 직접 고칠 수는 없지만, 이 함수는 DB 주인 권한으로 고쳐요.
create or replace function public.apply_check_to_cafe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.cafes
  set
    laptop_last_match_at   = case when new.laptop  = 'match'  then new.created_at else laptop_last_match_at end,
    laptop_last_differ_at  = case when new.laptop  = 'differ' then new.created_at else laptop_last_differ_at end,
    dog_last_match_at      = case when new.dog     = 'match'  then new.created_at else dog_last_match_at end,
    dog_last_differ_at     = case when new.dog     = 'differ' then new.created_at else dog_last_differ_at end,
    parking_last_match_at  = case when new.parking = 'match'  then new.created_at else parking_last_match_at end,
    parking_last_differ_at = case when new.parking = 'differ' then new.created_at else parking_last_differ_at end
  where id = new.cafe_id;
  return new;
end;
$$;

-- 손님이 이 함수를 직접 부를 수는 없게 막아요 (트리거로만 실행돼요)
revoke execute on function public.apply_check_to_cafe() from public, anon, authenticated;

create trigger checks_apply_to_cafe
  after insert on public.checks
  for each row
  execute function public.apply_check_to_cafe();

-- 3) 이미 남아 있는 확인 기록도 한 번 반영해요
update public.cafes c
set
  laptop_last_match_at   = s.laptop_match,
  laptop_last_differ_at  = s.laptop_differ,
  dog_last_match_at      = s.dog_match,
  dog_last_differ_at     = s.dog_differ,
  parking_last_match_at  = s.parking_match,
  parking_last_differ_at = s.parking_differ
from (
  select
    cafe_id,
    max(created_at) filter (where laptop  = 'match')  as laptop_match,
    max(created_at) filter (where laptop  = 'differ') as laptop_differ,
    max(created_at) filter (where dog     = 'match')  as dog_match,
    max(created_at) filter (where dog     = 'differ') as dog_differ,
    max(created_at) filter (where parking = 'match')  as parking_match,
    max(created_at) filter (where parking = 'differ') as parking_differ
  from public.checks
  group by cafe_id
) s
where c.id = s.cafe_id;

-- 권한은 그대로예요: 손님은 cafes 읽기만, checks 넣기만 할 수 있어요.

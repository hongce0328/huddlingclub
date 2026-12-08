-- 보안 점검 (2026-12-08): checks 넣기 권한 좁히기
-- Supabase 대시보드 → SQL Editor 에 전체를 붙여 넣고 Run 을 눌러요. (한 번만 실행)
--
-- 문제: 손님(공개 키)이 checks 를 넣을 때 created_at(남긴 시간)과 id 를 마음대로 정할 수 있었어요.
--       예) created_at = 2030년인 "달랐어요"를 넣으면, 메이커가 날짜를 고쳐도 사라지지 않는 경고가 생겨요.
--       PRD 지킬 것 1(확인 날짜를 믿을 수 있어야 함)과 D5에 어긋나요.
-- 해결: RLS는 켠 그대로 두고,
--       1) 손님은 5칸(cafe_id, anon_id, laptop, dog, parking)만 넣을 수 있게 해요. id·created_at은 DB가 채워요.
--       2) 넣기 정책을 "남긴 시간이 지금일 때만"으로 바꿔요. (1번이 뚫려도 한 번 더 막아요)

-- 1) 칸 단위 넣기 권한
revoke insert on public.checks from anon, authenticated;
grant insert (cafe_id, anon_id, laptop, dog, parking) on public.checks to anon, authenticated;

-- 2) 넣기 정책 교체
drop policy if exists "누구나 확인 기록을 남길 수 있어요" on public.checks;

create policy "누구나 지금 시간으로만 확인 기록을 남길 수 있어요"
  on public.checks
  for insert
  to anon, authenticated
  with check (
    created_at between now() - interval '1 minute' and now() + interval '1 minute'
  );

-- 그대로인 것: RLS 켜짐, 손님은 checks 읽기·고치기·지우기 불가, cafes 는 읽기만.

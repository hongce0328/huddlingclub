import { createClient } from "@supabase/supabase-js";

// Supabase 연결 도구예요.
// 주소와 공개 키는 .env.local(내 컴퓨터)과 Vercel 환경 변수에서 읽어요. 코드에 직접 쓰지 않아요.
// 공개 키라서 손님 권한(읽기만, S1의 RLS)으로만 접속돼요.
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase 주소나 키가 없어요. .env.local(또는 Vercel 환경 변수)을 확인해 주세요.",
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

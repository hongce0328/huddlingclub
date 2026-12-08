"use server";

import { cookies } from "next/headers";
import { getSupabase } from "@/lib/supabase";

// S5. 손님이 다녀와서 맞았는지 남긴다 (docs/slices.md, D1·D4)

export type CheckState = { status: "idle" | "empty" | "saved" | "error" };

const RESULTS = ["match", "differ", "skip"] as const;
type Result = (typeof RESULTS)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readResult(formData: FormData, name: string): Result {
  const value = formData.get(name);
  return RESULTS.includes(value as Result) ? (value as Result) : "skip";
}

export async function submitCheck(
  cafeId: string,
  _prev: CheckState,
  formData: FormData,
): Promise<CheckState> {
  if (!UUID.test(cafeId)) return { status: "error" };

  const laptop = readResult(formData, "laptop");
  const dog = readResult(formData, "dog");
  const parking = readResult(formData, "parking");

  // 셋 다 "못 봤어요"면 저장하지 않아요
  if (laptop === "skip" && dog === "skip" && parking === "skip") {
    return { status: "empty" };
  }

  // 익명 번호가 없으면 새로 만들어 쿠키에 넣어요 (이름·이메일은 받지 않아요)
  const cookieStore = await cookies();
  let anonId = cookieStore.get("anon_id")?.value;
  if (!anonId || !UUID.test(anonId)) {
    anonId = crypto.randomUUID();
    cookieStore.set("anon_id", anonId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1년
    });
  }

  // 손님 권한(넣기만)으로 저장해요. 저장한 줄을 다시 읽지는 않아요.
  const { error } = await getSupabase()
    .from("checks")
    .insert({ cafe_id: cafeId, anon_id: anonId, laptop, dog, parking });

  if (error) {
    console.error("확인 기록 저장 실패", error.code, error.message);
    return { status: "error" };
  }

  return { status: "saved" };
}

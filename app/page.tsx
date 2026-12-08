import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

// S2. 손님이 카페를 찾는다 (docs/slices.md)
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-xl p-6">
      <h1 className="mb-4 text-2xl font-bold">카페 찾기</h1>

      <Suspense fallback={<p className="text-gray-500">불러오는 중...</p>}>
        <CafeSearch searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CafeSearch({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  return (
    <>
      <Form action="" className="mb-6 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="카페 이름이나 동네"
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" className="rounded border px-4 py-2">
          검색
        </button>
      </Form>

      <CafeList q={q} />
    </>
  );
}

async function CafeList({ q }: { q: string }) {
  const { data, error } = await getSupabase()
    .from("cafes")
    .select("id, name, neighborhood")
    .order("name");

  if (error) {
    return <p className="text-red-600">카페 목록을 불러오지 못했어요.</p>;
  }

  const cafes = data ?? [];

  if (cafes.length === 0) {
    return <p>아직 등록된 카페가 없어요</p>;
  }

  // 카페가 30곳 정도라서 전부 읽은 뒤 서버에서 이름·동네로 골라요 (D7)
  const keyword = q.toLowerCase();
  const results = keyword
    ? cafes.filter(
        (cafe) =>
          cafe.name.toLowerCase().includes(keyword) ||
          cafe.neighborhood.toLowerCase().includes(keyword),
      )
    : cafes;

  if (results.length === 0) {
    return <p>아직 없는 카페예요</p>;
  }

  return (
    <ul className="divide-y border">
      {results.map((cafe) => (
        <li key={cafe.id} className="p-3">
          <Link href={`/cafes/${cafe.id}`} className="underline">
            {cafe.name}
          </Link>
          <span className="ml-2 text-gray-500">{cafe.neighborhood}</span>
        </li>
      ))}
    </ul>
  );
}

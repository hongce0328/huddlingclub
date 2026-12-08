import { Suspense } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import {
  NEEDS_CHECK,
  dogAreaLabel,
  formatDate,
  label,
  laptopWorkLabel,
  outletLabel,
  parkingFeeLabel,
  parkingPlaceLabel,
} from "@/lib/cafe-labels";
import { CheckForm } from "./check-form";

// S3. 손님이 조건과 확인 날짜를 본다 (docs/slices.md)
export default function CafePage({ params }: PageProps<"/cafes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-xl p-6">
      <Link href="/" className="text-sm underline">
        ← 카페 찾기
      </Link>

      <Suspense fallback={<p className="mt-4 text-gray-500">불러오는 중...</p>}>
        {params.then(({ id }) => (
          <CafeDetail id={id} />
        ))}
      </Suspense>
    </main>
  );
}

type Cafe = {
  name: string;
  neighborhood: string;
  laptop_work: string;
  outlet: string;
  dog_area: string;
  parking_place: string;
  parking_fee: string;
  parking_hours: number | null;
  parking_register_note: string | null;
  laptop_checked_at: string | null;
  dog_checked_at: string | null;
  parking_checked_at: string | null;
};

async function CafeDetail({ id }: { id: string }) {
  const { data, error } = await getSupabase()
    .from("cafes")
    .select(
      "name, neighborhood, laptop_work, outlet, dog_area, parking_place, parking_fee, parking_hours, parking_register_note, laptop_checked_at, dog_checked_at, parking_checked_at",
    )
    .eq("id", id)
    .maybeSingle<Cafe>();

  // 22P02 = 카페 번호 모양이 아님(주소를 잘못 친 경우) → 없는 카페로 봐요
  if ((error && error.code === "22P02") || (!error && !data)) {
    return <p className="mt-4">카페를 찾을 수 없어요</p>;
  }
  if (error || !data) {
    return <p className="mt-4 text-red-600">카페 정보를 불러오지 못했어요.</p>;
  }

  const cafe = data;

  return (
    <>
      <h1 className="mt-4 text-2xl font-bold">{cafe.name}</h1>
      <p className="mb-6 text-gray-500">{cafe.neighborhood}</p>

      <Condition
        title="노트북"
        checkedAt={cafe.laptop_checked_at}
        rows={[
          ["노트북 작업", label(laptopWorkLabel, cafe.laptop_work)],
          ["콘센트", label(outletLabel, cafe.outlet)],
        ]}
      />

      <Condition
        title="애견"
        checkedAt={cafe.dog_checked_at}
        rows={[["동반", label(dogAreaLabel, cafe.dog_area)]]}
      />

      <Condition
        title="주차"
        checkedAt={cafe.parking_checked_at}
        rows={
          cafe.parking_place === "no"
            ? [["주차 장소", label(parkingPlaceLabel, cafe.parking_place)]]
            : [
                ["주차 장소", label(parkingPlaceLabel, cafe.parking_place)],
                ["요금", label(parkingFeeLabel, cafe.parking_fee)],
                [
                  "지원 시간",
                  cafe.parking_hours === null
                    ? NEEDS_CHECK
                    : `${cafe.parking_hours}시간`,
                ],
                ...(cafe.parking_register_note
                  ? [["등록 방법", cafe.parking_register_note] as [string, string]]
                  : []),
              ]
        }
      />

      <CheckForm cafeId={id} />
    </>
  );
}

// 조건 한 묶음 (노트북 / 애견 / 주차)
// - 메이커 확인 날짜가 없으면: 값이 있어도 모두 "확인 필요", 날짜 없음 (지킬 것 3)
// - 날짜가 있으면: 칸마다 값을 보여 주고, 모든 칸이 "확인 필요"면 날짜를 숨겨요
function Condition({
  title,
  checkedAt,
  rows,
}: {
  title: string;
  checkedAt: string | null;
  rows: [string, string][];
}) {
  const shown: [string, string][] = checkedAt
    ? rows
    : rows
        .filter(([name]) => name !== "등록 방법")
        .map(([name]) => [name, NEEDS_CHECK]);
  const allUnknown = shown.every(([, value]) => value === NEEDS_CHECK);

  return (
    <section className="mb-4 border p-3">
      <h2 className="mb-2 font-semibold">
        {title}
        {checkedAt && !allUnknown ? (
          <span className="ml-2 text-sm font-normal text-gray-500">
            {formatDate(checkedAt)} 확인
          </span>
        ) : null}
      </h2>
      <dl>
        {shown.map(([name, value]) => (
          <div key={name} className="flex gap-2">
            <dt className="w-24 text-gray-500">{name}</dt>
            <dd className={value === NEEDS_CHECK ? "text-orange-600" : ""}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

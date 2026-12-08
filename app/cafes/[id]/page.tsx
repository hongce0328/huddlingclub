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
  toKoreaDate,
} from "@/lib/cafe-labels";
import { CheckForm } from "./check-form";

// S3. 손님이 조건과 확인 날짜를 본다
// S7. 다음 손님이 더 최근 정보를 본다 (docs/slices.md, D5)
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
  laptop_last_match_at: string | null;
  laptop_last_differ_at: string | null;
  dog_last_match_at: string | null;
  dog_last_differ_at: string | null;
  parking_last_match_at: string | null;
  parking_last_differ_at: string | null;
};

async function CafeDetail({ id }: { id: string }) {
  const { data, error } = await getSupabase()
    .from("cafes")
    .select(
      "name, neighborhood, laptop_work, outlet, dog_area, parking_place, parking_fee, parking_hours, parking_register_note, laptop_checked_at, dog_checked_at, parking_checked_at, laptop_last_match_at, laptop_last_differ_at, dog_last_match_at, dog_last_differ_at, parking_last_match_at, parking_last_differ_at",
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
        status={checkStatus(
          cafe.laptop_checked_at,
          cafe.laptop_last_match_at,
          cafe.laptop_last_differ_at,
        )}
        rows={[
          ["노트북 작업", label(laptopWorkLabel, cafe.laptop_work)],
          ["콘센트", label(outletLabel, cafe.outlet)],
        ]}
      />

      <Condition
        title="애견"
        status={checkStatus(
          cafe.dog_checked_at,
          cafe.dog_last_match_at,
          cafe.dog_last_differ_at,
        )}
        rows={[["동반", label(dogAreaLabel, cafe.dog_area)]]}
      />

      <Condition
        title="주차"
        status={checkStatus(
          cafe.parking_checked_at,
          cafe.parking_last_match_at,
          cafe.parking_last_differ_at,
        )}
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

type Status = {
  confirmedDate: string | null; // 마지막 확인 날짜 "2026-12-08" (없으면 확인 안 됨)
  differDate: string | null; // 그 뒤에 "달랐어요"가 있으면 그 날짜
};

// D5. 마지막 확인 = 메이커 확인 날짜와 마지막 "맞았어요" 중 더 늦은 것
// - 메이커 확인 날짜는 그날 하루 끝(한국 시간 23:59:59)까지 유효하게 봐요.
//   그래서 메이커가 오늘 날짜로 고치면 오늘 들어온 "달랐어요" 경고도 사라져요.
// - 마지막 확인보다 늦은 "달랐어요"가 있으면 경고를 보여 줘요.
function checkStatus(
  makerDate: string | null,
  lastMatch: string | null,
  lastDiffer: string | null,
): Status {
  const makerTime = makerDate
    ? new Date(`${makerDate}T23:59:59.999+09:00`).getTime()
    : null;
  const matchTime = lastMatch ? new Date(lastMatch).getTime() : null;
  const differTime = lastDiffer ? new Date(lastDiffer).getTime() : null;

  const times = [makerTime, matchTime].filter((t): t is number => t !== null);
  const confirmedTime = times.length ? Math.max(...times) : null;

  const confirmedDate =
    confirmedTime === null
      ? null
      : confirmedTime === makerTime
        ? makerDate
        : toKoreaDate(confirmedTime);

  const differDate =
    differTime !== null && (confirmedTime === null || differTime > confirmedTime)
      ? toKoreaDate(differTime)
      : null;

  return { confirmedDate, differDate };
}

// 조건 한 묶음 (노트북 / 애견 / 주차)
// - 확인된 적이 없으면: 값이 있어도 모두 "확인 필요", 날짜 없음 (지킬 것 3)
// - 확인됐으면: 칸마다 값을 보여 주고, 모든 칸이 "확인 필요"면 날짜를 숨겨요
// - 맞았어요/달랐어요 개수는 보여 주지 않아요 (D5)
function Condition({
  title,
  status,
  rows,
}: {
  title: string;
  status: Status;
  rows: [string, string][];
}) {
  const { confirmedDate, differDate } = status;
  const shown: [string, string][] = confirmedDate
    ? rows
    : rows
        .filter(([name]) => name !== "등록 방법")
        .map(([name]) => [name, NEEDS_CHECK]);
  const allUnknown = shown.every(([, value]) => value === NEEDS_CHECK);

  return (
    <section className="mb-4 border p-3">
      <h2 className="mb-2 font-semibold">
        {title}
        {confirmedDate && !allUnknown ? (
          <span className="ml-2 text-sm font-normal text-gray-500">
            {formatDate(confirmedDate)} 확인
          </span>
        ) : null}
      </h2>
      {differDate ? (
        <p className="mb-2 text-sm text-red-600">
          ⚠️ {formatDate(differDate)}에 다르다는 확인이 있었어요
        </p>
      ) : null}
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

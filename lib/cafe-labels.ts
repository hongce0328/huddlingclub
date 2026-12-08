// DB에 저장한 영어 값 → 화면에 보일 한국어 (docs/slices.md "미리 정해 둔 값 이름")
// "unknown"은 모두 "확인 필요"로 보여 줘요.

export const NEEDS_CHECK = "확인 필요";

export const laptopWorkLabel: Record<string, string> = {
  ok: "가능",
  limited: "시간 제한 있음",
  no: "불가",
};

export const outletLabel: Record<string, string> = {
  many: "많음",
  few: "조금",
  none: "없음",
};

export const dogAreaLabel: Record<string, string> = {
  indoor: "실내 가능",
  terrace: "테라스만",
  no: "불가",
};

export const parkingPlaceLabel: Record<string, string> = {
  own: "매장 주차장",
  public: "근처 공영주차장",
  no: "주차 불가",
};

export const parkingFeeLabel: Record<string, string> = {
  free: "무료",
  paid: "유료",
  partial: "일부 무료 지원",
};

// 값이 표에 없으면(= unknown) "확인 필요"
export function label(table: Record<string, string>, value: string | null) {
  return (value && table[value]) || NEEDS_CHECK;
}

// 시간(예: 손님이 남긴 시간) → 한국 날짜 "2026-12-08"
export function toKoreaDate(time: string | number | Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(time));
}

// "2026-12-01" → "12월 1일" (시간대 영향을 받지 않게 글자로 나눠요)
export function formatDate(date: string) {
  const [, month, day] = date.slice(0, 10).split("-");
  return `${Number(month)}월 ${Number(day)}일`;
}

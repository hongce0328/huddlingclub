"use client";

import { useActionState } from "react";
import { submitCheck, type CheckState } from "./actions";

// S5. "다녀오셨나요?" 칸 (D4: 맞았어요 / 달랐어요 / 못 봤어요, 글쓰기·별점 없음)

const ROWS = [
  { name: "laptop", title: "노트북" },
  { name: "dog", title: "애견" },
  { name: "parking", title: "주차" },
];

const CHOICES = [
  { value: "match", label: "맞았어요" },
  { value: "differ", label: "달랐어요" },
  { value: "skip", label: "못 봤어요" },
];

const initialState: CheckState = { status: "idle" };

export function CheckForm({ cafeId }: { cafeId: string }) {
  const [state, formAction, pending] = useActionState(
    submitCheck.bind(null, cafeId),
    initialState,
  );

  if (state.status === "saved") {
    return (
      <section className="mt-6 border p-3">
        <p>다음 손님에게 도움이 됐어요</p>
      </section>
    );
  }

  return (
    <section className="mt-6 border p-3">
      <h2 className="mb-2 font-semibold">다녀오셨나요?</h2>

      <form action={formAction}>
        {ROWS.map((row) => (
          <fieldset key={row.name} className="mb-2 flex flex-wrap gap-3">
            <legend className="sr-only">{row.title}</legend>
            <span className="w-16 text-gray-500">{row.title}</span>
            {CHOICES.map((choice) => (
              <label key={choice.value} className="flex items-center gap-1">
                <input
                  type="radio"
                  name={row.name}
                  value={choice.value}
                  defaultChecked={choice.value === "skip"}
                />
                {choice.label}
              </label>
            ))}
          </fieldset>
        ))}

        {state.status === "empty" ? (
          <p className="mb-2 text-orange-600">하나 이상 골라 주세요</p>
        ) : null}
        {state.status === "error" ? (
          <p className="mb-2 text-red-600">잠시 후 다시 시도해 주세요</p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded border px-4 py-2 disabled:opacity-50"
        >
          {pending ? "남기는 중..." : "남기기"}
        </button>
      </form>
    </section>
  );
}

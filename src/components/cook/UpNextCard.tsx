import type { ScheduledStep } from "@/lib/types";

const COLOR_BORDER: Record<string, string> = {
  red: "border-red-800",
  orange: "border-orange-800",
  amber: "border-amber-800",
  green: "border-green-800",
  teal: "border-teal-800",
  blue: "border-blue-800",
  violet: "border-violet-800",
  pink: "border-pink-800",
};

const COLOR_LABEL: Record<string, string> = {
  red: "text-red-500",
  orange: "text-orange-500",
  amber: "text-amber-500",
  green: "text-green-500",
  teal: "text-teal-500",
  blue: "text-blue-500",
  violet: "text-violet-500",
  pink: "text-pink-500",
};

type Props = {
  step: ScheduledStep;
};

export function UpNextCard({ step }: Props) {
  const border = COLOR_BORDER[step.dishColor] ?? "border-gray-700";
  const label = COLOR_LABEL[step.dishColor] ?? "text-gray-500";

  return (
    <div className={`rounded-xl border bg-gray-900/60 p-4 flex flex-col gap-1.5 ${border}`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold uppercase tracking-widest ${label}`}>
          {step.dishName}
        </span>
        <span className="text-xs text-gray-500">{step.durationMinutes} min</span>
      </div>
      <p className="text-gray-300 text-sm leading-snug">{step.description}</p>
    </div>
  );
}

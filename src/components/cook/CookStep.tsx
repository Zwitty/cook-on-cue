import type { ScheduledStep } from "@/lib/types";

const COLOR_BG: Record<string, string> = {
  red: "bg-red-950 border-red-700",
  orange: "bg-orange-950 border-orange-700",
  amber: "bg-amber-950 border-amber-700",
  green: "bg-green-950 border-green-700",
  teal: "bg-teal-950 border-teal-700",
  blue: "bg-blue-950 border-blue-700",
  violet: "bg-violet-950 border-violet-700",
  pink: "bg-pink-950 border-pink-700",
};

const COLOR_LABEL: Record<string, string> = {
  red: "text-red-400",
  orange: "text-orange-400",
  amber: "text-amber-400",
  green: "text-green-400",
  teal: "text-teal-400",
  blue: "text-blue-400",
  violet: "text-violet-400",
  pink: "text-pink-400",
};

const COLOR_BAR: Record<string, string> = {
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  green: "bg-green-500",
  teal: "bg-teal-500",
  blue: "bg-blue-500",
  violet: "bg-violet-500",
  pink: "bg-pink-500",
};

type Props = {
  step: ScheduledStep;
  /** Seconds elapsed since this step was started */
  elapsedSeconds: number;
  onDone: () => void;
  onSkip: () => void;
  isLastStep: boolean;
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function CookStep({ step, elapsedSeconds, onDone, onSkip, isLastStep }: Props) {
  const scheduledSeconds = step.durationMinutes * 60;
  const overTime = elapsedSeconds > scheduledSeconds;
  const overFraction =
    scheduledSeconds > 0 ? (elapsedSeconds - scheduledSeconds) / scheduledSeconds : 0;
  const isLate = overTime && overFraction > 0.25;

  const progressPct = Math.min(
    100,
    (elapsedSeconds / Math.max(scheduledSeconds, 1)) * 100
  );
  const barColor = !overTime
    ? (COLOR_BAR[step.dishColor] ?? "bg-gray-500")
    : isLate
    ? "bg-red-500"
    : "bg-amber-500";

  const timerColor = !overTime
    ? "text-white"
    : isLate
    ? "text-red-400"
    : "text-amber-400";

  const bg = COLOR_BG[step.dishColor] ?? "bg-gray-900 border-gray-700";
  const label = COLOR_LABEL[step.dishColor] ?? "text-gray-400";

  return (
    <div className={`rounded-2xl border-2 p-6 flex flex-col gap-4 ${bg}`}>
      {/* Dish label */}
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold uppercase tracking-widest ${label}`}>
          {step.dishName}
        </span>
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/10 text-white/70">
          NOW
        </span>
      </div>

      {/* Step description */}
      <p className="text-white text-xl font-medium leading-snug">
        {step.description}
        {step.estimated && (
          <span className="ml-2 text-sm text-amber-400 font-normal">(est.)</span>
        )}
      </p>

      {/* Elapsed timer + progress bar */}
      <div>
        <div className="flex items-baseline justify-between mb-1.5">
          <span className={`text-4xl font-mono font-bold tabular-nums ${timerColor}`}>
            {pad(Math.floor(elapsedSeconds / 60))}:{pad(elapsedSeconds % 60)}
          </span>
          <span className="text-sm text-gray-500">
            / {step.durationMinutes} min
            {overTime && (
              <span className={isLate ? " text-red-400" : " text-amber-400"}>
                {" "}(+{Math.floor(overFraction * 100)}%)
              </span>
            )}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          onClick={onDone}
          className="flex-1 bg-white text-gray-950 font-semibold py-3 rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors"
        >
          {isLastStep ? "Done" : "Done"}
        </button>
        {!isLastStep && (
          <button
            onClick={onSkip}
            className="px-5 py-3 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors text-sm"
          >
            Skip →
          </button>
        )}
      </div>
    </div>
  );
}

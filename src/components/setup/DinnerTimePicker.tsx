"use client";

type Props = {
  value: string;
  onChange: (time: string) => void;
  onConfirm: () => void;
};

export function DinnerTimePicker({ value, onChange, onConfirm }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 w-full max-w-sm text-center shadow-2xl">
        <h1 className="text-2xl font-bold text-white mb-2">When is Dinner?</h1>
        <p className="text-gray-400 text-sm mb-8">
          Set your target dinner time and we'll work backwards to tell you when
          to start everything.
        </p>
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-lg text-center focus:outline-none focus:ring-2 focus:ring-orange-500 mb-6"
        />
        <button
          onClick={onConfirm}
          disabled={!value}
          className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
        >
          Let's plan dinner →
        </button>
      </div>
    </div>
  );
}

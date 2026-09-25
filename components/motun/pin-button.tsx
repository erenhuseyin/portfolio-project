"use client";

export default function PinButton({ pinned, action }: { pinned: boolean; action: () => void }) {
  return (
    <form action={action} onClick={(e) => e.stopPropagation()}>
      <button
        type="submit"
        title={pinned ? "Sabitlemeyi kaldır" : "Sabitle"}
        className={`text-sm leading-none ${
          pinned ? "text-amber-500" : "text-gray-300 dark:text-white/20"
        } hover:text-amber-500 transition`}
      >
        ★
      </button>
    </form>
  );
}

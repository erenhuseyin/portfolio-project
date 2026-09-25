"use client";

import { useState } from "react";
import { exportAllData } from "@/app/motun/export/actions";

export default function ExportButton() {
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    setBusy(true);
    const data = await exportAllData();
    setBusy(false);

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `motun-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleExport}
      className="hover:text-gray-900 dark:hover:text-white transition disabled:opacity-50"
    >
      {busy ? "Hazırlanıyor..." : "Dışa Aktar"}
    </button>
  );
}

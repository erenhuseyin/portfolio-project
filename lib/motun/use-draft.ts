"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Draft = { content: string; savedAt: number };

export function formatRelative(ts: number): string {
  const diffMin = Math.round((Date.now() - ts) / 60000);
  if (diffMin < 1) return "az önce";
  if (diffMin === 1) return "1 dakika önce";
  if (diffMin < 60) return `${diffMin} dakika önce`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour === 1) return "1 saat önce";
  return `${diffHour} saat önce`;
}

export function useDraftContent(initialContent: string) {
  const pathname = usePathname();
  const key = `motun-draft:${pathname}`;
  const [content, setContent] = useState(initialContent);
  const [draftBanner, setDraftBanner] = useState<Draft | null>(null);
  const skipNextSave = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const draft: Draft = JSON.parse(raw);
        if (draft.content && draft.content !== initialContent) {
          setDraftBanner(draft);
        }
      }
    } catch {
      // localStorage kullanılamıyorsa (gizli sekme/kota vb.) taslak özelliği sessizce devre dışı kalır.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify({ content, savedAt: Date.now() }));
      } catch {
        // bkz. yukarıdaki not
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, [content, key]);

  function restoreDraft() {
    if (draftBanner) setContent(draftBanner.content);
    setDraftBanner(null);
  }

  function dismissDraft() {
    try {
      localStorage.removeItem(key);
    } catch {
      // bkz. yukarıdaki not
    }
    setDraftBanner(null);
  }

  return { content, setContent, draftBanner, restoreDraft, dismissDraft };
}

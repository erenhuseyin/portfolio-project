"use client";

import Link from "next/link";
import { useSite } from "@/components/site/site-provider";

export default function NotFound() {
  const { t } = useSite();
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-site flex-col items-center justify-center px-5 text-center">
      <p className="select-none font-plex-mono text-7xl font-medium text-bp-line sm:text-8xl">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-bp-fg">{t.notFound.title}</h1>
      <p className="mt-3 max-w-sm text-bp-muted">{t.notFound.body}</p>
      <Link
        href="/"
        className="mt-8 rounded-md border border-bp-line bg-bp-surface px-4 py-2 font-plex-mono text-xs text-bp-accent transition-colors hover:border-bp-accent"
      >
        ← {t.notFound.home}
      </Link>
    </main>
  );
}

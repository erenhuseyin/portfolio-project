"use client";

import Image from "next/image";
import { LuDownload, LuGraduationCap, LuPresentation, LuTent } from "react-icons/lu";
import { education, volunteering } from "@/lib/site/content";
import { useSite } from "./site-provider";

const volunteerIcons = { camp: LuTent, teacher: LuPresentation } as const;

// Blueprint-style corner marks around the photo frame.
const corners = [
  "-left-2 -top-2 border-l border-t",
  "-right-2 -top-2 border-r border-t",
  "-left-2 -bottom-2 border-l border-b",
  "-right-2 -bottom-2 border-r border-b",
];

export default function Hero() {
  const { t, lang } = useSite();

  return (
    <section
      id="intro"
      className="grid items-center gap-12 py-16 sm:py-24 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16"
    >
      <div className="order-2 min-w-0 md:order-1">
        <p className="font-plex-mono text-sm text-bp-accent">{t.hero.name}</p>
        <h1 className="mt-4 text-balance text-5xl font-semibold leading-[0.95] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
          {t.hero.title}
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-bp-muted">{t.hero.intro}</p>
        <ul className="mt-6 grid gap-2 font-plex-mono text-sm text-bp-muted">
          <li className="flex items-start gap-2">
            <LuGraduationCap aria-hidden size={16} className="mt-0.5 shrink-0 text-bp-accent" />
            <span>
              {education.degree[lang]} · {education.school[lang]} · {education.period}
            </span>
          </li>
          {volunteering.map((v) => {
            const Icon = volunteerIcons[v.id as keyof typeof volunteerIcons];
            return (
              <li key={v.id} className="flex items-start gap-2">
                <Icon aria-hidden size={16} className="mt-0.5 shrink-0 text-bp-accent" />
                <span>{[v.role[lang], v.org?.[lang], v.period].filter(Boolean).join(" · ")}</span>
              </li>
            );
          })}
        </ul>
        <a
          href={`/cv/Huseyin-Eren-CV-${lang.toUpperCase()}.pdf`}
          download={`Huseyin-Eren-CV-${lang.toUpperCase()}.pdf`}
          className="mt-8 inline-flex items-center gap-2 rounded-md bg-bp-accent px-4 py-2.5 text-sm font-semibold text-bp-on-accent transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bp-accent"
        >
          <LuDownload aria-hidden size={16} />
          {t.hero.cv}
          <span className="font-plex-mono text-xs font-normal opacity-75">PDF</span>
        </a>
      </div>

      <div className="relative order-1 w-48 justify-self-start sm:w-60 md:order-2 md:w-72 md:justify-self-end">
        {corners.map((pos) => (
          <span key={pos} aria-hidden className={`absolute h-4 w-4 border-bp-accent ${pos}`} />
        ))}
        <div className="relative aspect-square overflow-hidden border border-bp-line bg-bp-surface">
          <Image
            src="/foto.png"
            alt={t.hero.photoAlt}
            fill
            priority
            sizes="(min-width: 768px) 288px, (min-width: 640px) 240px, 192px"
            className="object-cover object-top"
          />
        </div>
      </div>
    </section>
  );
}

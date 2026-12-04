"use client";

import { skillGroups, skillName, type SkillGroup } from "@/lib/site/content";
import SectionHeading from "./section-heading";
import { useSite } from "./site-provider";

// Literal class names so Tailwind can see them.
const tone: Record<SkillGroup["id"], { label: string; chip: string }> = {
  java: { label: "text-bp-java", chip: "border-bp-java/40 bg-bp-java/10" },
  domain: { label: "text-bp-fg", chip: "border-bp-fg/30 bg-bp-fg/[0.06]" },
  front: { label: "text-bp-front", chip: "border-bp-front/40 bg-bp-front/10" },
  design: { label: "text-bp-design", chip: "border-bp-design/40 bg-bp-design/10" },
  ai: { label: "text-bp-ai", chip: "border-bp-ai/40 bg-bp-ai/10" },
  tools: { label: "text-bp-muted", chip: "border-bp-line bg-bp-surface" },
};

export default function Skills() {
  const { t, lang } = useSite();

  return (
    <section aria-labelledby="skills-title" className="py-16 sm:py-20">
      <SectionHeading index="02" title={t.skills.heading} id="skills-title" />

      <div className="divide-y divide-dashed divide-bp-line border-y border-dashed border-bp-line">
        {skillGroups.map((group) => (
          <div key={group.id} className="grid gap-3 py-6 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8">
            <h3
              className={`pt-1 font-plex-mono text-sm font-medium uppercase tracking-wider ${tone[group.id].label}`}
            >
              {group.label[lang]}
            </h3>
            <ul className="flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li
                  key={skillName(item, "en")}
                  className={`rounded-md border px-2.5 py-1 text-sm text-bp-fg ${tone[group.id].chip}`}
                >
                  {skillName(item, lang)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

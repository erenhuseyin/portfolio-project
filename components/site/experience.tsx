"use client";

import { experiences, type Demo, type Experience as Item, type Localized } from "@/lib/site/content";
import SectionHeading from "./section-heading";
import { useSite } from "./site-provider";
import CallCenterDemo from "./viz/call-center";
import { PosDemo, TransferDemo } from "./viz/vpos";

/*
 * Layout: one timeline step per role. A role with projects gets a small dashed sub-timeline, one step per
 * project, each with its bullets always visible and its own demo beside it. Nothing to expand, no tabs.
 */

const demos: Record<Demo, React.ComponentType> = { pos: PosDemo, transfer: TransferDemo, crm: CallCenterDemo };

export default function Experience() {
  const { t } = useSite();

  return (
    <section aria-labelledby="experience-title" className="py-16 sm:py-20">
      <SectionHeading index="01" title={t.experience.heading} id="experience-title" />

      <ol>
        {experiences.map((item) => (
          <Role key={item.id} item={item} />
        ))}
      </ol>
    </section>
  );
}

function Role({ item }: { item: Item }) {
  const { t, lang } = useSite();
  const current = item.end === null;
  const period = `${item.start} — ${item.end ?? t.experience.present}`;

  return (
    <li className="group grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8">
      <p className="hidden pt-0.5 text-right font-plex-mono text-sm tabular-nums text-bp-muted sm:block">{period}</p>

      <div className="relative min-w-0 border-l border-bp-line pb-16 pl-6 group-last:pb-0 sm:pl-8">
        <span
          aria-hidden
          className={`absolute -left-[6px] top-[0.45rem] h-[11px] w-[11px] rounded-full border-2 ${
            current ? "border-bp-accent bg-bp-accent ring-4 ring-bp-accent/20" : "border-bp-muted bg-bp-bg"
          }`}
        />

        <Step demo={item.demo}>
          <p className="mb-1 font-plex-mono text-sm tabular-nums text-bp-muted sm:hidden">{period}</p>
          <h3 className="text-lg font-semibold leading-snug">{item.role[lang]}</h3>
          <p className="text-bp-muted">{item.org[lang]}</p>
          <p className="mt-3 max-w-[62ch] leading-relaxed text-bp-muted">{item.description[lang]}</p>
          {item.bullets && <Bullets items={item.bullets} />}
        </Step>

        {item.projects && (
          <ol className="mt-8 grid gap-10 border-l border-dashed border-bp-line">
            {item.projects.map((p) => (
              <li key={p.id} className="relative pl-5 sm:pl-6">
                <span aria-hidden className="absolute -left-[4.5px] top-[0.5rem] h-2 w-2 rotate-45 border border-bp-accent bg-bp-bg" />
                <Step demo={p.demo}>
                  <h4 className="font-semibold leading-snug">{p.name[lang]}</h4>
                  <Bullets items={p.bullets} />
                </Step>
              </li>
            ))}
          </ol>
        )}

        {item.tech && <p className="mt-6 font-plex-mono text-xs leading-relaxed text-bp-muted">{item.tech.join(" · ")}</p>}
      </div>
    </li>
  );
}

/** Text on the left, the step's demo on the right (stacked under the text below lg). */
function Step({ demo, children }: { demo?: Demo; children: React.ReactNode }) {
  const Demo = demo ? demos[demo] : null;
  if (!Demo) return <div className="min-w-0">{children}</div>;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
      <div className="min-w-0">{children}</div>
      {/* Cap the width so tablets don't stretch the demo. */}
      <div className="w-full min-w-0 max-w-md lg:max-w-none">
        <Demo />
      </div>
    </div>
  );
}

function Bullets({ items }: { items: Localized[] }) {
  const { lang } = useSite();
  return (
    <ul className="mt-3 grid max-w-[62ch] gap-1.5">
      {items.map((b) => (
        <li key={b.en} className="flex gap-2.5 text-[15px] leading-relaxed">
          <span aria-hidden className="mt-[0.65rem] h-1 w-1 shrink-0 rounded-full bg-bp-accent" />
          <span>{b[lang]}</span>
        </li>
      ))}
    </ul>
  );
}

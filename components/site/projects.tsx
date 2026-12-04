"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { projectCategories, projects, type Project, type ProjectCategory } from "@/lib/site/content";
import SectionHeading from "./section-heading";
import { useSite } from "./site-provider";

// Binder divider colors per category (literal class names so Tailwind sees them).
const tone: Record<ProjectCategory, { tab: string; active: string; page: string; text: string }> = {
  ecommerce: {
    tab: "border-bp-design/40 bg-bp-design/10",
    active: "border-bp-design/60 bg-bp-design/20",
    page: "border-bp-design/60 bg-bp-design/[0.06]",
    text: "text-bp-design",
  },
  "3d": {
    tab: "border-bp-java/40 bg-bp-java/10",
    active: "border-bp-java/60 bg-bp-java/20",
    page: "border-bp-java/60 bg-bp-java/[0.06]",
    text: "text-bp-java",
  },
  tracking: {
    tab: "border-bp-ai/40 bg-bp-ai/10",
    active: "border-bp-ai/60 bg-bp-ai/20",
    page: "border-bp-ai/60 bg-bp-ai/[0.06]",
    text: "text-bp-ai",
  },
  planner: {
    tab: "border-bp-plan/40 bg-bp-plan/10",
    active: "border-bp-plan/60 bg-bp-plan/20",
    page: "border-bp-plan/60 bg-bp-plan/[0.06]",
    text: "text-bp-plan",
  },
  portfolio: {
    tab: "border-bp-front/40 bg-bp-front/10",
    active: "border-bp-front/60 bg-bp-front/20",
    page: "border-bp-front/60 bg-bp-front/[0.06]",
    text: "text-bp-front",
  },
  game: {
    tab: "border-bp-game/40 bg-bp-game/10",
    active: "border-bp-game/60 bg-bp-game/20",
    page: "border-bp-game/60 bg-bp-game/[0.06]",
    text: "text-bp-game",
  },
};

// Number of columns on the divider page, by how many projects share the tab.
const columns: Record<number, string> = {
  1: "",
  2: "md:grid-cols-2",
  3: "md:grid-cols-2 lg:grid-cols-3",
};

// Project mockups, code-split so each loads only when its tab is opened.
const visuals: Record<string, React.ComponentType> = {
  "erhan-silver": dynamic(() => import("./viz/erhan-checkout")),
  "butik-karaca": dynamic(() => import("./viz/karaca-featured")),
  "dolap-imalat": dynamic(() => import("./viz/dolap-loop")),
  "sandalye-tasarla": dynamic(() => import("./viz/chair-loop")),
  "camofis": dynamic(() => import("./viz/camofis-loop")),
  "student-tracking": dynamic(() => import("./viz/tracking")),
  agenda: dynamic(() => import("./viz/agenda")),
  portfolio: dynamic(() => import("./viz/blueprint-xray")),
  "mobile-game": dynamic(() => import("./viz/hex-game")),
};

const host = (url: string) => new URL(url).host.replace(/^www\./, "");

export default function Projects() {
  const { t, lang } = useSite();
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(0);
  const [direction, setDirection] = useState(1);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  // Which edges of the tab strip have more tabs hidden behind them (drives the fade hints).
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 });
  }, []);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const select = (index: number, focus = false) => {
    const next = (index + projectCategories.length) % projectCategories.length;
    setDirection(next >= selected ? 1 : -1);
    setSelected(next);
    if (focus) tabRefs.current[next]?.focus({ preventScroll: true });
    // Center the chosen tab in the strip without scrolling the page itself.
    const el = strip.current;
    const tab = tabRefs.current[next];
    if (el && tab) {
      el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: projectCategories.length - 1,
    };
    if (e.key in keys) {
      e.preventDefault();
      select(keys[e.key], true);
    }
  };

  const category = projectCategories[selected];
  const items = projects.filter((p) => p.category === category.id);
  const c = tone[category.id];

  const fade = `linear-gradient(to right, ${edges.left ? "transparent 0, #000 2.5rem" : "#000 0"}, ${edges.right ? "#000 calc(100% - 2.5rem), transparent 100%" : "#000 100%"})`;

  return (
    <section aria-labelledby="projects-title" className="py-16 sm:py-20">
      <SectionHeading index="03" title={t.projects.heading} id="projects-title" />

      {/* Divider tabs */}
      <div
        role="tablist"
        aria-label={t.projects.heading}
        onKeyDown={onKeyDown}
        ref={strip}
        onScroll={measure}
        style={{ maskImage: fade, WebkitMaskImage: fade }}
        className="relative z-10 -mb-px flex snap-x scroll-px-2 gap-1 overflow-x-auto px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {projectCategories.map((cat, i) => {
          const active = i === selected;
          const count = projects.filter((p) => p.category === cat.id).length;
          return (
            <button
              key={cat.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`project-tab-${cat.id}`}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls="project-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => select(i)}
              className={`flex shrink-0 snap-start items-baseline gap-2 whitespace-nowrap rounded-t-lg border border-b-0 px-4 pb-2.5 pt-2 text-sm backdrop-blur-sm transition-[transform,background-color] duration-200 ${
                active
                  ? `${tone[cat.id].active} -translate-y-1 font-semibold text-bp-fg`
                  : `${tone[cat.id].tab} text-bp-muted hover:-translate-y-0.5 hover:text-bp-fg`
              }`}
            >
              {cat.label[lang]}
              {count > 1 && <span className="font-plex-mono text-[11px] font-normal text-bp-muted">{count}</span>}
            </button>
          );
        })}
      </div>

      {/* Divider page */}
      <div
        id="project-panel"
        role="tabpanel"
        aria-labelledby={`project-tab-${category.id}`}
        className={`relative overflow-hidden rounded-b-xl rounded-tr-xl border bg-bp-surface transition-colors duration-300 ${c.page}`}
        style={{ perspective: 1200 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={category.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 28 * direction, rotateY: -6 * direction }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -28 * direction, rotateY: 6 * direction }}
            transition={{ duration: reduce ? 0.1 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className={`grid gap-8 p-6 sm:p-8 ${columns[items.length] ?? columns[3]}`}
          >
            {items.length === 1 ? (
              <ProjectWide project={items[0]} textClass={c.text} />
            ) : (
              items.map((p) => <ProjectCard key={p.id} project={p} textClass={c.text} />)
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function ProjectText({ project, textClass, large }: { project: Project; textClass: string; large?: boolean }) {
  const { t, lang } = useSite();
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <h3 className={`font-semibold tracking-[-0.02em] ${large ? "text-3xl" : "text-xl"}`}>{project.name[lang]}</h3>
      <p className={`mt-2 leading-relaxed text-bp-muted ${large ? "mt-4 max-w-[52ch]" : "text-[15px]"}`}>
        {project.description[lang]}
      </p>

      {project.tech.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {project.tech.map((tech) => (
            <li key={tech} className="rounded-md border border-bp-line bg-bp-bg px-2 py-0.5 text-xs">
              {tech}
            </li>
          ))}
        </ul>
      )}

      {project.url && (
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t.projects.visit}: ${host(project.url)}`}
          className={`mt-auto inline-flex w-fit items-center gap-1 pt-5 font-plex-mono text-sm underline-offset-4 hover:underline ${textClass}`}
        >
          {host(project.url)}
          <FiArrowUpRight aria-hidden size={15} />
        </a>
      )}
    </div>
  );
}

/** Several projects share the tab: visual on top, text below. */
function ProjectCard({ project, textClass }: { project: Project; textClass: string }) {
  return (
    <article className="flex min-w-0 flex-col gap-5">
      <ProjectVisual project={project} textClass={textClass} />
      <ProjectText project={project} textClass={textClass} />
    </article>
  );
}

/** A single project fills the tab: text left, visual right. */
function ProjectWide({ project, textClass }: { project: Project; textClass: string }) {
  return (
    <article className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-10">
      <ProjectText project={project} textClass={textClass} large />
      {/* Visual first on phones so long descriptions don't push it out of view. */}
      <div className="order-first min-w-0 md:order-none">
        <ProjectVisual project={project} textClass={textClass} />
      </div>
    </article>
  );
}

function ProjectVisual({ project, textClass }: { project: Project; textClass: string }) {
  const { t, lang } = useSite();
  const Visual = visuals[project.id];
  return Visual ? <Visual /> : <VisualPlaceholder name={project.name[lang]} label={t.projects.visualSoon} textClass={textClass} />;
}

/** Blueprint-style empty figure; replaced by each project's own visual in later steps. */
function VisualPlaceholder({ name, label, textClass }: { name: string; label: string; textClass: string }) {
  return (
    <div className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-lg border border-dashed border-bp-line bg-bp-bg">
      <svg aria-hidden className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 75">
        <line x1="0" y1="0" x2="100" y2="75" className="stroke-bp-line" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        <line x1="100" y1="0" x2="0" y2="75" className="stroke-bp-line" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-3 border-t border-dashed border-bp-line bg-bp-bg/90 px-3 py-2 font-plex-mono text-[11px]">
        <span className={`truncate ${textClass}`}>FIG. — {name}</span>
        <span className="shrink-0 text-bp-muted">{label}</span>
      </div>
    </div>
  );
}

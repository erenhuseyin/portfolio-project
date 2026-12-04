"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { BrowserStage, Pointer, useTimeline } from "./stage";

/*
 * Butik Karaca: "featured" shelf with three outfits being added to the cart.
 * Colors follow the real site's tailwind config (karaca-butik-website).
 * Prices are demo values; the UI copy stays Turkish like the storefront.
 */
const C = { ink: "#111111", paper: "#ffffff", soft: "#f6f6f6", line: "#e8e8e8", mute: "#6b6b6b" };

const ITEMS = [
  { name: "Saten Bluz & Midi Etek", price: "₺1.890", src: "/projects/butik-karaca/saten-bluz-etek.jpg", colors: ["#efe6d8", "#111111"] },
  { name: "Beyaz Gömlek & Kumaş Pantolon", price: "₺1.490", src: "/projects/butik-karaca/gomlek-pantolon.jpg", colors: ["#ffffff", "#111111", "#c9b8a3"] },
  { name: "Blazer & Saten Elbise", price: "₺2.290", src: "/projects/butik-karaca/blazer-elbise.jpg", colors: ["#111111", "#3b3b3b"] },
];

// hover 0, add 0, hover 1, add 1, hover 2, add 2, rest
const DURATIONS = [1300, 1100, 1300, 1100, 1300, 1100, 1800];

const CARD_W = 140;
const GAP = 12;
const PAD = 18;

export default function KaracaFeatured() {
  const { frame, ref, reduce } = useTimeline(DURATIONS, 6);
  const active = frame < 6 ? Math.floor(frame / 2) : -1;
  const adding = frame < 6 && frame % 2 === 1;
  const count = reduce ? 0 : Math.min(3, Math.floor((frame + 1) / 2));
  const pointer =
    active >= 0
      ? { x: PAD + active * (CARD_W + GAP) + CARD_W / 2, y: 252 }
      : { x: 440, y: 310 };

  return (
    <BrowserStage url="butikkaraca.netlify.app" inViewRef={ref}>
      <div className="relative h-full w-full" style={{ background: C.paper, color: C.ink, fontFamily: "var(--font-plex-sans), system-ui" }}>
        {/* Header */}
        <div className="flex h-9 items-center justify-between border-b px-[18px]" style={{ borderColor: C.line }}>
          <span className="text-[12px] font-semibold tracking-[0.28em]">KARACA</span>
          <span className="flex gap-3 text-[9px]" style={{ color: C.mute }}>
            <span>Yeni Sezon</span>
            <span>Elbise</span>
            <span>Gömlek</span>
            <span>İndirim</span>
          </span>
          <span className="flex items-center gap-1 text-[10px]">
            Sepet
            <motion.span
              key={count}
              className="grid h-4 min-w-4 place-items-center rounded-full px-1 text-[8px] text-white"
              style={{ background: C.ink }}
              initial={{ scale: count ? 1.5 : 1 }}
              animate={{ scale: 1 }}
            >
              {count}
            </motion.span>
          </span>
        </div>

        {/* Section title */}
        <div className="flex items-baseline justify-between px-[18px] pb-3 pt-4">
          <span className="text-[15px] font-semibold">Öne Çıkanlar</span>
          <span className="text-[9px] underline underline-offset-2" style={{ color: C.mute }}>Tümünü gör</span>
        </div>

        {/* Cards */}
        <div className="flex px-[18px]" style={{ gap: GAP }}>
          {ITEMS.map((item, i) => {
            const isActive = i === active;
            const added = adding && isActive;
            return (
              <motion.div
                key={item.name}
                style={{ width: CARD_W }}
                animate={isActive ? { y: -4 } : { y: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 24 }}
              >
                <div
                  className="relative overflow-hidden rounded-md transition-shadow duration-300"
                  style={{ height: 175, background: C.soft, boxShadow: isActive ? "0 14px 30px rgba(17,17,17,.14)" : "none" }}
                >
                  <Image src={item.src} alt={item.name} fill sizes="(min-width: 768px) 160px, 30vw" className="object-cover" />
                  <AnimatePresence>
                    {isActive && (
                      <motion.span
                        className="absolute inset-x-2 bottom-2 grid h-7 place-items-center rounded text-[9px] font-medium tracking-wide text-white"
                        style={{ background: added ? "#2f7d55" : C.ink }}
                        initial={{ y: 36, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 36, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        {added ? "✓ Sepete eklendi" : "Sepete ekle"}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <p className="mt-2 truncate text-[10px]">{item.name}</p>
                <div className="mt-0.5 flex items-center justify-between">
                  <span className="text-[10px] font-semibold">{item.price}</span>
                  <span className="flex gap-1">
                    {item.colors.map((c) => (
                      <span key={c} className="h-2 w-2 rounded-full border" style={{ background: c, borderColor: C.line }} />
                    ))}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {!reduce && <Pointer x={pointer.x} y={pointer.y} clickKey={frame} clickDelay={frame % 2 === 0 && active >= 0 ? 1000 : undefined} />}
      </div>
    </BrowserStage>
  );
}

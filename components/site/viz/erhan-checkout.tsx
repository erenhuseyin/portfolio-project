"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { BrowserStage, Pointer, Typed, useTimeline } from "./stage";

/*
 * Erhan Silver: watch purchase with a mock checkout.
 * Colors and type follow the real site (src/index.css in erhan-silver-website).
 * The UI copy stays Turkish because it reproduces a Turkish storefront.
 */
const C = {
  paper: "#faf9f7",
  stone: "#f2f0ec",
  line: "#e6e2dc",
  ink: "#141414",
  mute: "#6f6a64",
  accent: "#4A7FA5",
  ok: "#2f7d55",
};
const serif = "Georgia, 'Times New Roman', serif";

const PRICE = "₺2.450";
// product → cart → checkout → payment → success
const DURATIONS = [2800, 2300, 3200, 3400, 2600];
const POINTER = [
  { x: 345, y: 292, delay: 1600 },
  { x: 367, y: 296, delay: 1300 },
  { x: 387, y: 222, delay: 2300 },
  { x: 240, y: 279, delay: 2500 },
  { x: 440, y: 312 },
];

export default function ErhanCheckout() {
  const { frame, ref, reduce } = useTimeline(DURATIONS, 3);
  const p = POINTER[frame];
  const inCart = frame >= 1 && frame <= 3;

  return (
    <BrowserStage url="erhansilver.com" inViewRef={ref}>
      <div className="relative h-full w-full" style={{ background: C.paper, color: C.ink, fontFamily: "var(--font-plex-sans), system-ui" }}>
        {/* Header */}
        <div className="flex h-9 items-center justify-between border-b px-[18px]" style={{ borderColor: C.line }}>
          <span style={{ fontFamily: serif, fontSize: 14 }}>Erhan Gümüş &amp; Saat</span>
          <span className="flex gap-3 text-[9px] uppercase tracking-[0.18em]" style={{ color: C.mute }}>
            <span>Kadın</span>
            <span>Erkek</span>
            <span style={{ color: C.ink }}>Saat</span>
          </span>
          <span className="relative text-[11px]">
            Sepet
            {inCart && (
              <span className="absolute -right-3 -top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full text-[8px] text-white" style={{ background: C.accent }}>
                1
              </span>
            )}
          </span>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={frame <= 1 ? "product" : frame}
            className="absolute inset-x-0 bottom-0 top-9"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.35 }}
          >
            {frame <= 1 && <ProductScreen pressed={frame === 0} />}
            {frame === 2 && <CheckoutScreen />}
            {frame === 3 && <PaymentScreen active={!reduce} />}
            {frame === 4 && <SuccessScreen />}
          </motion.div>
        </AnimatePresence>

        {/* Cart drawer over the product page */}
        <AnimatePresence>
          {frame === 1 && (
            <>
              <motion.div className="absolute inset-0 top-9" style={{ background: "rgba(20,20,20,.28)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              <motion.div
                className="absolute bottom-0 right-0 top-0 flex w-[210px] flex-col p-4"
                style={{ background: C.paper, borderLeft: `1px solid ${C.line}` }}
                initial={{ x: 210 }}
                animate={{ x: 0 }}
                exit={{ x: 210 }}
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
              >
                <span style={{ fontFamily: serif, fontSize: 15 }}>Sepetim (1)</span>
                <div className="mt-4 flex gap-2.5 border-b pb-3" style={{ borderColor: C.line }}>
                  <div className="relative h-14 w-12 overflow-hidden" style={{ background: C.stone }}>
                    <Image src="/projects/erhan-silver/watch.jpg" alt="" fill sizes="48px" className="object-cover" />
                  </div>
                  <div className="text-[10px] leading-snug">
                    <p>Çelik Kordon Erkek Saat</p>
                    <p style={{ color: C.mute }}>Adet: 1</p>
                    <p className="mt-1">{PRICE}</p>
                  </div>
                </div>
                <div className="mt-auto flex justify-between text-[10px]">
                  <span style={{ color: C.mute }}>Ara toplam</span>
                  <span>{PRICE}</span>
                </div>
                <span className="mt-2 grid h-8 place-items-center text-[9px] uppercase tracking-[0.2em] text-white" style={{ background: C.ink }}>
                  Ödemeye geç
                </span>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {!reduce && <Pointer x={p.x} y={p.y} clickKey={frame} clickDelay={p.delay} />}
      </div>
    </BrowserStage>
  );
}

function ProductScreen({ pressed }: { pressed: boolean }) {
  return (
    <div className="grid h-full grid-cols-[190px_1fr] gap-5 p-[18px]">
      <div className="relative overflow-hidden" style={{ background: C.stone }}>
        <Image src="/projects/erhan-silver/watch.jpg" alt="Çelik kordon erkek kol saati" fill sizes="(min-width: 768px) 200px, 40vw" className="object-cover" />
      </div>
      <div className="flex flex-col pt-2">
        <span className="text-[9px] uppercase tracking-[0.3em]" style={{ color: C.accent }}>Saat</span>
        <span className="mt-2 leading-tight" style={{ fontFamily: serif, fontSize: 21 }}>Çelik Kordon Erkek Saat</span>
        <span className="mt-3 text-[16px]">{PRICE}</span>
        <span className="mt-3 text-[10px] leading-relaxed" style={{ color: C.mute }}>
          Siyah kadran, paslanmaz çelik kordon. Günlük kullanım ve özel davetler için.
        </span>
        <span className="mt-3 flex items-center gap-1.5 text-[10px]" style={{ color: C.ok }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: C.ok }} /> Stokta
        </span>
        <motion.span
          className="mt-auto grid h-[34px] place-items-center text-[10px] uppercase tracking-[0.22em] text-white"
          style={{ background: C.ink }}
          animate={pressed ? { scale: [1, 1, 0.96, 1] } : { scale: 1 }}
          transition={{ duration: 2, times: [0, 0.8, 0.88, 1] }}
        >
          Sepete ekle
        </motion.span>
      </div>
    </div>
  );
}

function Field({ label, value, active, start = 0 }: { label: string; value: string; active: boolean; start?: number }) {
  return (
    <div>
      <span className="text-[8px] uppercase tracking-[0.15em]" style={{ color: C.mute }}>{label}</span>
      <div className="mt-0.5 h-6 border bg-white px-2 text-[10px] leading-6" style={{ borderColor: C.line }}>
        <Typed text={value} active={active} start={start} speed={35} />
      </div>
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <span className="flex items-center gap-2 text-[11px]" style={{ fontFamily: serif }}>
      <i className="grid h-4 w-4 place-items-center rounded-full text-[8px] not-italic text-white" style={{ background: C.ink, fontFamily: "inherit" }}>
        {n}
      </i>
      {title}
    </span>
  );
}

function CheckoutScreen() {
  return (
    <div className="h-full p-[18px]">
      <span className="text-[9px] uppercase tracking-[0.3em]" style={{ color: C.accent }}>Ödeme</span>
      <p style={{ fontFamily: serif, fontSize: 18 }}>Siparişi Tamamla</p>
      <div className="mt-3 grid grid-cols-[1fr_150px] gap-4">
        <div className="grid gap-2.5">
          <Step n={1} title="İletişim Bilgileri" />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ad Soyad" value="Ayşe Yılmaz" active />
            <Field label="Telefon" value="0532 000 00 00" active start={450} />
          </div>
          <Step n={2} title="Teslimat Adresi" />
          <Field label="Adres" value="Moda Cd. No:12, Kadıköy / İstanbul" active start={1000} />
        </div>
        <div className="flex flex-col border p-3" style={{ borderColor: C.line, background: "#fff" }}>
          <span style={{ fontFamily: serif, fontSize: 12 }}>Sipariş Özeti</span>
          <div className="mt-2 flex justify-between text-[9px]" style={{ color: C.mute }}>
            <span>Ürünler</span>
            <span>{PRICE}</span>
          </div>
          <div className="mt-2 flex justify-between border-t pt-2 text-[11px]" style={{ borderColor: C.line }}>
            <span>Toplam</span>
            <span>{PRICE}</span>
          </div>
          <span className="mt-auto grid h-7 place-items-center text-[8px] uppercase tracking-[0.2em] text-white" style={{ background: C.ink }}>
            Ödemeye geç
          </span>
        </div>
      </div>
    </div>
  );
}

function PaymentScreen({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col items-center p-[18px]">
      <span className="text-[9px] uppercase tracking-[0.3em]" style={{ color: C.accent }}>Güvenli Ödeme</span>
      <p style={{ fontFamily: serif, fontSize: 18 }}>Kart Bilgileri</p>
      <div className="mt-3 w-[260px] border bg-white p-4" style={{ borderColor: C.line }}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[9px]" style={{ color: C.mute }}>Ödenecek tutar: <b style={{ color: C.ink }}>{PRICE}</b></span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/projects/erhan-silver/paytr-logo.svg" alt="PayTR" className="h-3" />
        </div>
        <div className="grid gap-2">
          <Field label="Kart üzerindeki isim" value="AYŞE YILMAZ" active={active} />
          <Field label="Kart numarası" value="4355 0843 •••• 1234" active={active} start={500} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Son kullanma" value="08 / 28" active={active} start={1300} />
            <Field label="CVC" value="•••" active={active} start={1650} />
          </div>
        </div>
        <span className="mt-3 grid h-7 place-items-center text-[9px] uppercase tracking-[0.2em] text-white" style={{ background: C.ink }}>
          {PRICE} öde
        </span>
      </div>
    </div>
  );
}

function SuccessScreen() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <motion.span
        className="grid h-12 w-12 place-items-center rounded-full text-white"
        style={{ background: C.ok }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </motion.span>
      <p className="mt-4" style={{ fontFamily: serif, fontSize: 19 }}>Siparişiniz alındı</p>
      <p className="mt-1 text-[10px]" style={{ color: C.mute }}>Sipariş no: ES-24817 · Onay e-postası gönderildi</p>
    </div>
  );
}

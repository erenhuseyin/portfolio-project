"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCheck, FiLock, FiMessageSquare, FiX } from "react-icons/fi";
import { useSite } from "../site-provider";
import { MiniBrowser } from "./demo-card";
import FlowRail from "./flow-rail";
import { formatTry } from "./use-flow";

/*
 * Virtual POS as it really works: an online card payment with 3D Secure. The shopper fills the card
 * form on the merchant's checkout, is redirected to the issuing bank's 3DS page for a one-time code,
 * and comes back to the merchant's result page. Nothing is sent anywhere; it all runs in the browser.
 */

type Stage = "checkout" | "routing" | "challenge" | "verifying" | "result";
type Brand = "visa" | "mastercard" | "troy" | null;
type Outcome = { ok: true; auth: string; order: string } | { ok: false; reason: string };

const AMOUNT = 1250;
const OTP_SECONDS = 180;
const STEP_MS = 480;

/** Test cards: both pass Luhn; the second one is declined by the issuer after 3DS. */
const TEST_CARDS = [
  { number: "4111111111111111", name: "AYŞE YILMAZ", expiry: "12/29", cvc: "123", declines: false },
  { number: "5555555555554444", name: "MEHMET KAYA", expiry: "08/28", cvc: "321", declines: true },
];

const T = {
  tr: {
    nodes: ["Mağaza", "vPOS", "3DS", "Banka", "Callback"],
    host: { checkout: "magaza.test/odeme", acs: "acs.banka.test/3ds", result: "magaza.test/odeme/sonuc" },
    order: "Sipariş · 2 ürün",
    number: "Kart numarası",
    name: "Kart üzerindeki isim",
    expiry: "SKT (AA/YY)",
    cvc: "CVC",
    fillOk: "Test kartı",
    fillDecline: "Reddedilen kart",
    pay: (a: string) => `${a} öde`,
    privacy: "Gerçek kart girmeyin. Hiçbir veri gönderilmez.",
    errLuhn: "Geçersiz numara, aşağıdaki test kartlarını dene",
    errExpiry: "Son kullanma tarihi geçersiz",
    routing: ["Sanal POS'a iletiliyor…", "3D Secure sorgulanıyor…", "Bankanın doğrulama sayfasına yönlendiriliyor…"],
    bank: "BANKA · 3D Secure",
    merchant: "Üye işyeri",
    amount: "Tutar",
    card: "Kart",
    otpLabel: "Telefonunuza gönderilen 6 haneli kodu girin",
    sms: (c: string) => `Banka: ${c} kodu ile ${formatTry(AMOUNT, "tr")} tutarındaki işlemi onaylayın.`,
    smsTap: "koda dokun, otomatik dolsun",
    confirm: "Onayla",
    cancel: "İptal",
    wrong: (n: number) => `Kod hatalı. ${n} deneme hakkınız kaldı.`,
    verifying: "Doğrulanıyor, banka provizyon veriyor…",
    success: "Ödeme başarılı",
    failed: "Ödeme başarısız",
    orderNo: "Sipariş no",
    authCode: "Onay kodu",
    secured: "3D Secure ile doğrulandı",
    reasons: { cancel: "3D Secure doğrulaması iptal edildi.", timeout: "Doğrulama süresi doldu.", attempts: "Çok fazla hatalı kod girildi.", declined: "Banka işlemi reddetti: yetersiz bakiye." },
    again: "Yeni ödeme",
  },
  en: {
    nodes: ["Shop", "vPOS", "3DS", "Issuer", "Callback"],
    host: { checkout: "shop.test/checkout", acs: "acs.issuer.test/3ds", result: "shop.test/checkout/result" },
    order: "Order · 2 items",
    number: "Card number",
    name: "Name on card",
    expiry: "Expiry (MM/YY)",
    cvc: "CVC",
    fillOk: "Test card",
    fillDecline: "Declined card",
    pay: (a: string) => `Pay ${a}`,
    privacy: "Don't enter a real card. Nothing is sent.",
    errLuhn: "Invalid number, try a test card below",
    errExpiry: "Expiry date is invalid",
    routing: ["Sending to the virtual POS…", "Checking 3D Secure enrolment…", "Redirecting to the bank's verification page…"],
    bank: "BANK · 3D Secure",
    merchant: "Merchant",
    amount: "Amount",
    card: "Card",
    otpLabel: "Enter the 6-digit code sent to your phone",
    sms: (c: string) => `Bank: use ${c} to approve your ${formatTry(AMOUNT, "en")} payment.`,
    smsTap: "tap the code to fill it",
    confirm: "Confirm",
    cancel: "Cancel",
    wrong: (n: number) => `Wrong code. ${n} attempts left.`,
    verifying: "Verifying, the issuer is authorising…",
    success: "Payment successful",
    failed: "Payment failed",
    orderNo: "Order no",
    authCode: "Auth code",
    secured: "Verified with 3D Secure",
    reasons: { cancel: "3D Secure verification was cancelled.", timeout: "The verification timed out.", attempts: "Too many wrong codes.", declined: "The issuer declined: insufficient funds." },
    again: "New payment",
  },
};

const digits = (v: string) => v.replace(/\D/g, "");

const luhn = (num: string) => {
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let d = +num[num.length - 1 - i];
    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return num.length >= 13 && sum % 10 === 0;
};

const brandOf = (num: string): Brand => {
  if (/^4/.test(num)) return "visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(num)) return "mastercard";
  if (/^9792/.test(num)) return "troy";
  return null;
};

const expiryOk = (v: string) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const month = +m[1];
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const y = 2000 + +m[2];
  return y > now.getFullYear() || (y === now.getFullYear() && month >= now.getMonth() + 1);
};

const groupCard = (num: string) => num.replace(/(.{4})/g, "$1 ").trim();
const rand = (n: number) => String(Math.floor(10 ** (n - 1) + Math.random() * 9 * 10 ** (n - 1)));

export default function ThreeDsGame() {
  const { lang } = useSite();
  const t = T[lang];
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>("checkout");
  const [form, setForm] = useState({ number: "", name: "", expiry: "", cvc: "" });
  const [touched, setTouched] = useState({ number: false, expiry: false });
  const [active, setActive] = useState(-1);
  const [routeStep, setRouteStep] = useState(0);
  const [otp, setOtp] = useState("");
  const [code, setCode] = useState("");
  const [sms, setSms] = useState(false);
  const [left, setLeft] = useState(OTP_SECONDS);
  const [attempts, setAttempts] = useState(3);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const timers = useRef<number[]>([]);
  const step = reduce ? 0 : STEP_MS;

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const num = digits(form.number);
  const brand = brandOf(num);
  const numberOk = luhn(num) && num.length === 16;
  const valid = numberOk && expiryOk(form.expiry) && /^\d{3}$/.test(form.cvc) && form.name.trim().length > 2;

  const finish = useCallback(
    (o: Outcome) => {
      setActive(4);
      later(step, () => {
        setOutcome(o);
        setStage("result");
      });
    },
    [later, step]
  );

  const fail = useCallback((reason: keyof (typeof T)["tr"]["reasons"]) => finish({ ok: false, reason: T[lang].reasons[reason] }), [finish, lang]);

  // The OTP countdown on the bank's page.
  useEffect(() => {
    if (stage !== "challenge") return;
    if (left <= 0) {
      setStage("verifying");
      fail("timeout");
      return;
    }
    const id = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [stage, left, fail]);

  const pay = () => {
    if (!valid || stage !== "checkout") return;
    setStage("routing");
    setActive(0);
    setRouteStep(0);
    later(step, () => {
      setActive(1);
      setRouteStep(1);
    });
    later(step * 2, () => {
      setActive(2);
      setRouteStep(2);
    });
    later(step * 3 + 300, () => {
      setCode(rand(6));
      setOtp("");
      setLeft(OTP_SECONDS);
      setAttempts(3);
      setSms(false);
      setStage("challenge");
      later(reduce ? 0 : 900, () => setSms(true));
    });
  };

  const confirm = () => {
    if (otp.length !== 6) return;
    if (otp !== code) {
      const n = attempts - 1;
      setAttempts(n);
      setOtp("");
      if (n <= 0) {
        setStage("verifying");
        fail("attempts");
      }
      return;
    }
    setStage("verifying");
    setActive(3);
    const declines = TEST_CARDS.find((c) => c.number === num)?.declines ?? false;
    later(step * 2, () => (declines ? fail("declined") : finish({ ok: true, auth: rand(6), order: `A-${rand(5)}` })));
  };

  const cancel = () => {
    setStage("verifying");
    fail("cancel");
  };

  const restart = () => {
    clearTimers();
    setStage("checkout");
    setActive(-1);
    setOutcome(null);
    setForm({ number: "", name: "", expiry: "", cvc: "" });
    setTouched({ number: false, expiry: false });
  };

  const fill = (k: number) => {
    const c = TEST_CARDS[k];
    setForm({ number: groupCard(c.number), name: c.name, expiry: c.expiry, cvc: c.cvc });
    setTouched({ number: true, expiry: true });
  };

  const host = stage === "challenge" || stage === "verifying" ? (outcome ? t.host.result : t.host.acs) : stage === "result" ? t.host.result : t.host.checkout;
  const failed = stage === "result" && outcome?.ok === false;

  const input = "w-full rounded-md border border-bp-line bg-bp-bg px-2 py-1.5 font-plex-mono text-xs text-bp-fg outline-none transition-colors placeholder:text-bp-muted/60 focus:border-bp-accent";

  return (
    <div>
      {/* The address bar shows the redirect to the bank and back. */}
      <MiniBrowser host={host}>
          {(stage === "checkout" || stage === "routing") && (
            <div className={stage === "routing" ? "pointer-events-none opacity-50 transition-opacity" : ""}>
              <div className="mb-2.5 flex items-baseline justify-between border-b border-dashed border-bp-line pb-2">
                <span className="text-xs text-bp-muted">{t.order}</span>
                <span className="font-plex-mono text-base tabular-nums">{formatTry(AMOUNT, lang)}</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_4.5rem] gap-2">
                <label className="col-span-3 block">
                  {/* Brand sits on the label row so the field keeps its full width for 16px touch text. */}
                  <span className="mb-0.5 flex items-center justify-between text-[11px] text-bp-muted">
                    {t.number}
                    <span className="flex items-center gap-1 font-plex-mono text-[10px] font-semibold uppercase tracking-wide">
                      {brand}
                      {numberOk && <FiCheck aria-hidden className="text-bp-java" />}
                    </span>
                  </span>
                  <span className="block">
                    <input
                      className={`${input} max-[399px]:tracking-tighter ${touched.number && num.length === 16 && !numberOk ? "border-bp-design" : ""}`}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="0000 0000 0000 0000"
                      value={form.number}
                      data-field="number"
                      onBlur={() => setTouched((s) => ({ ...s, number: true }))}
                      onChange={(e) => setForm((f) => ({ ...f, number: groupCard(digits(e.target.value).slice(0, 16)) }))}
                    />
                  </span>
                </label>
                <label className="col-span-3 block">
                  <span className="mb-0.5 block text-[11px] text-bp-muted">{t.name}</span>
                  <input className={input} autoComplete="off" value={form.name} data-field="name" onChange={(e) => setForm((f) => ({ ...f, name: e.target.value.toLocaleUpperCase(lang === "tr" ? "tr-TR" : "en-US").slice(0, 26) }))} />
                </label>
                <label className="col-span-2 block">
                  <span className="mb-0.5 block text-[11px] text-bp-muted">{t.expiry}</span>
                  <input
                    className={`${input} ${touched.expiry && form.expiry.length === 5 && !expiryOk(form.expiry) ? "border-bp-design" : ""}`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="AA/YY"
                    value={form.expiry}
                    data-field="expiry"
                    onBlur={() => setTouched((s) => ({ ...s, expiry: true }))}
                    onChange={(e) => {
                      const d = digits(e.target.value).slice(0, 4);
                      setForm((f) => ({ ...f, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }));
                    }}
                  />
                </label>
                <label className="block">
                  <span className="mb-0.5 block text-[11px] text-bp-muted">{t.cvc}</span>
                  <input className={input} inputMode="numeric" autoComplete="off" placeholder="•••" value={form.cvc} data-field="cvc" onChange={(e) => setForm((f) => ({ ...f, cvc: digits(e.target.value).slice(0, 3) }))} />
                </label>
              </div>

              <p className="mt-1 min-h-[1rem] text-[11px] text-bp-design">
                {touched.number && num.length === 16 && !numberOk ? t.errLuhn : touched.expiry && form.expiry.length === 5 && !expiryOk(form.expiry) ? t.errExpiry : ""}
              </p>

              <div className="mt-1 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                <button type="button" onClick={() => fill(0)} className="tap rounded border border-bp-line px-2 py-1 font-plex-mono text-[10px] text-bp-muted hover:border-bp-accent hover:text-bp-fg">
                  {t.fillOk}<span className="hidden sm:inline"> · 4111…</span>
                </button>
                <button type="button" onClick={() => fill(1)} className="tap rounded border border-bp-line px-2 py-1 font-plex-mono text-[10px] text-bp-muted hover:border-bp-accent hover:text-bp-fg">
                  {t.fillDecline}<span className="hidden sm:inline"> · 5555…</span>
                </button>
                <button
                  type="button"
                  onClick={pay}
                  disabled={!valid || stage !== "checkout"}
                  className="tap col-span-2 flex items-center justify-center gap-1.5 rounded-md bg-bp-accent sm:ml-auto px-3 py-1.5 text-xs font-semibold text-bp-on-accent disabled:opacity-40"
                >
                  <FiLock aria-hidden size={11} />
                  {t.pay(formatTry(AMOUNT, lang))}
                </button>
              </div>
              <p className="mt-2 text-[10px] text-bp-muted">{t.privacy}</p>
            </div>
          )}

          {stage === "routing" && (
            <div className="absolute inset-x-3 bottom-3 rounded-md border border-bp-line bg-bp-surface px-3 py-2 font-plex-mono text-[11px] text-bp-fg shadow-sm">
              <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-bp-accent align-middle" aria-hidden />
              {t.routing[routeStep]}
            </div>
          )}

          {(stage === "challenge" || (stage === "verifying" && !outcome)) && (
            <motion.div initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="mx-auto max-w-[19rem] pb-16">
              <div className="mb-2 flex items-center justify-between border-b border-bp-line pb-2">
                <span className="font-plex-mono text-[11px] font-semibold tracking-wider text-bp-fg">{t.bank}</span>
                <span className="font-plex-mono text-[10px] uppercase text-bp-muted">{brand}</span>
              </div>
              <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                <dt className="text-bp-muted">{t.merchant}</dt>
                <dd className="text-right font-plex-mono">{t.host.checkout.split("/")[0]}</dd>
                <dt className="text-bp-muted">{t.amount}</dt>
                <dd className="text-right font-plex-mono tabular-nums">{formatTry(AMOUNT, lang)}</dd>
                <dt className="text-bp-muted">{t.card}</dt>
                <dd className="text-right font-plex-mono">•••• {num.slice(-4)}</dd>
              </dl>
              <p className="mb-1.5 text-xs">{t.otpLabel}</p>
              <div className="flex gap-2">
                <input
                  className={`${input} text-center text-base tracking-[0.4em]`}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="······"
                  value={otp}
                  data-field="otp"
                  disabled={stage !== "challenge"}
                  onChange={(e) => setOtp(digits(e.target.value).slice(0, 6))}
                  onKeyDown={(e) => e.key === "Enter" && confirm()}
                />
                <span className={`flex w-14 shrink-0 items-center justify-center rounded-md border border-bp-line font-plex-mono text-xs tabular-nums ${left <= 30 ? "text-bp-design" : "text-bp-muted"}`}>
                  {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-1 min-h-[1rem] text-[11px] text-bp-design">{attempts < 3 && stage === "challenge" ? t.wrong(attempts) : ""}</p>
              {stage === "challenge" ? (
                <div className="flex gap-2">
                  <button type="button" onClick={cancel} className="tap rounded-md border border-bp-line px-3 py-1.5 text-xs text-bp-muted hover:text-bp-fg">
                    {t.cancel}
                  </button>
                  <button type="button" onClick={confirm} disabled={otp.length !== 6} className="tap flex-1 rounded-md bg-bp-fg px-3 py-1.5 text-xs font-semibold text-bp-bg disabled:opacity-40">
                    {t.confirm}
                  </button>
                </div>
              ) : (
                <p className="font-plex-mono text-[11px] text-bp-muted">
                  <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-bp-accent align-middle" aria-hidden />
                  {t.verifying}
                </p>
              )}
            </motion.div>
          )}

          {/* The SMS arrives like a phone notification over the bank page. */}
          <AnimatePresence>
            {stage === "challenge" && sms && (
              <motion.button
                type="button"
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 14 }}
                onClick={() => setOtp(code)}
                data-sms={code}
                className="absolute bottom-2 right-2 flex w-[13.5rem] gap-2 rounded-xl border border-bp-line bg-bp-surface/95 p-2 text-left shadow-lg backdrop-blur"
              >
                <FiMessageSquare aria-hidden className="mt-0.5 shrink-0 text-bp-accent" size={13} />
                <span className="text-[10.5px] leading-snug text-bp-fg">
                  {t.sms(code)}
                  <span className="mt-0.5 block text-[10px] text-bp-muted">{t.smsTap}</span>
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          {stage === "result" && outcome && (
            <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center pt-4 text-center">
              <span className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full ${outcome.ok ? "bg-bp-java/15 text-bp-java" : "bg-bp-design/15 text-bp-design"}`}>
                {outcome.ok ? <FiCheck aria-hidden size={20} /> : <FiX aria-hidden size={20} />}
              </span>
              <p className="font-semibold">{outcome.ok ? t.success : t.failed}</p>
              <p className="font-plex-mono text-lg tabular-nums">{formatTry(AMOUNT, lang)}</p>
              {outcome.ok ? (
                <div className="mt-2 grid gap-0.5 font-plex-mono text-[11px] text-bp-muted">
                  <span>
                    {t.orderNo} #{outcome.order} · {t.authCode} {outcome.auth}
                  </span>
                  <span className="uppercase">
                    •••• {num.slice(-4)} · {brand}
                  </span>
                  <span className="mt-1 inline-flex items-center justify-center gap-1 text-bp-java">
                    <FiLock aria-hidden size={10} /> {t.secured}
                  </span>
                </div>
              ) : (
                <p className="mt-2 max-w-[18rem] text-xs text-bp-muted">{outcome.reason}</p>
              )}
              <button type="button" onClick={restart} className="tap mt-4 text-xs text-bp-accent underline-offset-2 hover:underline">
                {t.again} →
              </button>
            </motion.div>
          )}
      </MiniBrowser>

      <div className="mt-4">
        <FlowRail nodes={t.nodes} active={active} done={stage === "result" && !failed} failed={failed} />
      </div>
    </div>
  );
}

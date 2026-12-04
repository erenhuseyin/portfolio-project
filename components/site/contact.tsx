"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";
import { FiCheck, FiSend } from "react-icons/fi";
import emailjs, { EmailJSResponseStatus } from "@emailjs/browser";
import SectionHeading from "./section-heading";
import { useSite } from "./site-provider";

type Status = "idle" | "sending" | "sent" | "invalid" | "rate" | "server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Sends through EmailJS (same service/template as the old site). The template
 * reads `senderEmail` and `message`, so the name goes at the top of the message;
 * `name` and `reply_to` are passed too in case the template uses them.
 */
async function send(data: FormData): Promise<Status> {
  // Honeypot: real visitors never see or fill this field.
  if (String(data.get("company") ?? "").trim()) return "sent";

  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const message = String(data.get("message") ?? "").trim();
  if (name.length < 2 || !EMAIL_RE.test(email) || message.length < 10) return "invalid";

  try {
    await emailjs.send(
      process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
      process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
      { senderEmail: email, reply_to: email, name, message: `${name} <${email}>\n\n${message}` },
      // At most one message per 30 s from this browser.
      { publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!, limitRate: { id: "contact", throttle: 30_000 } },
    );
    return "sent";
  } catch (err) {
    return err instanceof EmailJSResponseStatus && err.status === 429 ? "rate" : "server";
  }
}

export default function Contact() {
  const { t } = useSite();
  const c = t.contact;
  const reduce = useReducedMotion();
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    const next = await send(new FormData(e.currentTarget));
    setStatus(next);
    if (next === "sent") form.current?.reset();
  };

  const row = "grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 border-b border-bp-line px-4 sm:grid-cols-[5.5rem_minmax(0,1fr)]";
  const label = "font-plex-mono text-xs text-bp-muted";
  const input = "w-full bg-transparent py-3 text-bp-fg outline-none placeholder:text-bp-muted/60";
  const error = status === "invalid" || status === "rate" || status === "server";

  return (
    <section aria-labelledby="contact-title" className="py-16 sm:py-20">
      <SectionHeading index="04" title={c.heading} id="contact-title" />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
        <div>
          <p className="max-w-[40ch] text-lg leading-relaxed">{c.lead}</p>
          <p className="mt-3 max-w-[45ch] leading-relaxed text-bp-muted">{c.body}</p>
        </div>

        {status === "sent" ? (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center rounded-xl border border-bp-line bg-bp-surface px-6 py-12 text-center"
            role="status"
          >
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-bp-java/15 text-bp-java">
              <FiCheck aria-hidden size={22} />
            </span>
            <p className="font-semibold">{c.sentTitle}</p>
            <p className="mt-1 max-w-[36ch] text-sm text-bp-muted">{c.sentBody}</p>
            <button type="button" onClick={() => setStatus("idle")} className="tap mt-5 font-plex-mono text-xs text-bp-accent underline-offset-2 hover:underline">
              {c.another} →
            </button>
          </motion.div>
        ) : (
          <form ref={form} onSubmit={onSubmit} className="overflow-hidden rounded-xl border border-bp-line bg-bp-surface" noValidate={false}>
            {/* Mail-composer header */}
            <div className="flex items-center justify-between border-b border-bp-line bg-bp-bg/60 px-4 py-2">
              <span className="flex gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-bp-line" />
                <span className="h-2.5 w-2.5 rounded-full bg-bp-line" />
                <span className="h-2.5 w-2.5 rounded-full bg-bp-line" />
              </span>
              <span className="font-plex-mono text-[11px] text-bp-muted">{c.newMessage}</span>
            </div>

            <div className={row}>
              <span className={label}>{c.to}</span>
              <span className="flex items-center gap-2 py-3">
                <span className="rounded-full border border-bp-accent/40 bg-bp-accent/10 px-2.5 py-0.5 text-sm">Hüseyin Eren</span>
              </span>
            </div>
            <label className={row}>
              <span className={label}>{c.name}</span>
              <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={input} placeholder={c.namePh} />
            </label>
            <label className={row}>
              <span className={label}>{c.from}</span>
              <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} placeholder={c.emailPh} />
            </label>

            {/* Honeypot: hidden from people and assistive tech. */}
            <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />

            <label className="block px-4">
              <span className="sr-only">{c.message}</span>
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={5000}
                rows={6}
                className={`${input} resize-y leading-relaxed`}
                placeholder={c.messagePh}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bp-line px-4 py-3">
              <p className={`text-sm ${error ? "text-bp-design" : "text-bp-muted"}`} aria-live="polite">
                {error ? c.errors[status] : c.privacy}
              </p>
              <button
                type="submit"
                disabled={status === "sending"}
                className="ml-auto inline-flex items-center gap-2 rounded-md bg-bp-accent px-4 py-2 text-sm font-semibold text-bp-on-accent transition-opacity disabled:opacity-60"
              >
                <FiSend aria-hidden size={14} className={status === "sending" ? "animate-pulse" : ""} />
                {status === "sending" ? c.sending : c.send}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

"use server";

import { headers } from "next/headers";

export type ContactResult = { ok: true } | { ok: false; error: "invalid" | "rate" | "server" };

const TO = "huseyineren.dev@gmail.com";
const FROM = "Portfolio <onboarding@resend.dev>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort, per-instance limit: 3 messages per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 3;
const hits = new Map<string, number[]>();

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendContact(formData: FormData): Promise<ContactResult> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("company") ?? "").trim()) return { ok: true };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (name.length < 2 || name.length > 100) return { ok: false, error: "invalid" };
  if (!EMAIL_RE.test(email) || email.length > 200) return { ok: false, error: "invalid" };
  if (message.length < 10 || message.length > 5000) return { ok: false, error: "invalid" };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return { ok: false, error: "rate" };
  hits.set(ip, [...recent, now]);

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("[contact] RESEND_API_KEY is not set");
    return { ok: false, error: "server" };
  }

  const html = `
    <div style="font-family:system-ui,sans-serif;color:#0d2240;max-width:560px">
      <p style="font-size:12px;color:#4e6585;margin:0 0 12px">erenhuseyin.com · contact form</p>
      <p style="margin:0 0 4px"><strong>${escape(name)}</strong> &lt;${escape(email)}&gt;</p>
      <hr style="border:none;border-top:1px solid #c9d7ea;margin:12px 0" />
      <p style="white-space:pre-wrap;line-height:1.6;margin:0">${escape(message)}</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: TO,
        reply_to: email,
        subject: `Portfolio: message from ${name.slice(0, 60)}`,
        html,
        text: `${name} <${email}>\n\n${message}`,
      }),
    });
    if (!res.ok) {
      console.error("[contact] Resend responded", res.status, await res.text());
      return { ok: false, error: "server" };
    }
  } catch (err) {
    console.error("[contact] Resend request failed", err);
    return { ok: false, error: "server" };
  }

  return { ok: true };
}

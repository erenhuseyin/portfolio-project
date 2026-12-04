"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

type NodeId = "client" | "gateway" | "eureka" | "customer" | "sales" | "notify";
type Kind = "register" | "http" | "feign";

const W = 116;
const H = 34;

const NODES: Record<NodeId, { x: number; y: number; label: string }> = {
  client: { x: 70, y: 180, label: "Client" },
  gateway: { x: 230, y: 180, label: "API Gateway" },
  customer: { x: 420, y: 80, label: "customer-service" },
  sales: { x: 420, y: 180, label: "sales-service" },
  notify: { x: 420, y: 280, label: "notification-service" },
  eureka: { x: 600, y: 180, label: "Eureka" },
};

const EDGES: { from: NodeId; to: NodeId; kind: Kind }[] = [
  { from: "client", to: "gateway", kind: "http" },
  { from: "gateway", to: "customer", kind: "http" },
  { from: "gateway", to: "sales", kind: "http" },
  { from: "gateway", to: "notify", kind: "http" },
  { from: "sales", to: "customer", kind: "feign" },
  { from: "sales", to: "notify", kind: "feign" },
  { from: "customer", to: "eureka", kind: "register" },
  { from: "sales", to: "eureka", kind: "register" },
  { from: "notify", to: "eureka", kind: "register" },
  { from: "gateway", to: "eureka", kind: "register" },
];

// One request's story, step by step.
const STEPS: { from: NodeId; to: NodeId; kind: Kind; label: string }[] = [
  { from: "customer", to: "eureka", kind: "register", label: "customer-service → Eureka: register" },
  { from: "sales", to: "eureka", kind: "register", label: "sales-service → Eureka: register" },
  { from: "notify", to: "eureka", kind: "register", label: "notification-service → Eureka: register" },
  { from: "client", to: "gateway", kind: "http", label: "Client → Gateway: POST /deals" },
  { from: "gateway", to: "eureka", kind: "register", label: "Gateway → Eureka: where is sales-service?" },
  { from: "eureka", to: "gateway", kind: "register", label: "Eureka → Gateway: sales-service @ 10.0.0.12" },
  { from: "gateway", to: "sales", kind: "http", label: "Gateway → sales-service: route request" },
  { from: "sales", to: "customer", kind: "feign", label: "sales → customer (Feign): GET /customers/42" },
  { from: "customer", to: "sales", kind: "feign", label: "customer → sales: 200 OK" },
  { from: "sales", to: "notify", kind: "feign", label: "sales → notification (Feign): dealCreated" },
  { from: "sales", to: "gateway", kind: "http", label: "sales-service → Gateway: 201 Created" },
  { from: "gateway", to: "client", kind: "http", label: "Gateway → Client: 201 Created" },
];

const STEP_MS = 900;

const packetClass: Record<Kind, string> = {
  http: "fill-bp-accent",
  feign: "fill-bp-java",
  register: "fill-bp-ai",
};

const edgeStyle: Record<Kind, { className: string; dash?: string }> = {
  http: { className: "stroke-bp-line" },
  feign: { className: "stroke-bp-java/60", dash: "6 4" },
  register: { className: "stroke-bp-ai/40", dash: "2 4" },
};

export default function CrmArchitecture() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduce) return;
    // Two extra ticks at the end as a pause before looping.
    const id = window.setInterval(() => setStep((s) => (s + 1) % (STEPS.length + 2)), STEP_MS);
    return () => window.clearInterval(id);
  }, [reduce]);

  const current = STEPS[step] as (typeof STEPS)[number] | undefined;
  const lit = new Set<NodeId>(current ? [current.from, current.to] : []);

  return (
    <div>
      <div className="overflow-x-auto">
        <svg viewBox="0 0 680 340" className="min-w-[520px]" role="img" aria-label="Client, API Gateway, customer, sales and notification services, and Eureka">
          {EDGES.map((e) => {
            const a = NODES[e.from];
            const b = NODES[e.to];
            const s = edgeStyle[e.kind];
            return (
              <line
                key={`${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeWidth={1.25}
                strokeDasharray={s.dash}
                className={s.className}
              />
            );
          })}

          {current && !reduce && (
            <motion.circle
              key={step}
              r={6}
              className={packetClass[current.kind]}
              initial={{ cx: NODES[current.from].x, cy: NODES[current.from].y }}
              animate={{ cx: NODES[current.to].x, cy: NODES[current.to].y }}
              transition={{ duration: STEP_MS / 1000 - 0.15, ease: "easeInOut" }}
            />
          )}

          {(Object.keys(NODES) as NodeId[]).map((id) => {
            const n = NODES[id];
            const active = lit.has(id);
            return (
              <g key={id}>
                <rect
                  x={n.x - W / 2}
                  y={n.y - H / 2}
                  width={W}
                  height={H}
                  rx={6}
                  strokeWidth={active ? 1.5 : 1}
                  className={`transition-colors duration-200 ${
                    active ? "fill-bp-surface stroke-bp-accent" : "fill-bp-surface stroke-bp-line"
                  }`}
                />
                <text
                  x={n.x}
                  y={n.y + 4}
                  textAnchor="middle"
                  className="fill-bp-fg font-plex-mono"
                  style={{ fontSize: 11 }}
                >
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-plex-mono text-[11px] text-bp-muted">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bp-accent" />HTTP</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bp-java" />Feign</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bp-ai" />Eureka</span>
      </div>
      <p className="mt-2 min-h-[1.25rem] font-plex-mono text-xs text-bp-fg" aria-live="off">
        {current ? current.label : "…"}
      </p>
    </div>
  );
}

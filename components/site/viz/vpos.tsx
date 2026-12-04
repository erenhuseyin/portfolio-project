"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { FiCheck } from "react-icons/fi";
import { useSite } from "../site-provider";
import { DemoCard } from "./demo-card";
import FlowRail from "./flow-rail";
import ThreeDsGame from "./vpos-3ds";
import { formatTry, useAnimatedNumber, useFlow } from "./use-flow";

const TRANSFER_NODES = ["BFF", "Transfer", "Fraud", "Ledger", "FAST"];

/** Virtual POS demo: an online card payment with 3D Secure. */
export function PosDemo() {
  const { t } = useSite();
  return (
    <DemoCard tabs={[{ id: "pos", label: t.vpos.modePos }]}>
      <ThreeDsGame />
    </DemoCard>
  );
}

/** Money transfer demo: a request walking through the transfer services. */
export function TransferDemo() {
  const { t } = useSite();
  return (
    <DemoCard tabs={[{ id: "transfer", label: t.vpos.modeTransfer }]}>
      <TransferGame />
    </DemoCard>
  );
}

/* ------------------------------------------------------------ Transfer */

const START = { sender: 8400, receiver: 2150 };
const TRANSFER_AMOUNTS = [250, 1000, 2500];

function TransferGame() {
  const { t, lang } = useSite();
  const reduce = useReducedMotion();
  const [balances, setBalances] = useState(START);
  const [amount, setAmount] = useState(TRANSFER_AMOUNTS[0]);
  const [stage, setStage] = useState<"idle" | "processing" | "sent">("idle");
  const flow = useFlow(TRANSFER_NODES.length);
  const sender = useAnimatedNumber(balances.sender);
  const receiver = useAnimatedNumber(balances.receiver);

  const insufficient = amount > balances.sender;

  const send = () => {
    if (stage === "processing" || insufficient) return;
    setStage("processing");
    flow.run(() => {
      setBalances((b) => ({ sender: b.sender - amount, receiver: b.receiver + amount }));
      setStage("sent");
    });
  };

  const account = (label: string, name: string, iban: string, balance: number) => (
    <div className="rounded-lg border border-bp-line bg-bp-bg px-3 py-2">
      <div className="flex items-baseline justify-between gap-2 text-[11px] text-bp-muted">
        <span className="uppercase tracking-wider">{label}</span>
        <span className="font-plex-mono">{iban}</span>
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-2">
        <span className="text-sm">{name}</span>
        <span className="font-plex-mono text-base tabular-nums">{formatTry(balance, lang)}</span>
      </div>
    </div>
  );

  return (
    <div className="text-sm">
      {account(t.vpos.sender, "Hüseyin E.", "TR12 •••• 4821", sender)}

      <div className="relative my-2 flex items-center gap-3 pl-6">
        {/* vertical track with a moving coin */}
        <span className="absolute bottom-[-0.5rem] left-[0.6rem] top-[-0.5rem] w-px bg-bp-line" aria-hidden />
        {stage === "processing" && !reduce && (
          <motion.span
            aria-hidden
            className="absolute left-[0.3rem] h-2.5 w-2.5 rounded-full bg-bp-accent shadow"
            initial={{ top: "-0.5rem" }}
            animate={{ top: "calc(100% + 0.25rem)" }}
            transition={{ duration: flow.totalMs / 1000, ease: "easeInOut" }}
          />
        )}
        <div className="flex flex-wrap gap-1.5">
          {TRANSFER_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={amount === a}
              disabled={stage === "processing"}
              onClick={() => {
                setAmount(a);
                if (stage === "sent") setStage("idle");
              }}
              className={`tap rounded-md border px-2 py-1 font-plex-mono text-xs tabular-nums transition-colors ${
                amount === a ? "border-bp-accent bg-bp-accent/10 text-bp-fg" : "border-bp-line text-bp-muted hover:text-bp-fg"
              }`}
            >
              {formatTry(a, lang)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={send}
          disabled={stage === "processing" || insufficient}
          className="tap ml-auto rounded-md bg-bp-accent px-3 py-1 text-xs font-semibold text-bp-on-accent disabled:opacity-40"
        >
          {t.vpos.send}
        </button>
      </div>

      {account(t.vpos.receiver, "Ayşe K.", "TR56 •••• 1937", receiver)}

      <div className="mt-2 flex min-h-[1.25rem] items-center justify-between gap-2 text-xs" aria-live="polite">
        <span className={insufficient ? "text-bp-design" : stage === "sent" ? "flex items-center gap-1 text-bp-java" : "text-bp-muted"}>
          {insufficient ? (
            t.vpos.insufficient
          ) : stage === "sent" ? (
            <>
              <FiCheck aria-hidden /> {t.vpos.sent}
            </>
          ) : stage === "processing" ? (
            t.vpos.processing
          ) : null}
        </span>
        {balances.sender !== START.sender && stage !== "processing" && (
          <button
            type="button"
            onClick={() => {
              flow.reset();
              setBalances(START);
              setStage("idle");
            }}
            className="tap text-bp-muted underline-offset-2 hover:text-bp-fg hover:underline"
          >
            {t.vpos.reset}
          </button>
        )}
      </div>

      <div className="mt-3">
        <FlowRail nodes={TRANSFER_NODES} active={flow.active} done={flow.done} />
      </div>
    </div>
  );
}

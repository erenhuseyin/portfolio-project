"use client";

import { motion } from "framer-motion";

type Props = {
  nodes: string[];
  /** Index of the node the packet has reached; -1 = idle. */
  active: number;
  done?: boolean;
  /** Paint the reached part red: the request ended in an error. */
  failed?: boolean;
};

/** A row of service nodes; segments fill as a request moves through them. */
export default function FlowRail({ nodes, active, done, failed }: Props) {
  return (
    <ol className="flex items-center" aria-hidden>
      {nodes.map((node, i) => {
        const reached = i <= active;
        return (
          <li key={node} className="flex flex-1 items-center last:flex-none">
            <span
              className={`shrink-0 rounded border px-1 py-0.5 font-plex-mono text-[9px] leading-none min-[400px]:px-1.5 min-[400px]:text-[10px] transition-colors duration-200 ${
                reached
                  ? failed
                    ? "border-bp-design bg-bp-design/15 text-bp-fg"
                    : done
                    ? "border-bp-java bg-bp-java/15 text-bp-fg"
                    : "border-bp-accent bg-bp-accent/15 text-bp-fg"
                  : "border-bp-line bg-bp-surface text-bp-muted"
              }`}
            >
              {node}
            </span>
            {i < nodes.length - 1 && (
              <span className="relative mx-0.5 h-px min-w-[4px] flex-1 bg-bp-line min-[400px]:mx-1 min-[400px]:min-w-[6px]">
                <motion.span
                  className={`absolute inset-y-0 left-0 ${failed ? "bg-bp-design" : done ? "bg-bp-java" : "bg-bp-accent"}`}
                  initial={false}
                  animate={{ width: i < active ? "100%" : "0%" }}
                  transition={{ duration: 0.25 }}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

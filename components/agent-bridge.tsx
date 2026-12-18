"use client";

import { useEffect } from "react";
import { createAgent, registerTools } from "@ui-sdk/react/agent";

export type MarketAgent = ReturnType<typeof createAgent>;

let agent: MarketAgent | undefined;

declare global {
  interface Window {
    /** The page's ui-sdk agent bridge, for the dev console and in-page agents. */
    agent?: MarketAgent;
  }
}

/**
 * One bridge for the whole app (DESIGN.md §3.4). Every ui-sdk control on the page is
 * reachable through `agent.snapshot()` / `agent.act()`, and through WebMCP in browsers
 * that provide `document.modelContext`.
 */
export function AgentBridge() {
  useEffect(() => {
    agent ??= createAgent({
      // A data-agent-confirm step waits for the person; everything else runs.
      allow: (step) => !step.confirm || window.confirm(step.confirm),
    });
    window.agent = agent;
    // The bridge already asks, so WebMCP doesn't ask twice.
    return registerTools(agent, { allow: () => true });
  }, []);
  return null;
}

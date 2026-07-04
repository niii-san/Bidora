"use client";

import { useEffect, useState } from "react";
import { timeLeft } from "@/lib/format";

/** Live-updating time-left label (updates every 30s). */
export function Countdown({ endsAt }: { endsAt: string | null }) {
  const [label, setLabel] = useState(() => timeLeft(endsAt));

  useEffect(() => {
    const interval = setInterval(() => setLabel(timeLeft(endsAt)), 30_000);
    return () => clearInterval(interval);
  }, [endsAt]);

  return <>{label}</>;
}

"use client";

import { useState } from "react";

export function useSimulatedLoading(delayMs = 250) {
  const [loading, setLoading] = useState(false);

  const triggerReload = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), delayMs);
  };

  return { loading, triggerReload };
}

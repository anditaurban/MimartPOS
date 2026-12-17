"use client";

import React from "react";
import { NavKey } from "@/lib/permissions";

/**
 * Pass-through wrapper; the actual sidebar & topbar are rendered persistently
 * by PersistentShell in root layout so they never remount across route clicks.
 */
export function AppShell({
  children,
}: {
  title: string;
  navKey: NavKey;
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

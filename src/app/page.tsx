"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePos } from "@/context/PosContext";

export default function HomePage() {
  const router = useRouter();
  const { isHydrated, currentUser } = usePos();

  useEffect(() => {
    if (!isHydrated) return;
    if (currentUser) {
      router.replace(currentUser.role === "kasir" ? "/pos" : "/dashboard");
    } else {
      router.replace("/login");
    }
  }, [isHydrated, currentUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      Mengalihkan...
    </div>
  );
}

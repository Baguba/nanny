"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function ThreadRefresher({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(id);
  }, [router, conversationId]);
  return null;
}

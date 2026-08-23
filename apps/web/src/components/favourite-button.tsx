"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { cn } from "@adera/ui/primitives";

export function FavouriteButton({
  caregiverId,
  initial,
  size = "md",
}: {
  caregiverId: string;
  initial: boolean;
  size?: "sm" | "md";
}) {
  const [saved, setSaved] = useState(initial);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function toggle() {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const { toggleFavouriteAction } = await import("@/server/actions/marketplace.actions");
      const res = await toggleFavouriteAction(caregiverId);
      if (res.error) {
        setSaved(!next);
        return;
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "Remove from favourites" : "Save to favourites"}
      className={cn(
        "inline-flex items-center justify-center rounded-full border transition",
        size === "md" ? "h-10 w-10" : "h-8 w-8",
        saved
          ? "border-clay-300 bg-clay-50 text-clay-600"
          : "border-pine-900/15 bg-white/70 text-pine-900/45 hover:text-clay-500",
        pending && "opacity-60",
      )}
    >
      <Heart className={cn(size === "md" ? "h-[18px] w-[18px]" : "h-4 w-4", saved && "fill-current")} />
    </button>
  );
}

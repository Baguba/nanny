"use client";

import { useActionState } from "react";
import { SendHorizonal } from "lucide-react";
import { cn } from "@adera/ui/primitives";

export function MessageComposer({ conversationId }: { conversationId?: string }) {
  const [state, action] = useActionState(
    async (_prev: unknown, fd: FormData) => {
      const { sendMessageAction } = await import("@/server/actions/marketplace.actions");
      return sendMessageAction(_prev, fd);
    },
    null,
  );

  return (
    <form action={action} className="flex items-end gap-2 border-t border-pine-900/8 bg-white/70 p-3">
      <input type="hidden" name="conversationId" value={conversationId ?? ""} />
      <textarea
        name="body"
        rows={1}
        required
        maxLength={4000}
        placeholder="Write a message…"
        className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-pine-900/15 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-pine-600 focus:ring-2 focus:ring-pine-600/15"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            (e.currentTarget.form as HTMLFormElement).requestSubmit();
          }
        }}
      />
      <button
        type="submit"
        aria-label="Send"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-900 text-cream-50 transition hover:bg-pine-800"
      >
        <SendHorizonal className="h-[18px] w-[18px]" />
      </button>
      {state?.error && <span className="sr-only">{state.error}</span>}
      <span className={cn("sr-only")} aria-live="polite">{state?.error}</span>
    </form>
  );
}

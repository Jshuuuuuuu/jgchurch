"use client";

import { useState, useTransition } from "react";
import { saveMember } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

export function MemberSaveForm({ children }: { children: React.ReactNode }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return <form method="post" className="space-y-6" aria-busy={pending} onSubmit={event => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await saveMember(form);
      if (result?.error) setError(result.error);
    });
  }}>
    <fieldset disabled={pending} className="min-w-0 space-y-6">{children}</fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" size="lg" disabled={pending} aria-live="polite">
      {pending ? "Saving…" : "Save member"}
    </Button>
  </form>;
}

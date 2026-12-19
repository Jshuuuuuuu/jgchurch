"use client";
import { useActionState, useState } from "react";
import { emptyTrash } from "@/app/admin/record-actions";

const labels = { event: "Events", qr: "QR codes", member: "Members", arc: "ARC entries", prayer: "Prayer requests" };
type Preview = Record<keyof typeof labels, number> & { total: number; revision: string };

export function EmptyTrash({ preview }: { preview: Preview }) {
  const [error, action, pending] = useActionState(emptyTrash, "");
  const [confirmation, setConfirmation] = useState("");
  if (!preview.total) return <p role="status">Trash is empty.</p>;
  return <form action={action} className="church-card max-w-2xl space-y-5 p-6">
    <h2 className="text-xl font-semibold">Delete all {preview.total} records in Trash?</h2>
    <p>This includes every page of Trash and previously archived members. Restore anything you want to keep first.</p>
    <dl className="divide-y">{Object.entries(labels).map(([key, label]) =>
      <div key={key} className="flex justify-between py-2"><dt>{label}</dt><dd>{preview[key as keyof typeof labels]}</dd></div>)}</dl>
    <div className="space-y-2 rounded-lg border border-destructive/40 p-4 text-sm">
      <strong>This cannot be undone. Related records may also be deleted beyond the counts above.</strong>
      {!!preview.event && <p>All QR codes and registrations for trashed events will be deleted, even if outside Trash. Remaining feedback and prayers lose their event link.</p>}
      {!!preview.member && <p>Trashed members lose all Sunday attendance and ministry assignments.</p>}
      {!!preview.arc && <p>Internal notes and empty ARC submissions will be removed.</p>}
      {!!preview.prayer && <p>Prayer contact details and private follow-ups will be removed.</p>}
      <p>The permanent Main QR and audit history are retained.</p>
    </div>
    <input type="hidden" name="revision" value={preview.revision} />
    <label className="block">Type <strong>DELETE ALL</strong> to confirm
      <input className="mt-2 block w-full rounded-lg border bg-background p-3" name="confirmation" autoComplete="off" required
        pattern="DELETE ALL" readOnly={pending} value={confirmation} onChange={e => setConfirmation(e.target.value)} />
    </label>
    <button disabled={pending || confirmation !== "DELETE ALL"} className="rounded-xl bg-destructive px-5 py-3 text-destructive-foreground disabled:opacity-50">
      {pending ? "Deleting…" : "Delete all permanently"}
    </button>
    {error && <p role="alert" className="text-destructive">{error}</p>}
  </form>;
}

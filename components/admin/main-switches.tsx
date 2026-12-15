"use client";
import { useActionState } from "react";
import { changeMainQR } from "@/app/admin/record-actions";

const switches = [["enabled", "Main QR"], ["arc", "ARC reflections"], ["prayer", "Prayer requests"]] as const;
export function MainSwitches(props: Record<"enabled" | "arc" | "prayer", boolean>) {
  const [message, action, pending] = useActionState(changeMainQR, "");
  return <form action={action}>
    {switches.map(([key, label]) => <div key={key} className="flex items-center justify-between gap-3 border-t py-2">
      <span className="text-sm font-medium">{label}</span>
      <button type="submit" role="switch" aria-label={label} aria-checked={props[key]} disabled={pending}
        name="change" value={key + (props[key] ? "-off" : "-on")}
        className={`flex w-20 items-center justify-between rounded-full px-3 py-2 text-sm font-semibold disabled:opacity-60 ${props[key] ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
        {props[key] ? "On" : "Off"}<span className="size-3 rounded-full bg-current" />
      </button>
    </div>)}
    <p role="status" className="mt-2 text-sm">{pending ? "Saving…" : message ||
      (!props.enabled || (!props.arc && !props.prayer) ? "Submissions are closed." :
       props.arc && props.prayer ? "Both forms are open." : props.arc ? "Only ARC is open." : "Only prayer requests are open.")}</p>
  </form>;
}

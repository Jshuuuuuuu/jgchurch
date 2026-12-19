"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function emptyTrash(_state: string, form: FormData) {
  await requireAdmin(["super_admin"]);
  const revision = form.get("revision");
  if (form.get("confirmation") !== "DELETE ALL" || typeof revision !== "string" || !/^[a-f0-9]{32}$/.test(revision)) {
    return "Review Trash and type DELETE ALL exactly.";
  }
  const db = await createClient();
  const { error } = await db.rpc("empty_trash", { p_revision: revision, p_confirmation: "DELETE ALL" });
  if (error) return error.code === "22023"
    ? "Trash changed. Refresh and review the updated counts before deleting."
    : "Could not confirm deletion. Refresh Trash before trying again.";
  revalidatePath("/admin", "layout");
  return "";
}

export async function changeMainQR(_state: string, form: FormData) {
  await requireAdmin(["super_admin"]);
  const change = String(form.get("change"));
  if (!/^(enabled|arc|prayer)-(on|off)$/.test(change)) return "Invalid setting.";
  const [key, value] = change.split("-");
  const db = await createClient();
  const { error } = await db.rpc("set_main_qr", { p_switch: key, p_enabled: value === "on" });
  if (error) return "Could not confirm this change. Refresh to check the current settings.";
  revalidatePath("/admin/qr");
  return "";
}

export async function permanentlyDeleteRecord(_state: { error: string }, form: FormData) {
  await requireAdmin(["super_admin"]);
  const parsed = z.object({
    id: z.string().uuid(), kind: z.enum(["event", "qr", "member", "arc", "prayer"]),
    confirmation: z.literal("DELETE"),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Type DELETE exactly to confirm this record’s permanent deletion." };
  try {
    const db = await createClient();
    const { error } = await db.rpc("permanently_delete_record", {
      p_kind: parsed.data.kind, p_id: parsed.data.id, p_confirmation: parsed.data.confirmation,
    });
    if (error) return { error: "Deletion not completed. The record must still be in Trash and migration 006 must be applied. Refresh before trying again." };
    revalidatePath("/admin", "layout");
    revalidatePath("/", "layout");
    return { error: "" };
  } catch { return { error: "Unable to confirm deletion. Refresh Trash to check whether the record still exists before retrying." }; }
}

export async function changeRecord(_state: { error: string; success?: string }, form: FormData) {
  const parsed = z.object({
    id: z.string().uuid(), kind: z.enum(["event", "qr", "member", "arc", "prayer"]),
    operation: z.enum(["trash", "restore", "activate", "deactivate"]),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Invalid request." };
  const { id, kind, operation } = parsed.data;
  const activation = operation === "activate" || operation === "deactivate";
  await requireAdmin(activation ? ["super_admin", "ministry_leader"] : ["super_admin"]);
  if (activation && kind !== "event" && kind !== "qr") return { error: "Invalid action." };
  try {
    const db = await createClient();
    const { error } = activation
      ? await db.rpc("set_link_active", { p_kind: kind, p_id: id, p_active: operation === "activate" })
      : await db.rpc("set_record_trash", { p_kind: kind, p_id: id, p_restore: operation === "restore" });
    if (error) return { error: "Change not saved. Check your permissions and that migration 005 is applied." };
    revalidatePath("/admin", "layout");
    revalidatePath("/", "layout");
    return { error: "", success: "Saved." };
  } catch { return { error: "Unable to confirm the change. Refresh before trying again." }; }
}

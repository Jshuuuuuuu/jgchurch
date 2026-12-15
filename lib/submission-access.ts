import "server-only";
import { getPublicEvent } from "@/lib/event-server";
import { QR_REQUIRED_MESSAGE } from "@/lib/submission-policy";

import { createClient } from "@/lib/supabase/server";

export function isMainQR(token: string) {
  return /^main_[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(token);
}

export async function mainAccess(token: string): Promise<{ arc: boolean; prayer: boolean } | null> {
  const db = await createClient();
  const { data, error } = await db.rpc("main_qr_access", { p_token: token });
  if (error) throw new Error("Main QR unavailable");
  return data;
}

export async function submissionAccess(token: string, kind: "arc" | "prayer") {
  if (token.length < 24 || token.length > 160) return QR_REQUIRED_MESSAGE;
  if (isMainQR(token)) {
    const access = await mainAccess(token);
    if (!access) return QR_REQUIRED_MESSAGE;
    return access[kind] ? null : "This form is currently closed. Please wait for an announcement from our church leaders.";
  }
  const event = await getPublicEvent(token);
  if (!event || event.event_type !== "sunday_service") return QR_REQUIRED_MESSAGE;
  return null;
}

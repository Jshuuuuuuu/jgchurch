import { createClient } from "@/lib/supabase/server";
import { MainSwitches } from "./main-switches";

export async function MainQR() {
  const db = await createClient();
  const { data, error } = await db.rpc("main_qr_settings");
  if (error || !data?.token) return <p className="mb-6" role="alert">Main QR unavailable. Check migration 008.</p>;
  return <section className="church-card mb-8 grid gap-6 p-5 sm:grid-cols-[200px_1fr]">
    <div className="text-center">
      <img src="/api/admin/qr/main" alt="Permanent church QR code" width={200} height={200} className="mx-auto" />
      <div className="flex justify-center gap-4 text-sm font-semibold text-primary underline">
        <a download="church-main-qr.png" href="/api/admin/qr/main?download=1">Download PNG</a>
        <a href={`/?token=${encodeURIComponent(data.token)}`} target="_blank" rel="noopener noreferrer">Preview</a>
      </div>
    </div>
    <div><h2 className="font-serif text-2xl font-semibold">Main QR</h2>
      <p className="my-2 text-sm text-muted-foreground">Print once and reuse. Turning off Main QR closes both forms and remembers their settings. Separate event links stay independent.</p>
      <MainSwitches enabled={data.enabled} arc={data.arc} prayer={data.prayer} />
    </div>
  </section>;
}

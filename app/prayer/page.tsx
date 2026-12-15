import { TURNSTILE_SITE_KEY } from "@/lib/turnstile-config";
import { submissionAccess } from "@/lib/submission-access";
import { SubmissionNotice } from "@/components/public/submission-notice";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/public-header";
import { PrayerForm } from "@/components/public/prayer-form";
export const metadata: Metadata = { title: "Prayer Request" };
export default async function PrayerPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token = "" } = await searchParams; let denied: string | null; try { denied = await submissionAccess(token, "prayer"); } catch { denied = "Submissions are temporarily unavailable. Please contact the church."; } if (denied) return <SubmissionNotice message={denied} />; return <><PublicHeader /><main className="page-shell max-w-2xl py-10 sm:py-14"><div className="public-intro mb-8"><p className="eyebrow">Held with care</p><h1 className="mt-3 font-serif text-4xl font-semibold">How can we pray with you?</h1><p className="mt-3 leading-7 text-muted-foreground">You decide who may see your request. Nothing is published automatically.</p></div><PrayerForm eventToken={token} turnstileSiteKey={TURNSTILE_SITE_KEY} /></main></>; }

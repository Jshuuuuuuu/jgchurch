import { isMainQR, mainAccess } from "@/lib/submission-access";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPublicEvent } from "@/lib/event-server";
import { ArrowRight, HeartHandshake, MessageCircleHeart, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/public/public-header";
export default async function Home({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  let main = null;
  if (isMainQR(token)) {
    try { main = await mainAccess(token); } catch {
      return <><PublicHeader /><main className="page-shell py-14">Please try again later. The church forms are temporarily unavailable.</main></>;
    }
    if (!main?.arc && !main?.prayer) return <><PublicHeader /><main className="page-shell my-12 max-w-2xl">
      <section className="public-intro"><h1 className="font-serif text-3xl font-semibold">Submissions are currently closed.</h1>
      <p className="mt-4 leading-7">Thank you for visiting Jesus Generation Church. Please wait for an announcement from our church leaders.</p>
      <a className="mt-5 inline-block text-primary underline" href={`/?token=${encodeURIComponent(token)}`}>Check again</a></section>
    </main></>;
  } else if (token) {
    let event = null;
    try { event = await getPublicEvent(token); } catch {
      return <><PublicHeader /><main className="page-shell public-intro my-12 max-w-2xl py-14"><h1 className="text-2xl font-semibold">Event information is unavailable</h1><p className="mt-3">Please try again later or contact the organizer.</p></main></>;
    }
    if (!event) return <><PublicHeader /><main className="page-shell py-14"><h1 className="text-2xl font-semibold">This event link is inactive or expired</h1><p className="mt-3">Ask the organizer for a current QR code.</p></main></>;
    if (event.event_type !== "sunday_service") redirect("/events/" + encodeURIComponent(token));
  }
  const suffix = token ? `?token=${encodeURIComponent(token)}` : "";
  return <><PublicHeader /><main><section className="page-shell grid min-h-[calc(100vh-8rem)] items-center gap-12 py-14 lg:grid-cols-[.9fr_1.1fr]"><div className="max-w-xl"><p className="eyebrow">A listening church community</p><h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.05] sm:text-6xl">Your voice matters.<br /><span className="text-primary">Your prayer matters.</span></h1><p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">A gentle, confidential space to reflect on church life or ask our prayer team to stand with you.</p><div className="mt-8 flex items-start gap-3 rounded-xl bg-secondary/60 p-4 text-sm"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><p>ARC reflections are anonymous. Prayer details are visible only to Super Admin accounts, for personal forwarding according to your preference.</p></div></div><div className="grid gap-5"><p className="rounded-2xl border border-primary/15 bg-secondary/50 p-5 text-sm leading-6">{main ? main.arc && main.prayer ? "Both forms are open." : main.arc ? "ARC is open. Prayer requests are currently closed." : "Prayer requests are open. ARC is currently closed." : "Scan an active church QR code or use the link shared by the church to submit."}</p>{(!main || main.arc) && <Choice href={`/arc${suffix}`} icon={<MessageCircleHeart />} title="ARC Reflection" description="Share an affirmation, recommendation, correction—or any combination." />}{(!main || main.prayer) && <Choice href={`/prayer${suffix}`} icon={<HeartHandshake />} title="Prayer Request" description="Let our prayer team know how they can pray with and support you." />}</div></section></main></>;
}
function Choice({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) { return <Link prefetch={false} href={href} className="church-card group p-6 sm:p-8 transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transform-none"><span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary [&>svg]:size-6">{icon}</span><div className="mt-7 flex items-end justify-between gap-5"><div><h2 className="text-2xl font-semibold">{title}</h2><p className="mt-2 max-w-md leading-7 text-muted-foreground">{description}</p></div><ArrowRight className="size-6 shrink-0 text-primary transition group-hover:translate-x-1" /></div></Link>; }

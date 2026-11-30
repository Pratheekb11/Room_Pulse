import type { Viewport } from "next";
import Link from "next/link";
import { Credit } from "@/components/Credit";
import { JoinForm } from "@/components/JoinForm";
import { FeatureList } from "@/components/FeatureList";
import { HowToButton } from "@/components/HowToButton";
import { LiveRoom } from "@/components/home/LiveRoom";
import { aiAvailable } from "@/lib/ai";
import { Logo } from "@/components/Logo";
import { WarmUp } from "@/components/WarmUp";
import { ACTIVITIES } from "@/lib/activities";
import { GrowOnView } from "@/components/GrowOnView";
import { LinkRow } from "@/components/home/LinkRow";
import { ROOMS, RoomScreen } from "@/components/home/RoomScreen";
import { ActivityList } from "@/components/home/ActivityList";
import { Reveal } from "@/components/home/Reveal";
import { Words } from "@/components/home/Words";
import { FOOTER_PRIVACY } from "@/lib/privacy";
import type { CSSProperties } from "react";

// the browser bar matches the page's dark canvas
export const viewport: Viewport = { themeColor: "#131314" };

const FREE = "Free. Start as a guest: no sign-up, nothing to install.";

const PULSE = "M2 16h52l7-11 9 22 8-17 5 6h75";

const H2 = "font-display font-normal text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.04] tracking-[-0.04em] text-ink";

// Quiet: two tones, one weight of type, hairlines and room; the colour comes from the slide designs on the screens,
// and the one blue (the logo's) marks the main button. PRODUCT.md: an all-round tool for every kind of room.
export default function Home() {
  return (
    <div className="quiet home-quiet min-h-dvh">
      <WarmUp />
      <header className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-3 px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-5 text-[15px] whitespace-nowrap sm:gap-7">
          <Link href="/admin" className="tap sweep text-ink-soft transition-colors hover:text-ink">
            Log in
          </Link>
          {/* on phones the hero's button is in the first screen; the header keeps to Log in */}
          <Link href="/admin" className="tap sweep hidden text-ink sm:inline">
            Create a presentation
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* phones and tablets: most people who arrive on a phone came to join, so the code box comes first */}
        <div aria-label="Join a presentation" role="region" className="animate-fade rounded-xl border border-line-strong bg-white px-3.5 pt-2.5 pb-3 sm:px-4 lg:hidden">
          <p className="text-sm text-ink sm:text-[15px]">Joining? Type the code from the screen.</p>
          <JoinForm />
        </div>
        {/* the hook: the headline beside a live room (a big screen in a real design, phones answering);
            on phones the room comes straight after the headline, before the buttons */}
        <section className="grid grid-cols-1 gap-x-14 gap-y-6 pt-5 pb-6 sm:gap-y-8 sm:pt-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-y-12 lg:pt-20">
          {/* on phones the headline, the room, then this line: the hook shows in the first screen */}
          <div className="contents lg:col-start-1 lg:row-start-1 lg:block lg:min-w-0 lg:self-end">
            <h1 className="font-display drift order-1 max-w-[15ch] text-[clamp(2.6rem,5.2vw,4.9rem)] leading-[1] font-normal tracking-[-0.045em] text-ink">
              <span className="block">
                <Words text="Know what the room thinks." />
              </span>
              <span className="block">
                <Words text="Right now." start={6} />
              </span>
            </h1>
            <p className="animate-fade order-3 max-w-md text-[17px] leading-relaxed text-pretty text-ink-soft [animation-delay:600ms] [animation-duration:1000ms] lg:mt-6">
              Ask your audience questions. They answer on their phones, and the results show up on your screen straight away.
            </p>
          </div>
          <div className="animate-fade order-2 min-w-0 sm:max-w-[36rem] lg:max-w-none [animation-delay:300ms] [animation-duration:1200ms] lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
            <LiveRoom />
          </div>
          <div className="animate-fade order-4 min-w-0 [animation-delay:800ms] [animation-duration:1000ms] lg:order-none lg:col-start-1 lg:row-start-2 lg:self-start">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link href="/admin" className="inline-flex h-12 items-center rounded-md bg-primary px-6 text-base font-medium text-canvas transition-colors hover:bg-primary-active">
                Create a presentation
              </Link>
              <HowToButton label="See how it works" className="tap sweep text-ink" />
            </div>
            <p className="mt-4 text-sm text-ink-soft">{FREE}</p>
            {/* from a laptop up the join box sits here, beside the room (phones have the bar at the top) */}
            <div className="mt-9 hidden max-w-md lg:block">
              <p className="text-[15px] text-ink">Have a code? Join a presentation.</p>
              <JoinForm />
            </div>
          </div>
        </section>

        <section className="pt-20 sm:pt-40" aria-labelledby="rooms-h">
          <Reveal>
            <h2 id="rooms-h" className={H2}>
              <Words text="For every kind of room" />
            </h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-pretty text-ink-soft">
              From a standup of five to a full hall: the same questions, on the same live screen, answered from phones.
            </p>
          </Reveal>
          <ul className="mt-12 grid grid-cols-1">
            {ROOMS.map((r, i) => (
              <li key={r.id} className="min-w-0">
                {/* phones: words, the room's screen, then what to start (the activities open under the tree, not above
                    it); from a tablet up the words and the links sit beside the screen, which stays at the top of its
                    row so opening the activities never moves it */}
                <Reveal delay={i * 120} className="rule grid grid-cols-1 gap-x-10 gap-y-6 pt-7 pb-10 md:grid-cols-2 md:grid-rows-[auto_1fr] lg:gap-x-16 lg:pt-8 lg:pb-16">
                  {/* a light passes along the rooms' lines in turn, so the three read as one */}
                  <span aria-hidden className="glint" style={{ "--i": i } as CSSProperties} />
                  <div className="min-w-0 md:col-start-1 md:row-start-1 md:self-end">
                    <h3 className="font-display text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.08] tracking-[-0.035em] text-ink">{r.room}</h3>
                    <p className="mt-3 max-w-md text-[17px] leading-relaxed text-pretty text-ink-soft">{r.line}</p>
                    <p className="mt-4 max-w-md text-[15px] leading-relaxed text-pretty text-muted">{r.uses.join(" · ")}</p>
                  </div>
                  {/* the room's screen in its own design; leaves and words grow in when scrolled to */}
                  <GrowOnView className="float-scroll min-w-0 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start">
                    <RoomScreen scene={r} />
                  </GrowOnView>
                  <div className="min-w-0 max-w-md md:col-start-1 md:row-start-2 md:self-start">
                    <LinkRow href={`/admin?template=${r.template}`}>{r.start}</LinkRow>
                    {r.kind === "tree" && <ActivityList featured={0} items={ACTIVITIES.map((a) => ({ id: a.id, label: a.label, blurb: a.blurb, minutes: a.minutes }))} />}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <section className="pt-20 sm:pt-40" aria-labelledby="features-h">
          <Reveal>
            <h2 id="features-h" className={H2}>
              <Words text="What you can do" />
            </h2>
          </Reveal>
          <Reveal>
            <FeatureList ai={aiAvailable()} />
          </Reveal>
        </section>

        <section className="pt-16 pb-20 text-center sm:pt-36 sm:pb-32">
          <Reveal>
            <div aria-hidden className="flex justify-center">
              <span className="thread h-14 sm:h-36" />
            </div>
            <h2 className={`${H2} mt-8 text-ink-soft sm:mt-10`}>
              <Words text="Ready when you are." />
            </h2>
            <Link href="/admin" className="tap font-display sweep sweep-lg mt-3 inline-block text-[clamp(2.4rem,7vw,5.5rem)] leading-[1.02] tracking-[-0.045em] text-primary transition-colors hover:text-primary-active">
              <Words text="Create a presentation" start={4} />
            </Link>
            <p className="mx-auto mt-6 max-w-md text-balance text-ink-soft">{FREE}</p>
            {/* a pulse line with a heartbeat running along it */}
            <svg aria-hidden viewBox="0 0 160 32" className="mx-auto mt-14 h-8 w-40 overflow-visible" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path pathLength={1} className="pulse-base" d={PULSE} stroke="var(--color-line-strong)" />
              <path pathLength={1} className="heartbeat" d={PULSE} stroke="var(--color-primary)" strokeWidth="2" />
            </svg>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-x-8 gap-y-6 px-5 pt-10 pb-4 text-sm text-ink-soft sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          <div>
            <Logo />
          </div>
          <p className="max-w-xs">
            {FOOTER_PRIVACY}{" "}
            <Link href="/privacy" className="tap sweep hover:text-ink">
              How we handle your data
            </Link>
          </p>
          <ul className="flex flex-col gap-6">
            <li>
              <Link href="/admin" className="tap sweep hover:text-ink">
                Create a presentation
              </Link>
            </li>
            <li>
              <Link href="/admin" className="tap sweep hover:text-ink">
                Log in
              </Link>
            </li>
          </ul>
          <div className="lg:text-right [&_p]:px-0 [&_p]:text-left lg:[&_p]:text-right">
            <Credit />
          </div>
        </div>
      </footer>
    </div>
  );
}

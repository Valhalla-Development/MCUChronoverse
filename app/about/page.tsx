import type { Metadata } from "next";
import Link from "next/link";
import { UiIcon } from "../components/ui-icon";

export const metadata: Metadata = {
    alternates: {
        canonical: "/about",
    },
    description:
        "Learn how MCU Chronoverse organises films, series, specials, shorts, and one-shots into one explorable story timeline.",
    openGraph: {
        description:
            "Learn how MCU Chronoverse organises films, series, specials, shorts, and one-shots into one explorable story timeline.",
        images: ["/og.png"],
        siteName: "MCU Chronoverse",
        title: "About the archive",
        type: "website",
        url: "/about",
    },
    title: "About the archive",
    twitter: {
        card: "summary_large_image",
        description:
            "Learn how MCU Chronoverse organises films, series, specials, shorts, and one-shots into one explorable story timeline.",
        images: ["/og.png"],
        title: "About the archive",
    },
};

const currentYear = new Date().getFullYear();

export default function AboutPage() {
    return (
        <main className="relative min-h-screen overflow-hidden">
            <div className="star-field" />
            <div className="grain" />
            <header className="bg-void/82 border-b border-white/10 backdrop-blur-xl">
                <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
                    <Link className="focus-ring inline-flex items-center gap-3" href="/">
                        <span className="border-signal/70 bg-signal/10 text-signal grid size-9 place-items-center border font-mono text-xs font-semibold">
                            616
                        </span>
                        <span className="text-sm font-semibold tracking-[0.23em] uppercase">
                            MCU <span className="text-white/45">Chronoverse</span>
                        </span>
                    </Link>
                    <Link
                        className="focus-ring text-muted hover:text-ink font-mono text-xs tracking-[0.18em] uppercase transition-colors"
                        href="/"
                    >
                        Return to timeline
                    </Link>
                </div>
            </header>

            <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
                <div className="grid items-end gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div>
                        <p className="text-gold flex items-center gap-3 font-mono text-xs tracking-[0.25em] uppercase">
                            <span className="bg-gold/70 h-px w-8" />
                            About the archive
                        </p>
                        <h1 className="mt-6 max-w-4xl text-5xl leading-[0.96] font-semibold tracking-[-0.055em] text-balance sm:text-7xl">
                            A clearer path through
                            <span className="block text-white/35">an expanding universe.</span>
                        </h1>
                        <p className="mt-7 max-w-2xl text-lg leading-8 text-white/56">
                            MCU Chronoverse is a fan-made guide built to make Marvel's sprawling
                            screen universe easier to explore, filter, and understand.
                        </p>
                    </div>

                    <aside className="border-gold/25 relative overflow-hidden border bg-[#0d0d0f]/90 p-6 sm:p-7">
                        <span className="bg-gold absolute top-0 left-0 h-px w-20" />
                        <p className="text-gold font-mono text-[0.72rem] tracking-[0.18em] uppercase">
                            First transmission
                        </p>
                        <h2 className="mt-5 text-2xl font-semibold tracking-[-0.035em]">
                            New to the MCU?
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-white/52">
                            Start in release-date order. A chronological watch can reveal future
                            events early, especially through post-credit scenes.
                        </p>
                        <Link
                            className="focus-ring text-signal hover:text-ink mt-6 inline-flex items-center gap-3 font-mono text-xs tracking-[0.14em] uppercase transition-colors"
                            href="/?order=release"
                        >
                            View release order
                            <UiIcon className="h-4 w-4" name="external-link" />
                        </Link>
                    </aside>
                </div>

                <div className="mt-20 grid gap-10 border-t border-white/10 pt-12 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
                    <div>
                        <p className="text-signal font-mono text-xs tracking-[0.2em] uppercase">
                            Reading the map
                        </p>
                        <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-balance">
                            Chronology is an interpretation.
                        </h2>
                    </div>

                    <div className="max-w-2xl leading-7 text-white/58">
                        <p>
                            There is no single definitive source for the MCU timeline. After
                            <em> Avengers: Endgame</em>, establishing a precise chronology became
                            increasingly difficult as Marvel introduced more interconnected stories,
                            the multiverse, alternate universes, and events outside the main
                            timeline.
                        </p>
                        <p className="mt-5">
                            Compare several timeline sources and you will likely find small
                            differences. Stories may contain conflicting dates or leave gaps that
                            require interpretation. That does not necessarily make one source wrong,
                            nor does it diminish the viewing experience. Many stories never directly
                            reference one another, so a little variation is reasonable.
                        </p>

                        <details className="group mt-8 border border-white/10 bg-white/2.5">
                            <summary className="focus-ring text-gold flex cursor-pointer list-none items-center justify-between gap-6 p-5 font-mono text-xs tracking-[0.12em] uppercase [&::-webkit-details-marker]:hidden">
                                <span>Spoiler: The Fantastic Four: First Steps</span>
                                <span
                                    aria-hidden="true"
                                    className="text-lg transition-transform group-open:rotate-45"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="border-t border-white/10 px-5 py-5 text-sm leading-7 text-white/50">
                                <em>The Fantastic Four: First Steps</em> is set in a
                                retro-futuristic alternate universe inspired by the 1960s. Its
                                events can be positioned by era, but treating that placement as part
                                of the main Earth-616 timeline would be misleading.
                            </p>
                        </details>
                    </div>
                </div>

                <footer className="mt-20 grid gap-8 border-t border-white/10 pt-8 text-xs leading-6 text-white/36 sm:grid-cols-2">
                    <p>
                        MCU Chronoverse is an independent fan project and is not affiliated with or
                        endorsed by Marvel Entertainment or The Walt Disney Company. Titles and
                        related properties belong to their respective owners.
                    </p>
                    <p className="sm:text-right">
                        Open-source software licensed under the GNU GPL v3.
                        <br />
                        Copyright © {currentYear} Valhalla Development{" "}
                        <a
                            className="focus-ring hover:text-ink text-white/65 underline decoration-white/20 underline-offset-4 transition-colors"
                            href="https://github.com/Valhalla-Development/MCUChronoverse"
                            rel="noreferrer"
                            target="_blank"
                        >
                            View on GitHub
                        </a>
                    </p>
                </footer>
            </section>
        </main>
    );
}

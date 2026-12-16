import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "../components/contact-form";
import { chronology } from "../data/chronology";

const developmentTurnstileSiteKey = "1x00000000000000000000AA";

export const metadata: Metadata = {
    alternates: {
        canonical: "/contact",
    },
    description:
        "Suggest timeline corrections, missing entries, date updates, and improvements for MCU Chronoverse.",
    openGraph: {
        description:
            "Suggest timeline corrections, missing entries, date updates, and improvements for MCU Chronoverse.",
        images: ["/og.png"],
        siteName: "MCU Chronoverse",
        title: "Contact the archive",
        type: "website",
        url: "/contact",
    },
    title: "Contact the archive",
    twitter: {
        card: "summary_large_image",
        description:
            "Suggest timeline corrections, missing entries, date updates, and improvements for MCU Chronoverse.",
        images: ["/og.png"],
        title: "Contact the archive",
    },
};

export default function ContactPage() {
    const turnstileSiteKey =
        process.env.NODE_ENV === "production"
            ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
            : developmentTurnstileSiteKey;
    if (!turnstileSiteKey) {
        throw new Error("NEXT_PUBLIC_TURNSTILE_SITE_KEY is required in production");
    }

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

            <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-24">
                <p className="text-gold flex items-center gap-3 font-mono text-xs tracking-[0.25em] uppercase">
                    <span className="bg-gold/70 h-px w-8" />
                    Archive corrections
                </p>
                <h1 className="mt-6 text-5xl leading-[0.96] font-semibold tracking-[-0.055em] text-balance sm:text-7xl">
                    Spotted something
                    <span className="block text-white/35">out of time?</span>
                </h1>
                <p className="mt-8 max-w-2xl text-lg leading-8 text-white/56">
                    Send a correction for an incorrect year, disputed placement, missing title, or
                    anything else that could make the archive better.
                </p>

                <div className="mt-12 border border-white/10 bg-[#0a0b0e]/88 p-5 backdrop-blur-xl sm:p-8">
                    <ContactForm
                        entries={chronology.map(
                            ({ contentType, placement, posterUrl, slug, title }) => ({
                                contentType,
                                placement,
                                posterUrl,
                                slug,
                                title,
                            })
                        )}
                        turnstileSiteKey={turnstileSiteKey}
                    />
                </div>
            </section>
        </main>
    );
}

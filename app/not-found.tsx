import Link from "next/link";

export default function NotFound() {
    return (
        <main className="grid min-h-screen place-items-center px-6 text-center">
            <div>
                <p className="text-signal font-mono text-xs tracking-[0.28em] uppercase">
                    Timeline divergence / 404
                </p>
                <h1 className="mt-5 text-5xl font-semibold tracking-tighter">
                    This branch does not exist.
                </h1>
                <p className="text-muted mx-auto mt-5 max-w-md leading-7">
                    Return to the sacred timeline and continue exploring the Chronoverse.
                </p>
                <Link
                    className="focus-ring hover:border-signal hover:text-signal mt-8 inline-flex border border-white/15 px-6 py-3 text-sm font-semibold transition-colors"
                    href="/"
                >
                    Return to timeline
                </Link>
            </div>
        </main>
    );
}

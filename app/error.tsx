"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
    return (
        <main className="grid min-h-screen place-items-center px-6 text-center">
            <div>
                <p className="text-signal font-mono text-xs tracking-[0.28em] uppercase">
                    Temporal anomaly
                </p>
                <h1 className="mt-5 text-5xl font-semibold tracking-tighter">
                    The timeline destabilized.
                </h1>
                <p className="text-muted mx-auto mt-5 max-w-md leading-7">
                    The archive encountered an unexpected branch. Try restoring the current view.
                </p>
                <button
                    className="focus-ring hover:border-signal hover:text-signal mt-8 border border-white/15 px-6 py-3 text-sm font-semibold transition-colors"
                    onClick={reset}
                    type="button"
                >
                    Restore timeline
                </button>
            </div>
        </main>
    );
}

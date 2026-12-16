export default function Loading() {
    return (
        <main className="bg-void text-ink grid min-h-screen place-items-center">
            <div className="text-center">
                <span className="bg-signal mx-auto block size-2 animate-pulse rounded-full shadow-[0_0_18px_var(--signal)]" />
                <p className="text-muted mt-5 font-mono text-xs tracking-[0.24em] uppercase">
                    Aligning timeline
                </p>
            </div>
        </main>
    );
}

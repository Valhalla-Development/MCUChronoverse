import type { TimelineEntry } from "./types";

export const METADATA_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface MetadataCacheRecord {
    fetchedAt: string;
    status: "failed" | "resolved";
}

export function isMetadataCacheRecordStale(
    record: MetadataCacheRecord | undefined,
    now = Date.now()
): boolean {
    if (record?.status !== "resolved") {
        return true;
    }

    const fetchedAt = Date.parse(record.fetchedAt);
    return !Number.isFinite(fetchedAt) || now - fetchedAt > METADATA_MAX_AGE_MS;
}

const showUrl = /^https:\/\/app\.trakt\.tv\/shows\/[^/?#]+$/u;

function matchesSeason(
    { season, status }: Pick<TimelineEntry, "season" | "status">,
    traktUrl: string
): boolean {
    if (!season) {
        return !traktUrl.includes("/seasons/");
    }
    // Upcoming seasons may only have a show page until Trakt lists them.
    return (
        traktUrl.endsWith(`/seasons/${season}`) ||
        (status === "announced" && showUrl.test(traktUrl))
    );
}

/** A newly released title can still have a fresh cache record from before its premiere. */
export function matchesMetadataSeed(
    entry: Pick<TimelineEntry, "imdbUrl" | "season" | "status" | "title">,
    record:
        | {
              requestedTitle: string;
              source: Pick<TimelineEntry, "imdbUrl" | "rating" | "runtime" | "traktUrl"> | null;
          }
        | undefined
): boolean {
    const source = record?.source;
    if (!source || record.requestedTitle !== entry.title || source.imdbUrl !== entry.imdbUrl) {
        return false;
    }
    if (!matchesSeason(entry, source.traktUrl)) {
        return false;
    }
    if (entry.status === "announced") {
        return source.rating === undefined;
    }
    const rating = source.rating ?? 0;
    return source.runtime.trim().length > 0 && rating > 0 && rating <= 10;
}

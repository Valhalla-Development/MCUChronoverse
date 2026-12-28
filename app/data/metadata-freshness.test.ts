/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test";
import {
    isMetadataCacheRecordStale,
    METADATA_MAX_AGE_MS,
    matchesMetadataSeed,
} from "./metadata-freshness";

const now = Date.parse("2026-09-02T12:00:00.000Z");

describe("timeline metadata freshness", () => {
    test("keeps resolved metadata for thirty days", () => {
        expect(
            isMetadataCacheRecordStale(
                {
                    fetchedAt: new Date(now - METADATA_MAX_AGE_MS).toISOString(),
                    status: "resolved",
                },
                now
            )
        ).toBeFalse();
    });

    test("refreshes old, failed, missing, and invalid metadata", () => {
        expect(
            isMetadataCacheRecordStale(
                {
                    fetchedAt: new Date(now - METADATA_MAX_AGE_MS - 1).toISOString(),
                    status: "resolved",
                },
                now
            )
        ).toBeTrue();
        expect(
            isMetadataCacheRecordStale(
                { fetchedAt: new Date(now).toISOString(), status: "failed" },
                now
            )
        ).toBeTrue();
        expect(isMetadataCacheRecordStale(undefined, now)).toBeTrue();
        expect(
            isMetadataCacheRecordStale({ fetchedAt: "invalid", status: "resolved" }, now)
        ).toBeTrue();
    });
});

test("changes to release status or season invalidate otherwise fresh provider data", () => {
    const imdbUrl = "https://www.imdb.com/title/tt16027074/";
    const entry = {
        imdbUrl,
        title: "Your Friendly Neighborhood Spider-Man Season 2",
        season: 2,
        status: "announced",
    } as const;
    const record = {
        requestedTitle: entry.title,
        source: {
            imdbUrl,
            runtime: "",
            traktUrl: "https://app.trakt.tv/shows/your-friendly-neighborhood-spider-man/seasons/2",
        },
    };
    expect(matchesMetadataSeed(entry, record)).toBe(true);
    const released = { ...entry, status: "released" } as const;
    expect(matchesMetadataSeed(released, record)).toBe(false);
    const complete = { ...record, source: { ...record.source, rating: 8, runtime: "30m" } };
    expect(matchesMetadataSeed(released, complete)).toBe(true);
    expect(matchesMetadataSeed({ ...released, season: 1 }, complete)).toBe(false);
    expect(
        matchesMetadataSeed(
            { ...released, imdbUrl: "https://www.imdb.com/title/tt16026746/" },
            complete
        )
    ).toBe(false);
});

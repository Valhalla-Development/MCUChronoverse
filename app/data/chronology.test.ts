import { expect, test } from "bun:test";
import { chronology, curatedChronology, validateChronology } from "./chronology";
import { matchesMetadataSeed } from "./metadata-freshness";
import titleMetadata from "./title-metadata.json";

test("every seed has one resolved provider record with its own identity and artwork", () => {
    const cache = new Map(Object.entries(titleMetadata));
    expect([...cache.keys()].sort()).toEqual(curatedChronology.map((entry) => entry.slug).sort());
    for (const entry of curatedChronology) {
        const record = cache.get(entry.slug);
        expect(record?.status).toBe("resolved");
        expect(matchesMetadataSeed(entry, record)).toBe(true);
        expect(record?.requestedTitle).toBe(entry.title);
        expect(record?.source.imdbUrl).toBe(entry.imdbUrl);
        expect(record?.source.posterUrl.startsWith("https://")).toBe(true);
        expect(record?.source.traktUrl.startsWith("https://app.trakt.tv/")).toBe(true);
        expect(record?.source.genres.length).toBeGreaterThan(0);
    }
});

test("released entries have real runtimes and scores, upcoming titles have no rating", () => {
    for (const entry of chronology) {
        expect(entry.description.trim().length).toBeGreaterThan(0);
        if (entry.status === "released") {
            expect(entry.runtime.trim().length).toBeGreaterThan(0);
            expect(entry.rating).toBeGreaterThan(0);
            expect(entry.rating).toBeLessThanOrEqual(10);
            if (entry.season) {
                expect(entry.traktUrl.endsWith(`/seasons/${entry.season}`)).toBe(true);
            }
        } else {
            expect(entry.rating).toBeUndefined();
        }
    }
});

test("only announcements allow partial dates and impossible dates are rejected", () => {
    const [entry] = chronology;
    for (const releaseDate of ["2028", "2028-10"]) {
        expect(validateChronology([{ ...entry, releaseDate }])).toHaveLength(1);
        expect(validateChronology([{ ...entry, status: "announced", releaseDate }])).toEqual([]);
    }
    for (const releaseDate of [
        "2027-02-29",
        "2027-13",
        "2027-0",
        "2027-02-30",
        "2027-01-1",
        "2027-01-01T00:00:00Z",
    ]) {
        expect(validateChronology([{ ...entry, status: "announced", releaseDate }])).toHaveLength(
            1
        );
    }
    expect(validateChronology([{ ...entry, releaseDate: "2028-02-29" }])).toEqual([]);
});

test("a show can share an IMDb ID across seasons but never repeat a season", () => {
    const first = { ...chronology[0], season: 1 };
    const second = { ...first, chronologyOrder: 20, slug: "second-season" };
    expect(validateChronology([first, second])).toEqual([
        { message: "Duplicate IMDb title and season", slug: second.slug },
    ]);
    expect(validateChronology([first, { ...second, season: 2 }])).toEqual([]);
    expect(validateChronology([{ ...first, season: 0 }])).toHaveLength(1);
});

test("released films and specials have explicit credit scene information", () => {
    for (const entry of chronology) {
        if (
            entry.status === "released" &&
            (entry.contentType === "film" || entry.contentType === "special")
        ) {
            expect(typeof entry.creditScenes?.during).toBe("boolean");
            expect(typeof entry.creditScenes?.after).toBe("boolean");
        }
    }
});

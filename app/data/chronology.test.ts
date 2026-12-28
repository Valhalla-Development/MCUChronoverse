import { expect, test } from "bun:test";
import { chronology, curatedChronology } from "./chronology";
import titleMetadata from "./title-metadata.json";

test("every seed has one resolved provider record with its own identity and artwork", () => {
    const cache = new Map(Object.entries(titleMetadata));
    expect([...cache.keys()].sort()).toEqual(curatedChronology.map((entry) => entry.slug).sort());
    for (const entry of curatedChronology) {
        const record = cache.get(entry.slug);
        expect(record?.status).toBe("resolved");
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

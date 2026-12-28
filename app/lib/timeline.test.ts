/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test";
import { chronology, validateChronology } from "../data/chronology";
import {
    emptyTimelineFilters,
    filterTimeline,
    isWatchable,
    parseTimelineFilters,
    serializeTimelineFilters,
    timelineNodePosition,
} from "./timeline";

describe("chronology", () => {
    test("contains valid unique entries", () => {
        expect(validateChronology(chronology)).toEqual([]);
    });

    test("uses contiguous chronological display positions", () => {
        const orders = chronology.map((entry) => entry.chronologyOrder);
        expect(orders).toEqual(chronology.map((_, index) => (index + 1) * 10));
    });
});

describe("Sony chronology", () => {
    test("places legacy Spider-Man films before the other reference blocks", () => {
        const sony = chronology.filter((entry) => entry.universe === "Earth-96283");
        expect(
            sony.map((entry) => [entry.slug, entry.placement, entry.releaseDate, entry.imdbUrl])
        ).toEqual([
            ["spider-man-2002", "2002", "2002-05-03", "https://www.imdb.com/title/tt0145487/"],
            ["spider-man-2-2004", "2004", "2004-06-30", "https://www.imdb.com/title/tt0316654/"],
            ["spider-man-3-2007", "2007", "2007-05-04", "https://www.imdb.com/title/tt0413300/"],
        ]);
        const ordered = filterTimeline(chronology, emptyTimelineFilters);
        const andrew = chronology.filter((entry) => entry.universe === "Earth-120703");
        expect(
            andrew.map((entry) => [entry.title, entry.placement, entry.releaseDate, entry.imdbUrl])
        ).toEqual([
            [
                "The Amazing Spider-Man",
                "2012",
                "2012-07-03",
                "https://www.imdb.com/title/tt0948470/",
            ],
            [
                "The Amazing Spider-Man 2",
                "2014",
                "2014-05-02",
                "https://www.imdb.com/title/tt1872181/",
            ],
        ]);
        const foxIndex = ordered.findIndex((entry) => entry.slug === "logan-2017");
        expect(ordered.slice(foxIndex + 1, foxIndex + 15).map((entry) => entry.slug)).toEqual([
            ...sony.map((entry) => entry.slug),
            ...andrew.map((entry) => entry.slug),
            "fantastic-four-2005",
            "fantastic-four-rise-of-the-silver-surfer",
            "fantastic-four-2015",
            "blade-1998",
            "blade-ii-2002",
            "blade-trinity-2004",
            "daredevil-2003",
            "elektra-2005",
            "what-if-season-1",
        ]);
        const captainIndex = ordered.findIndex((entry) => entry.slug === "captain-marvel");
        expect(ordered[captainIndex + 1].slug).toBe("iron-man");
        for (const entry of [...sony, ...andrew]) {
            expect(entry.phase).toBeUndefined();
            expect(entry.saga).toBe("Sony Spider-Man Universe");
            expect(entry.description.length).toBeGreaterThan(30);
            expect(entry.genres?.length).toBeGreaterThan(0);
            expect(entry.posterUrl?.startsWith("https://image.tmdb.org/t/p/")).toBe(true);
            expect(entry.rating).toBeGreaterThan(0);
            expect(entry.runtime.length).toBeGreaterThan(0);
            expect(entry.traktUrl).toBe(`https://app.trakt.tv/movies/${entry.slug}`);
            expect(isWatchable(entry)).toBe(true);
        }
    });

    test("places the Venom crossover on either side of No Way Home", () => {
        const relevant = chronology.filter(
            (entry) => entry.universe === "Venom" || entry.slug === "spider-man-no-way-home"
        );
        expect(relevant.map((entry) => entry.slug)).toEqual([
            "venom-2018",
            "venom-let-there-be-carnage",
            "spider-man-no-way-home",
            "venom-the-last-dance",
        ]);
    });

    test("supports universe search and explicit franchise filters", () => {
        const filters = { ...emptyTimelineFilters, query: "Earth-96283" };
        expect(filterTimeline(chronology, filters)).toHaveLength(3);
        expect(filterTimeline(chronology, { ...filters, phases: ["Phase One"] })).toHaveLength(0);
        const sony = { ...emptyTimelineFilters, universes: ["sony-spider-man"] as const };
        const parsed = parseTimelineFilters(
            serializeTimelineFilters({
                ...sony,
                universes: [...sony.universes],
            })
        );
        expect(parsed.universes).toEqual([...sony.universes]);
        expect(filterTimeline(chronology, parsed)).toHaveLength(5);
        expect(
            filterTimeline(chronology, { ...filters, order: "release" }).map(
                (entry) => entry.placement
            )
        ).toEqual(["2002", "2004", "2007"]);
    });

    test("still rejects duplicate ordering and invalid dates", () => {
        expect(
            validateChronology([chronology[0], { ...chronology[0], releaseDate: "invalid" }]).map(
                (issue) => issue.message
            )
        ).toEqual(["Duplicate chronology order 10", "Duplicate slug", "Invalid release date"]);
    });
});

const foxExpected = [
    ["x-men-first-class-2011", "tt1270798"],
    ["x-men-days-of-future-past-2014", "tt1877832"],
    ["x-men-origins-wolverine-2009", "tt0458525"],
    ["x-men-apocalypse-2016", "tt3385516"],
    ["dark-phoenix-2019", "tt6565702"],
    ["x-men-2000", "tt0120903"],
    ["x2-2003", "tt0290334"],
    ["x-men-the-last-stand-2006", "tt0376994"],
    ["the-wolverine-2013", "tt1430132"],
    ["deadpool-2016", "tt1431045"],
    ["deadpool-no-good-deed", "tt6612630"],
    ["deadpool-2-2018", "tt5463162"],
    ["the-new-mutants-2020", "tt4682266"],
    ["logan-2017", "tt3315342"],
] as const;
const originalFoxHistory = new Set([
    "x-men-origins-wolverine-2009",
    "x-men-2000",
    "x2-2003",
    "x-men-the-last-stand-2006",
    "the-wolverine-2013",
]);
const fox = filterTimeline(chronology, {
    ...emptyTimelineFilters,
    query: "Fox X-Men Universe",
});

describe("Fox X-Men chronology", () => {
    test("places the Fox stories after Loki Season 1 for reference context", () => {
        const ordered = filterTimeline(chronology, emptyTimelineFilters);
        const start = ordered.findIndex((entry) => entry.slug === "loki-season-1");
        const sony = chronology.filter(
            (entry) => entry.universe === "Earth-96283" || entry.universe === "Earth-120703"
        );
        const fantasticFour = chronology.filter(
            (entry) => entry.universe === "Earth-121698" || entry.universe === "Earth-15866"
        );
        const blade = chronology.filter((entry) => entry.universe === "Earth-26320");
        const legacyDaredevil = chronology.filter((entry) => entry.universe === "Earth-701306");
        expect(ordered.slice(start, start + 29).map((entry) => entry.slug)).toEqual([
            "loki-season-1",
            ...foxExpected.map(([slug]) => slug),
            ...sony.map((entry) => entry.slug),
            ...fantasticFour.map((entry) => entry.slug),
            ...blade.map((entry) => entry.slug),
            ...legacyDaredevil.map((entry) => entry.slug),
            "what-if-season-1",
        ]);
        const lokiSeasonTwo = ordered.findIndex((entry) => entry.slug === "loki-season-2");
        expect(ordered.at(lokiSeasonTwo + 1)?.slug).toBe("deadpool-and-wolverine");
        expect(fox.at(-1)?.slug).toBe("logan-2017");
    });

    test("uses deterministic identities and confirmed placements", () => {
        expect(fox.map((entry) => [entry.slug, entry.imdbUrl])).toEqual(
            foxExpected.map(([slug, imdb]) => [slug, `https://www.imdb.com/title/${imdb}/`])
        );
        expect(fox.find((entry) => entry.slug === "logan-2017")?.placement).toBe("2029");
    });

    test("keeps complete metadata and separates both histories", () => {
        for (const entry of fox) {
            let universe = originalFoxHistory.has(entry.slug) ? "Earth-41578" : "Earth-10005";
            if (entry.timelineRole === "shared") {
                universe = "Shared Fox history";
            }
            expect(entry.universe).toBe(universe);
            expect(entry.phase).toBeUndefined();
            expect(entry.note).toBeTruthy();
            expect(entry.description.length).toBeGreaterThan(30);
            expect(entry.genres?.length).toBeGreaterThan(0);
            const artworkHost =
                entry.contentType === "short" ? "m.media-amazon.com" : "image.tmdb.org";
            expect(new URL(entry.posterUrl ?? "").hostname).toBe(artworkHost);
            expect(entry.traktUrl.startsWith("https://app.trakt.tv/movies/")).toBe(true);
            expect(entry.rating).toBeGreaterThan(0);
            expect(entry.runtime).toBeTruthy();
            expect(isWatchable(entry)).toBe(true);
        }
    });

    test("supports Fox filters and release order", () => {
        expect(
            filterTimeline(fox, { ...emptyTimelineFilters, phases: ["Phase Five"] })
        ).toHaveLength(0);
        expect(
            filterTimeline(fox, {
                ...emptyTimelineFilters,
                universes: ["fox-x-men"],
            })
        ).toHaveLength(14);
        const releaseOrder = filterTimeline(fox, { ...emptyTimelineFilters, order: "release" });
        expect(releaseOrder.map((entry) => entry.releaseDate)).toEqual(
            [...fox].map((entry) => entry.releaseDate).sort()
        );
    });
});

describe("timeline filters", () => {
    test("finds shared history and the reset through either Earth number", () => {
        for (const query of ["Earth-10005", "Earth-41578"]) {
            const results = filterTimeline(chronology, { ...emptyTimelineFilters, query });
            expect(results.some((entry) => entry.slug === "x-men-first-class-2011")).toBe(true);
            expect(results.some((entry) => entry.slug === "x-men-days-of-future-past-2014")).toBe(
                true
            );
        }
        const chronological = filterTimeline(chronology, {
            ...emptyTimelineFilters,
            universes: ["fox-x-men"],
        });
        expect(chronological.slice(-2).map((entry) => entry.slug)).toEqual([
            "logan-2017",
            "deadpool-and-wolverine",
        ]);
        const release = filterTimeline(chronological, {
            ...emptyTimelineFilters,
            order: "release",
        });
        expect(release.findIndex((entry) => entry.slug === "logan-2017")).toBeLessThan(
            release.findIndex((entry) => entry.slug === "deadpool-and-wolverine")
        );
    });
    test("groups entries into clear universe choices", () => {
        const expectedCounts = {
            blade: 3,
            "fantastic-four": 4,
            "fox-x-men": 15,
            "legacy-daredevil": 2,
            "marvel-zombies": 4,
            mcu: 77,
            multiverse: 13,
            "sony-spider-man": 5,
            unconfirmed: 6,
            venom: 3,
        } as const;
        for (const [universe, count] of Object.entries(expectedCounts)) {
            expect(
                filterTimeline(chronology, {
                    ...emptyTimelineFilters,
                    universes: [universe as (typeof emptyTimelineFilters.universes)[number]],
                })
            ).toHaveLength(count);
        }
        expect(
            filterTimeline(chronology, {
                ...emptyTimelineFilters,
                phases: ["Phase Four"],
                universes: ["mcu"],
            }).every((entry) => entry.phase === "Phase Four" && entry.universe === "Earth-616")
        ).toBe(true);
    });

    test("filters by search, type, and phase", () => {
        const entries = filterTimeline(chronology, {
            order: "chronology",
            phases: ["Phase One"],
            query: "iron",
            types: ["film"],
            universes: ["mcu"],
        });
        expect(entries.map((entry) => entry.slug)).toEqual(["iron-man", "iron-man-2"]);
    });

    test("ignores unknown URL values", () => {
        const filters = parseTimelineFilters(
            new URLSearchParams(
                "types=film,game&phases=Phase%20One,Phase%20Nine&universes=fox-x-men,unknown"
            )
        );
        expect(filters.types).toEqual(["film"]);
        expect(filters.phases).toEqual(["Phase One"]);
        expect(filters.universes).toEqual(["fox-x-men"]);
        expect(filters.order).toBe("chronology");
    });

    test("keeps imprecise announcements at the end of their own release window", () => {
        const dates = ["2028", "2028-10", "2029-01-01", "2028-10-30", "2028-11-02"];
        const entries = dates.map((releaseDate) => ({
            ...chronology[0],
            status: "announced" as const,
            releaseDate,
        }));
        expect(
            filterTimeline(entries, { ...emptyTimelineFilters, order: "release" }).map(
                (entry) => entry.releaseDate
            )
        ).toEqual(["2028-10-30", "2028-10", "2028-11-02", "2028", "2029-01-01"]);
    });

    test("sorts and serializes release order", () => {
        const entries = filterTimeline(chronology, {
            ...emptyTimelineFilters,
            order: "release",
        });
        const releaseDates = entries
            .map((entry) => entry.releaseDate)
            .filter((date) => date.length === 10);

        expect(releaseDates).toEqual([...releaseDates].sort());
        expect(
            serializeTimelineFilters({ ...emptyTimelineFilters, order: "release" }).toString()
        ).toBe("order=release");
        expect(parseTimelineFilters(new URLSearchParams("order=release")).order).toBe("release");
    });
});

describe("watch availability", () => {
    test("only released entries can be marked watched", () => {
        const released = chronology.find((entry) => entry.status === "released");
        const announced = chronology.find((entry) => entry.status === "announced");

        expect(released && isWatchable(released)).toBe(true);
        expect(announced && isWatchable(announced)).toBe(false);
    });
});

describe("timeline node positioning", () => {
    test("is deterministic and finite", () => {
        const first = timelineNodePosition(3, 12);
        expect(timelineNodePosition(3, 12)).toEqual(first);
        expect(Object.values(first).every(Number.isFinite)).toBe(true);
    });

    test("moves forward from left to right", () => {
        const positions = Array.from({ length: 8 }, (_, index) => timelineNodePosition(index, 8));
        expect(
            positions.every((position, index) => {
                const previous = positions[index - 1];
                return index === 0 || (previous !== undefined && position.x > previous.x);
            })
        ).toBe(true);
    });
});

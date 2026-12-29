import { afterEach, expect, mock, test } from "bun:test";
import { fetchSeasonPoster, fetchSeededMovieMetadata } from "./tmdb-metadata";

const originalFetch = globalThis.fetch;
afterEach(() => {
    globalThis.fetch = originalFetch;
});

function mockMovieLookup(imdbId: string, ids = [557], runtime: number | null = 121) {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
        const url = String(input);
        requests.push(url);
        return Promise.resolve(
            Response.json(
                url.includes("/find/")
                    ? { movie_results: ids.map((id) => ({ id })) }
                    : {
                          genres: [{ name: "Action" }],
                          imdb_id: imdbId,
                          overview: "Provider description",
                          poster_path: "/provider-poster.jpg",
                          runtime,
                          vote_average: 7.3,
                      }
            )
        );
    }) as unknown as typeof fetch;
    return requests;
}

test("uses the exact IMDb seed for TMDB lookup and preserves provider fields", async () => {
    const requests = mockMovieLookup("tt0145487");
    const metadata = await fetchSeededMovieMetadata(
        "https://www.imdb.com/title/tt0145487/",
        "test-token"
    );
    expect(requests).toEqual([
        "https://api.themoviedb.org/3/find/tt0145487?external_source=imdb_id",
        "https://api.themoviedb.org/3/movie/557",
    ]);
    expect(metadata).toEqual({
        description: "Provider description",
        genres: ["Action"],
        imdbUrl: "https://www.imdb.com/title/tt0145487/",
        posterUrl: "https://image.tmdb.org/t/p/w780/provider-poster.jpg",
        rating: 7.3,
        runtime: "2h 1m",
    });
});

test("rejects a noncanonical IMDb seed before contacting TMDB", async () => {
    const requests = mockMovieLookup("tt0145487");
    await expect(
        fetchSeededMovieMetadata("https://www.imdb.com/title/tt0145487/reviews", "test-token")
    ).rejects.toThrow("canonical IMDb title URL");
    expect(requests).toEqual([]);
});

test("omits empty hours and minutes from movie runtimes", async () => {
    const url = "https://www.imdb.com/title/tt0145487/";
    mockMovieLookup("tt0145487", [557], 120);
    expect((await fetchSeededMovieMetadata(url, "test-token")).runtime).toBe("2h");
    mockMovieLookup("tt0145487", [557], 45);
    expect((await fetchSeededMovieMetadata(url, "test-token")).runtime).toBe("45m");
});

test("rejects mismatched or ambiguous provider identities instead of searching by title", async () => {
    mockMovieLookup("tt9999999");
    await expect(
        fetchSeededMovieMetadata("https://www.imdb.com/title/tt0145487/", "test-token")
    ).rejects.toThrow("different IMDb identity");
    mockMovieLookup("tt0145487", [557, 558]);
    await expect(
        fetchSeededMovieMetadata("https://www.imdb.com/title/tt0145487/", "test-token")
    ).rejects.toThrow("one unique movie");
});

test("only announced films can omit runtime and withhold pre-release votes", async () => {
    const url = "https://www.imdb.com/title/tt21361444/";
    mockMovieLookup("tt21361444", [1_003_598], 0);
    const metadata = await fetchSeededMovieMetadata(url, "test-token", "announced");
    expect(metadata.runtime).toBe("");
    expect(metadata.rating).toBeUndefined();
    await expect(fetchSeededMovieMetadata(url, "test-token")).rejects.toThrow(
        "incomplete metadata"
    );
});

test("season artwork belongs to the seeded show and requested season", async () => {
    globalThis.fetch = mock(() =>
        Promise.resolve(
            Response.json({
                external_ids: { imdb_id: "tt16026746" },
                seasons: [{ season_number: 2, poster_path: "/second.jpg" }],
            })
        )
    ) as unknown as typeof fetch;
    expect(await fetchSeasonPoster(138_502, "tt16026746", 2, "test-token")).toBe(
        "https://image.tmdb.org/t/p/w780/second.jpg"
    );
    expect(await fetchSeasonPoster(138_502, "tt16026746", 3, "test-token")).toBeUndefined();
    await expect(fetchSeasonPoster(138_502, "tt16027074", 2, "test-token")).rejects.toThrow(
        "different IMDb identity"
    );
});

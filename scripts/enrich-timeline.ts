/// <reference types="bun" />

import { resolve } from "node:path";
import type { ITitle } from "@valhalladev/movier";
import { getTitleDetailsByIMDBId, getTitleDetailsByName } from "@valhalladev/movier";
import { isMetadataCacheRecordStale } from "../app/data/metadata-freshness";
import { log } from "../app/lib/console";
import { fetchSeasonPoster, fetchSeededMovieMetadata } from "./tmdb-metadata";

interface CacheRecord {
    error?: string;
    fetchedAt: string;
    requestedTitle: string;
    source: CachedTitle | null;
    status: "resolved" | "failed";
}

interface CachedTitle {
    description: string;
    genres: string[];
    imdbUrl?: string;
    posterUrl?: string;
    rating?: number;
    runtime: string;
    traktUrl: string;
}

interface TraktSearchResult {
    movie?: {
        ids: { imdb: string; slug?: string; tmdb?: number };
    };
    show?: {
        ids: { imdb: string; slug?: string; tmdb?: number };
    };
}

type MetadataCache = Partial<Record<string, CacheRecord>>;

const cachePath = resolve(import.meta.dir, "../app/data/title-metadata.json");
// biome-ignore lint/correctness/noUndeclaredVariables: This script runs in the Bun runtime.
const refresh = Bun.argv.includes("--refresh");
const delayMs = 750;
const seasonSuffix = /\s+Season\s+\d+$/iu;
const imdbIdPattern = /tt\d+/u;
const traktApiUrl = "https://api.trakt.tv";

const sleep = (milliseconds: number) =>
    new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));

const readCache = async (): Promise<MetadataCache> => {
    // biome-ignore lint/correctness/noUndeclaredVariables: This script runs in the Bun runtime.
    const cacheFile = Bun.file(cachePath);
    return (await cacheFile.exists()) ? ((await cacheFile.json()) as MetadataCache) : {};
};

const writeCache = async (nextCache: MetadataCache) => {
    // biome-ignore lint/correctness/noUndeclaredVariables: This script runs in the Bun runtime.
    await Bun.write(cachePath, `${JSON.stringify(nextCache, null, 2)}\n`);
};

const selectTitleData = (title: ITitle): Omit<CachedTitle, "traktUrl"> => ({
    description: title.plot,
    genres: title.genres.map((genre) =>
        genre === "sciFi" ? "Science Fiction" : genre.charAt(0).toUpperCase() + genre.slice(1)
    ),
    imdbUrl: title.mainSource.sourceUrl,
    posterUrl: title.posterImage.url,
    rating: title.mainRate.rate,
    runtime: title.runtime.title,
});

const requestTrakt = async (path: string, imdbId: string): Promise<unknown> => {
    const response = await fetch(`${traktApiUrl}/${path}`, {
        headers: {
            "Content-Type": "application/json",
            "trakt-api-key": traktClientId,
            "trakt-api-version": "2",
        },
    });
    if (!response.ok) {
        throw new Error(`Trakt lookup failed for ${imdbId} with status ${response.status}`);
    }
    return response.json();
};

const lookupTrakt = async (imdbUrl: string, type: "movie" | "show", season: number | undefined) => {
    const imdbId = imdbUrl.match(imdbIdPattern)?.[0];
    if (!imdbId) {
        throw new Error(`Cannot look up Trakt URL without a valid IMDb URL: ${imdbUrl}`);
    }

    const results = (await requestTrakt(`search/imdb/${imdbId}`, imdbId)) as TraktSearchResult[];
    // Some IMDb IDs (including Daredevil) appear as both a movie and a show.
    const matches = results.filter((item) => item[type]?.ids.imdb === imdbId);
    const ids = matches[0]?.[type]?.ids;
    if (matches.length !== 1 || !ids?.slug) {
        throw new Error(`Trakt did not return a unique matching ${type} for ${imdbId}`);
    }

    const url = `https://app.trakt.tv/${type === "movie" ? "movies" : "shows"}/${ids.slug}`;
    if (!season) {
        return { traktUrl: url };
    }
    const seasons = (await requestTrakt(`shows/${ids.slug}/seasons`, imdbId)) as {
        number: number;
    }[];
    const posterUrl = ids.tmdb
        ? await fetchSeasonPoster(ids.tmdb, imdbId, season, token)
        : undefined;
    // Announced seasons may not yet have a listing or artwork.
    return {
        ...(posterUrl ? { posterUrl } : {}),
        traktUrl: seasons.some((item) => item.number === season) ? `${url}/seasons/${season}` : url,
    };
};

const lookupTitle = async (
    title: string,
    releaseDate: string,
    imdbUrl?: string
): Promise<ITitle> => {
    const imdbId = imdbUrl?.match(imdbIdPattern)?.[0];
    if (imdbId) {
        // Existing IMDb IDs are curated identifiers and avoid ambiguous title matches.
        const resolved = await getTitleDetailsByIMDBId(imdbId, {
            tmdbReadAccessToken: token,
        });
        if (resolved.mainSource.sourceId !== imdbId) {
            throw new Error(`Movier returned a different IMDb identity for ${imdbId}`);
        }
        return resolved;
    }

    const baseTitle = title.replace(seasonSuffix, "");
    const queries = [...new Set([title, baseTitle])];
    let lastError: unknown;

    for (const query of queries) {
        try {
            // Sequential retries keep the fallback lookup from spamming the API.
            // biome-ignore lint/performance/noAwaitInLoops: Requests must remain sequential and rate-limited.
            return await getTitleDetailsByName(`${query} ${releaseDate.slice(0, 4)}`, {
                tmdbReadAccessToken: token,
            });
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError instanceof Error ? lastError : new Error(`No result found for ${title}`);
};

const requireEnvironmentVariable = (name: "TMDB_READ_ACCESS_TOKEN" | "TRAKT_CLIENT_ID") => {
    const value = process.env[name]?.trim();
    if (!value) {
        log.error(`${name} is required. Add it to .env before running the enrichment script.`);
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

const token = requireEnvironmentVariable("TMDB_READ_ACCESS_TOKEN");
const traktClientId = requireEnvironmentVariable("TRAKT_CLIENT_ID");

// The cache may be incomplete after an interrupted enrichment run, so load the curated
// entries without constructing the application-facing chronology first.
process.env.TIMELINE_ALLOW_INCOMPLETE_METADATA = "1";
const { curatedChronology } = await import("../app/data/chronology");
delete process.env.TIMELINE_ALLOW_INCOMPLETE_METADATA;

const cache = await readCache();
let resolved = 0;
let skipped = 0;
let failed = 0;

for (const entry of curatedChronology) {
    const cachedEntry = cache[entry.slug];
    if (
        !(
            refresh ||
            isMetadataCacheRecordStale(cachedEntry) ||
            (entry.status === "released" &&
                entry.season &&
                !cachedEntry?.source?.traktUrl.endsWith(`/seasons/${entry.season}`))
        )
    ) {
        skipped += 1;
        log.info(`Skipping ${entry.title}, cached metadata is current.`);
        continue;
    }

    if (!refresh && cachedEntry) {
        log.info(`Refreshing ${entry.title}, cached metadata is stale or unresolved.`);
    }

    try {
        // Each item is written immediately and delayed to keep the enrichment run API-friendly.
        const metadata =
            entry.contentType === "film" && entry.imdbUrl
                ? // biome-ignore lint/performance/noAwaitInLoops: Provider lookups are sequential and rate-limited.
                  await fetchSeededMovieMetadata(entry.imdbUrl, token, entry.status)
                : selectTitleData(await lookupTitle(entry.title, entry.releaseDate, entry.imdbUrl));
        const { season } = entry;
        // A verified show link can bridge a provider that still uses a retired IMDb ID.
        const links = entry.traktUrl
            ? { traktUrl: entry.traktUrl }
            : // biome-ignore lint/performance/noAwaitInLoops: Trakt lookups share the sequential rate limit.
              await lookupTrakt(
                  metadata.imdbUrl ?? "",
                  entry.contentType === "series" || season ? "show" : "movie",
                  season
              );

        cache[entry.slug] = {
            fetchedAt: new Date().toISOString(),
            requestedTitle: entry.title,
            source: {
                ...metadata,
                ...links,
                // Show-wide ratings and runtimes do not describe an unaired season.
                ...(entry.status === "announced" && entry.contentType !== "film"
                    ? { rating: undefined, runtime: "" }
                    : {}),
            },
            status: "resolved",
        };
        resolved += 1;
        log.ok(`Resolved ${entry.title}`);
    } catch (error) {
        // Keep the last known-good record if a provider is temporarily unavailable.
        if (!cachedEntry?.source) {
            cache[entry.slug] = {
                error: error instanceof Error ? error.message : String(error),
                fetchedAt: new Date().toISOString(),
                requestedTitle: entry.title,
                source: null,
                status: "failed",
            };
        }
        failed += 1;
        log.warn(`Failed to resolve ${entry.title}`, error);
    }

    await writeCache(cache);
    await sleep(delayMs);
}

log.info(`Finished. Resolved: ${resolved}, skipped: ${skipped}, failed: ${failed}.`);
log.info(`Cached metadata: ${cachePath}`);

// Format only the generated cache; enrichment must not rewrite application source files.
// biome-ignore lint/correctness/noUndeclaredVariables: This script runs in the Bun runtime.
const formatProcess = Bun.spawn(["bun", "x", "biome", "format", "--write", cachePath], {
    stderr: "inherit",
    stdout: "inherit",
});
if ((await formatProcess.exited) !== 0) {
    process.exit(1);
}
log.info("Checking enriched data with the project lint command.");
// biome-ignore lint/correctness/noUndeclaredVariables: This script runs in the Bun runtime.
const lintProcess = Bun.spawn(["bun", "run", "lint"], {
    stderr: "inherit",
    stdin: "inherit",
    stdout: "inherit",
});
const lintExitCode = await lintProcess.exited;
if (lintExitCode !== 0) {
    process.exit(lintExitCode);
}

if (failed > 0) {
    process.exit(1);
}

import type { ContentStatus } from "../app/data/types";

interface TmdbMovie {
    genres: { name: string }[];
    imdb_id: string;
    overview: string;
    poster_path: string | null;
    runtime: number | null;
    vote_average: number;
}

const imdbIdPattern = /tt\d+/u;
const canonicalImdbUrl = /^https:\/\/www\.imdb\.com\/title\/tt\d+\/$/u;

async function request(path: string, token: string, imdbId: string): Promise<unknown> {
    const response = await fetch(`https://api.themoviedb.org/3/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        throw new Error(`TMDB lookup failed for ${imdbId} with status ${response.status}`);
    }
    return response.json();
}

/** Only use season art when TMDB confirms the show identity supplied by Trakt. */
export async function fetchSeasonPoster(
    tmdbId: number,
    imdbId: string,
    season: number,
    token: string
) {
    const show = (await request(`tv/${tmdbId}?append_to_response=external_ids`, token, imdbId)) as {
        external_ids: { imdb_id: string };
        seasons: { poster_path: string | null; season_number: number }[];
    };
    if (show.external_ids.imdb_id !== imdbId) {
        throw new Error(`TMDB returned a different IMDb identity for ${imdbId}`);
    }
    const path = show.seasons.find((item) => item.season_number === season)?.poster_path;
    return path ? `https://image.tmdb.org/t/p/w780${path}` : undefined;
}

/** Resolve films only by their curated IMDb identity, never by a title search. */
async function fetchSeededMovie(imdbUrl: string, token: string): Promise<TmdbMovie> {
    const imdbId = imdbUrl.match(imdbIdPattern)?.[0];
    if (!(imdbId && canonicalImdbUrl.test(imdbUrl))) {
        throw new Error("Seeded movies require a canonical IMDb title URL");
    }
    const results = (await request(`find/${imdbId}?external_source=imdb_id`, token, imdbId)) as {
        movie_results: { id: number }[];
    };
    if (results.movie_results.length !== 1) {
        throw new Error(`TMDB did not return one unique movie for ${imdbId}`);
    }
    const movie = (await request(
        `movie/${results.movie_results[0].id}`,
        token,
        imdbId
    )) as TmdbMovie;
    if (movie.imdb_id !== imdbId) {
        throw new Error(`TMDB returned a different IMDb identity for ${imdbId}`);
    }
    return movie;
}

function formatRuntime(runtime: number): string {
    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;
    return [hours ? `${hours}h` : "", minutes ? `${minutes}m` : ""].filter(Boolean).join(" ");
}

export async function fetchSeededMovieMetadata(
    imdbUrl: string,
    token: string,
    status: ContentStatus = "released"
) {
    const movie = await fetchSeededMovie(imdbUrl, token);
    const runtime = movie.runtime ?? 0;
    if (
        !(movie.overview && movie.poster_path && movie.genres.length) ||
        (status === "released" && runtime <= 0)
    ) {
        throw new Error(`TMDB returned incomplete metadata for ${movie.imdb_id}`);
    }
    return {
        description: movie.overview,
        genres: movie.genres.map((genre) => genre.name),
        imdbUrl,
        posterUrl: `https://image.tmdb.org/t/p/w780${movie.poster_path}`,
        rating: status === "released" ? movie.vote_average : undefined,
        runtime: formatRuntime(runtime),
    };
}

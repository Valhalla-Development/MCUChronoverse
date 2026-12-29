import type { ContentType, McuPhase, TimelineEntry } from "../data/types";
import { contentTypes, phases } from "../data/types";

export const timelineOrders = ["chronology", "release"] as const;

export type TimelineOrder = (typeof timelineOrders)[number];

export const phaseFilters = phases;
export type TimelinePhaseFilter = McuPhase;

export const universeFilters = [
    { label: "MCU", value: "mcu" },
    { label: "Sony Spider-Man", value: "sony-spider-man" },
    { label: "Venom", value: "venom" },
    { label: "Fox X-Men", value: "fox-x-men" },
    { label: "Blade", value: "blade" },
    { label: "Legacy Daredevil", value: "legacy-daredevil" },
    { label: "TVA & Multiverse", value: "multiverse" },
    { label: "Marvel Zombies", value: "marvel-zombies" },
    { label: "Fantastic Four", value: "fantastic-four" },
    { label: "Unconfirmed", value: "unconfirmed" },
] as const;
export type TimelineUniverseFilter = (typeof universeFilters)[number]["value"];
const universeFilterValues = universeFilters.map((filter) => filter.value);

export interface TimelineFilters {
    order: TimelineOrder;
    phases: TimelinePhaseFilter[];
    query: string;
    types: ContentType[];
    universes: TimelineUniverseFilter[];
}

export const emptyTimelineFilters: TimelineFilters = {
    order: "chronology",
    phases: [],
    query: "",
    types: [],
    universes: [],
};

export function isWatchable(entry: TimelineEntry) {
    return entry.status === "released";
}

interface SearchParamsReader {
    get: (name: string) => string | null;
}

function parseList<T extends string>(value: string | null, allowed: readonly T[]): T[] {
    if (!value) {
        return [];
    }
    const allowedSet = new Set<string>(allowed);
    return value.split(",").filter((item): item is T => allowedSet.has(item));
}

export function parseTimelineFilters(params: SearchParamsReader): TimelineFilters {
    const order = params.get("order");
    return {
        order: order === "release" ? order : "chronology",
        phases: parseList(params.get("phases"), phaseFilters),
        query: params.get("q")?.trim() ?? "",
        types: parseList(params.get("types"), contentTypes),
        universes: parseList(params.get("universes"), universeFilterValues),
    };
}

export function serializeTimelineFilters(filters: TimelineFilters): URLSearchParams {
    const params = new URLSearchParams();
    if (filters.order !== "chronology") {
        params.set("order", filters.order);
    }
    if (filters.query.trim()) {
        params.set("q", filters.query.trim());
    }
    if (filters.types.length > 0) {
        params.set("types", filters.types.join(","));
    }
    if (filters.phases.length > 0) {
        params.set("phases", filters.phases.join(","));
    }
    if (filters.universes.length > 0) {
        params.set("universes", filters.universes.join(","));
    }
    return params;
}

export function filterTimeline(
    entries: readonly TimelineEntry[],
    filters: TimelineFilters
): TimelineEntry[] {
    const query = filters.query.trim().toLocaleLowerCase("en-GB");
    return entries
        .filter((entry) => entryMatchesFilters(entry, filters, query))
        .sort((left, right) => compareTimelineEntries(left, right, filters.order));
}

function entryMatchesQuery(entry: TimelineEntry, query: string): boolean {
    if (query.length === 0) {
        return true;
    }
    const searchableValues = [entry.title, entry.description, entry.universe, entry.saga];
    return (
        searchableValues.some((value) => value.toLocaleLowerCase("en-GB").includes(query)) ||
        Boolean(
            entry.relatedUniverses?.some((universe) =>
                universe.toLocaleLowerCase("en-GB").includes(query)
            )
        )
    );
}

function entryMatchesFilters(
    entry: TimelineEntry,
    filters: TimelineFilters,
    query: string
): boolean {
    const matchesType = filters.types.length === 0 || filters.types.includes(entry.contentType);
    const matchesPhase =
        filters.phases.length === 0 ||
        (entry.phase !== undefined && filters.phases.includes(entry.phase));
    const matchesUniverse =
        filters.universes.length === 0 || filters.universes.includes(universeFilterForEntry(entry));
    return entryMatchesQuery(entry, query) && matchesType && matchesPhase && matchesUniverse;
}

function compareTimelineEntries(
    left: TimelineEntry,
    right: TimelineEntry,
    order: TimelineOrder
): number {
    if (order === "release") {
        return (
            // Show dates with unknown days or months last within their announced window.
            left.releaseDate.padEnd(10, "9").localeCompare(right.releaseDate.padEnd(10, "9")) ||
            left.chronologyOrder - right.chronologyOrder
        );
    }
    return left.chronologyOrder - right.chronologyOrder;
}

export function universeFilterForEntry(entry: TimelineEntry): TimelineUniverseFilter {
    if (entry.universe === "Earth-616") {
        return "mcu";
    }
    if (["Earth-96283", "Earth-120703"].includes(entry.universe)) {
        return "sony-spider-man";
    }
    if (["Earth-10005", "Earth-41578", "Shared Fox history"].includes(entry.universe)) {
        return "fox-x-men";
    }
    if (entry.universe === "Venom") {
        return "venom";
    }
    if (entry.universe === "Earth-89521") {
        return "marvel-zombies";
    }
    if (["Earth-121698", "Earth-15866", "Earth-828"].includes(entry.universe)) {
        return "fantastic-four";
    }
    if (entry.universe === "Earth-26320") {
        return "blade";
    }
    if (entry.universe === "Earth-701306") {
        return "legacy-daredevil";
    }
    if (entry.universe === "TBD") {
        return "unconfirmed";
    }
    return "multiverse";
}

export interface TimelineNodePosition {
    x: number;
    y: number;
    z: number;
}

export function timelineNodePosition(index: number, count: number): TimelineNodePosition {
    const safeCount = Math.max(count, 1);
    const centre = (safeCount - 1) / 2;
    const offset = index - centre;
    return {
        x: offset * 2.2,
        y: Math.sin(index * 0.73) * 0.16 + Math.sin(index * 0.19) * 0.09,
        z: Math.cos(index * 0.47) * 0.13 + Math.sin(index * 0.16) * 0.07,
    };
}

import {
  xtreamCatalogLoad,
  xtreamCatalogSearch,
} from "../../modules/tv-player/src/index";
import { ARABIC_PATTERN, isArabicLabel } from "@/lib/content-filter";
import {
  fullCatalogUrl,
  hitToMovie,
  hitToSeries,
  Movie,
  SeriesItem,
  VodClient,
} from "@/lib/xtream-vod";

const SEARCH_LIMIT = 300;

// One in-flight load per catalogue, shared by every search while it runs.
const loads = new Map<string, Promise<void>>();

function ensureLoaded(url: string, kind: "movie" | "series"): Promise<void> {
  let p = loads.get(url);
  if (!p) {
    p = xtreamCatalogLoad(url, kind).then((r) => {
      if (!r.success) throw new Error(r.error || "Could not load catalogue");
    });
    loads.set(url, p);
    p.catch(() => loads.delete(url));
  }
  return p;
}

async function search(
  vod: VodClient,
  kind: "movie" | "series",
  query: string,
  hideArabic: boolean,
) {
  const url = fullCatalogUrl(vod.account, kind);
  await ensureLoaded(url, kind);
  let excluded: string[] = [];
  if (hideArabic) {
    const cats =
      kind === "movie"
        ? await vod.movieCategories()
        : await vod.seriesCategories();
    excluded = cats.filter((c) => isArabicLabel(c.name)).map((c) => c.id);
  }
  return xtreamCatalogSearch(
    url,
    query,
    SEARCH_LIMIT,
    excluded,
    hideArabic ? ARABIC_PATTERN : "",
  );
}

/** Searches every movie on the account (first call downloads the index). */
export async function searchAllMovies(
  vod: VodClient,
  query: string,
  hideArabic: boolean,
): Promise<Movie[]> {
  return (await search(vod, "movie", query, hideArabic)).map(hitToMovie);
}

/** Searches every series on the account (first call downloads the index). */
export async function searchAllSeries(
  vod: VodClient,
  query: string,
  hideArabic: boolean,
): Promise<SeriesItem[]> {
  return (await search(vod, "series", query, hideArabic)).map(hitToSeries);
}

export { SEARCH_LIMIT };

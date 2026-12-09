import { filterPlaylist, isArabicLabel } from "../content-filter";

describe("filterPlaylist", () => {
  const ch = (id: string, name: string, group: string) => ({
    id,
    name,
    group,
    url: `http://x/${id}`,
  });
  const playlist = {
    id: "p",
    name: "P",
    lastUpdated: 0,
    categories: ["UK | News", "AR | MBC", "Mixed"],
    channels: [
      ch("1", "BBC One", "UK | News"),
      ch("2", "MBC 1", "AR | MBC"),
      ch("3", "AR: Al Jazeera", "Mixed"),
      ch("4", "قناة", "Mixed"),
    ],
  };

  it("drops matching channels and categories, and emptied categories", () => {
    const out = filterPlaylist(playlist, isArabicLabel);
    expect(out.channels.map((c) => c.id)).toEqual(["1"]);
    expect(out.categories).toEqual(["UK | News"]);
    expect(playlist.channels).toHaveLength(4); // input untouched
  });
});

describe("isArabicLabel", () => {
  it.each([
    "مسلسلات عربية فائقة الوضوح",
    "4K-AR - حبتين",
    "4K-AR-DO - Show - S01E01",
    "AR | MBC",
    "AR: Al Jazeera",
    "ARAB MOVIES",
    "Arabic Series",
    "VOD ARABIC",
    "ﷲ", // Arabic presentation form
  ])("matches %s", (text) => {
    expect(isArabicLabel(text)).toBe(true);
  });

  it.each([
    "NL - BIOSCOOP",
    "STAR WARS",
    "UK | BBC One",
    "4K| RELAX",
    "Arena Sport",
    "Paramount",
    "Art Attack",
    "ar", // lower-case token is not a tag
    "",
  ])("does not match %s", (text) => {
    expect(isArabicLabel(text)).toBe(false);
  });

  it("handles missing values", () => {
    expect(isArabicLabel(undefined)).toBe(false);
    expect(isArabicLabel(null)).toBe(false);
  });
});

describe("filterPlaylist with M3U VOD", () => {
  const { filterPlaylist, isArabicLabel } = require("../content-filter");
  it("drops hidden movies and episodes, and vod when nothing is left", () => {
    const base = { id: "p", name: "P", channels: [], categories: [], lastUpdated: 0 };
    const kept = filterPlaylist(
      { ...base, vod: { movies: [{ name: "Heat", url: "u1", group: "EN" }, { name: "Film", url: "u2", group: "AR | Films" }], episodes: [] } },
      isArabicLabel,
    );
    expect(kept.vod.movies.map((m: any) => m.name)).toEqual(["Heat"]);
    const gone = filterPlaylist(
      { ...base, vod: { movies: [{ name: "X", url: "u", group: "AR Movies" }], episodes: [] } },
      isArabicLabel,
    );
    expect(gone.vod).toBeUndefined();
  });
});

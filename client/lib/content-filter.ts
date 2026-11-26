/**
 * "Hide Arabic content" filter.
 *
 * Matches titles or categories that contain Arabic script, or that are
 * tagged Arabic the way IPTV providers do: an upper-case `AR`/`ARAB` token
 * ("AR | MBC", "4K-AR - …") or the word "Arabic" in any case.
 *
 * The pattern is written to work in both JavaScript and Java regex, because
 * it is also passed to the native movie/series search.
 */
import type { Playlist } from "@/types/playlist";

export const ARABIC_PATTERN = String.raw`[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]|(?:^|[^A-Za-z])(?:AR|ARAB)(?:[^A-Za-z]|$)|[Aa][Rr][Aa][Bb][Ii][Cc]`;

const ARABIC_REGEX = new RegExp(ARABIC_PATTERN);

export function isArabicLabel(text: string | undefined | null): boolean {
  return !!text && ARABIC_REGEX.test(text);
}

/**
 * Returns a copy of the playlist without channels whose name or category
 * matches, and without categories that end up empty or match themselves.
 */
export function filterPlaylist(
  playlist: Playlist,
  hide: (text: string) => boolean,
): Playlist {
  const hiddenGroups = new Set(playlist.categories.filter(hide));
  const channels = playlist.channels.filter(
    (ch) => !hiddenGroups.has(ch.group) && !hide(ch.group) && !hide(ch.name),
  );
  const used = new Set(channels.map((ch) => ch.group));
  return {
    ...playlist,
    channels,
    categories: playlist.categories.filter(
      (c) => !hiddenGroups.has(c) && used.has(c),
    ),
  };
}

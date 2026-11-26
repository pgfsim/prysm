import { useMemo } from "react";

import { usePlaylist } from "@/context/PlaylistContext";
import { fetchText } from "@/lib/m3u-parser";
import { parseXtreamGetUrl } from "@/lib/xtream";
import { createVodClient, VodClient } from "@/lib/xtream-vod";

// One client (and cache) per account for the whole app session, so moving
// between tabs never repeats a request.
const clients = new Map<string, VodClient>();

/** The movies/series client for the active playlist, or null if it is not Xtream. */
export function useXtreamVod(): VodClient | null {
  const { playlist } = usePlaylist();
  const url = playlist?.url;
  return useMemo(() => {
    const account = url ? parseXtreamGetUrl(url) : null;
    if (!account) return null;
    const key = `${account.base}|${account.username}|${account.password}`;
    let client = clients.get(key);
    if (!client) {
      client = createVodClient(account, fetchText);
      clients.set(key, client);
    }
    return client;
  }, [url]);
}

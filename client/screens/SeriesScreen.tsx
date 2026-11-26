import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { VodBrowser } from "@/components/VodBrowser";
import { useXtreamVod } from "@/hooks/useXtreamVod";
import { SeriesItem } from "@/lib/xtream-vod";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { usePlaylist } from "@/context/PlaylistContext";
import { isArabicLabel } from "@/lib/content-filter";
import { searchAllSeries } from "@/lib/xtream-search";

type SeriesPoster = SeriesItem & { image?: string };

export default function SeriesScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const vod = useXtreamVod();
  const { settings } = usePlaylist();
  const hideArabic = settings.hideArabic;

  const loadCategories = useCallback(() => vod!.seriesCategories(), [vod]);
  const loadItems = useCallback(
    async (categoryId: string): Promise<SeriesPoster[]> =>
      (await vod!.series(categoryId)).map((s) => ({ ...s, image: s.cover })),
    [vod],
  );
  const searchAll = useCallback(
    async (q: string): Promise<SeriesPoster[]> =>
      (await searchAllSeries(vod!, q, hideArabic)).map((s) => ({
        ...s,
        image: s.cover,
      })),
    [vod, hideArabic],
  );
  const onSelect = useCallback(
    (s: SeriesPoster) =>
      navigation.navigate("SeriesDetail", {
        seriesId: s.id,
        name: s.name,
        cover: s.cover,
        plot: s.plot,
      }),
    [navigation],
  );

  if (!vod) return null;
  return (
    <VodBrowser<SeriesPoster>
      title="Series"
      icon="albums"
      memoryKey="series"
      noun="series"
      loadCategories={loadCategories}
      loadItems={loadItems}
      onSelect={onSelect}
      searchAll={searchAll}
      hide={hideArabic ? isArabicLabel : undefined}
    />
  );
}

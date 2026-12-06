// priority: -10
// C37: Gemäßigte Biome aus sereneseasons:tropical_biomes nehmen, damit sie vier Jahreszeiten haben.
// Quellen der Einträge: Society tropical_biomes.json (minecraft:*) und C9 terralithWorldgenTags.js
// (terralith:*, generiert). priority -10: läuft nach beiden e.add. Auswertung: docs/biome-seasons.md.
// Serene Seasons 9.1.0.2 senkt die Temperatur nur bei Basis-T <= 0,8 (Winter -0,8): Ozeane und
// warm_river (0,5) frieren im Winter zu, Strand/hot_shrubland/orchid_swamp (0,8) bekommen Schnee;
// savanna_plateau, brushland, shrubland (>= 1,0) behalten ihre Temperatur.
ServerEvents.tags("worldgen/biome", (e) => {
  const seasonal = [
    "minecraft:lukewarm_ocean",
    "minecraft:deep_lukewarm_ocean",
    "minecraft:ocean",
    "minecraft:deep_ocean",
    "minecraft:beach",
    "minecraft:savanna_plateau",
    "terralith:hot_shrubland",
    "terralith:brushland",
    "terralith:shrubland",
    "terralith:warm_river",
    "terralith:orchid_swamp",
  ];
  seasonal.forEach((id) => e.remove("sereneseasons:tropical_biomes", id));
  console.info("[WKM] wkmSeasonBiomes.js: " + seasonal.length + " Biome aus sereneseasons:tropical_biomes entfernt");
});

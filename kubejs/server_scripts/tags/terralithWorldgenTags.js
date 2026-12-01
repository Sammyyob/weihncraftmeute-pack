// priority: 0
// Generiert von scripts/terralith_tags.py aus Terralith 2.5.4 – nicht von Hand ändern.
// Ergänzt Pack-relevante Biom-Tags um Terralith-Biome (Entscheidung C9, docs/modpack.md).
console.info("[weihnkraftmeute] terralithWorldgenTags.js loaded");

ServerEvents.tags("worldgen/biome", (e) => {
  // heiße Terralith-Biome (forge:is_hot/overworld): 36
  e.add("sereneseasons:tropical_biomes", [
    "terralith:amethyst_canyon",
    "terralith:amethyst_rainforest",
    "terralith:ancient_sands",
    "terralith:arid_highlands",
    "terralith:ashen_savanna",
    "terralith:basalt_cliffs",
    "terralith:brushland",
    "terralith:bryce_canyon",
    "terralith:cave/desert_caves",
    "terralith:cave/frostfire_caves",
    "terralith:cave/mantle_caves",
    "terralith:cave/thermal_caves",
    "terralith:cave/underground_jungle",
    "terralith:desert_canyon",
    "terralith:desert_oasis",
    "terralith:desert_spires",
    "terralith:fractured_savanna",
    "terralith:granite_cliffs",
    "terralith:hot_shrubland",
    "terralith:jungle_mountains",
    "terralith:lush_desert",
    "terralith:orchid_swamp",
    "terralith:painted_mountains",
    "terralith:red_oasis",
    "terralith:rocky_jungle",
    "terralith:sandstone_valley",
    "terralith:savanna_badlands",
    "terralith:savanna_slopes",
    "terralith:shrubland",
    "terralith:skylands_summer",
    "terralith:tropical_jungle",
    "terralith:volcanic_crater",
    "terralith:volcanic_peaks",
    "terralith:warm_river",
    "terralith:warped_mesa",
    "terralith:white_mesa",
  ]);
  // c:taiga ohne minecraft:is_taiga: 10
  e.add("minecraft:is_taiga", [
    "terralith:alpine_highlands",
    "terralith:bryce_canyon",
    "terralith:cloud_forest",
    "terralith:scarlet_mountains",
    "terralith:siberian_grove",
    "terralith:siberian_taiga",
    "terralith:skylands_winter",
    "terralith:snowy_maple_forest",
    "terralith:valley_clearing",
    "terralith:wintry_lowlands",
  ]);
  // c:beach ohne minecraft:is_beach: 1
  e.add("minecraft:is_beach", [
    "terralith:frozen_cliffs",
  ]);
  // c:climate_cold ohne forge:is_cold/overworld: 2
  e.add("forge:is_cold/overworld", [
    "terralith:shield_clearing",
    "terralith:valley_clearing",
  ]);
  // c:jungle ohne minecraft:is_jungle: 2
  e.add("minecraft:is_jungle", [
    "terralith:cave/underground_jungle",
    "terralith:skylands_summer",
  ]);
  // vulkanisch/geothermal (feste Liste): 4
  e.add("sereneseasons:infertile_biomes", [
    "terralith:basalt_cliffs",
    "terralith:volcanic_crater",
    "terralith:volcanic_peaks",
    "terralith:yellowstone",
  ]);
});

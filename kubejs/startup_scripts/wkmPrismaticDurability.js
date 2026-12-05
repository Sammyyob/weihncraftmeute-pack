// priority: -10
// C36: Prismatic-Waffen mindestens so haltbar wie ihr Ausgangsstück.
// Der Schmiedetisch übernimmt den Abnutzungswert (Damage) des Ausgangsstücks absolut. Society gibt dem
// Galaxy Sword (Tier prismatic, 1000 × 3) weniger Haltbarkeit als dem Netherite-Schwert (2031 × 3), aus dem
// es geschmiedet wird; ein abgenutztes Netherite-Schwert ergab so ein Galaxy Sword, das beim ersten Schlag
// zerbrach (KaiserTotu, 2026-12-05). Läuft nach Society's modifyItems.js (Faktor 3), daher priority -10.
ItemEvents.modification((e) => {
  const raise = [
    ["society:galaxy_sword", "minecraft:netherite_sword"],
    ["society:meowmageddon", "minecraft:netherite_sword"],
    ["society:dragontooth_axe", "minecraft:diamond_axe"],
  ];
  raise.forEach((r) => {
    const min = Item.of(r[1]).getMaxDamage();
    e.modify(r[0], (item) => {
      const before = item.maxDamage;
      if (before < min) item.maxDamage = min;
      console.info("[WKM] wkmPrismaticDurability.js: " + r[0] + " " + before + " -> " + item.maxDamage + " (Ausgangsstück " + r[1] + " " + min + ")");
    });
  });
});

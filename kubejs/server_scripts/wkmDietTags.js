// Generiert von scripts/diet_analysis.py (C30). Nicht von Hand ändern.
// Entfernt Gerichte aus origins:meat, die Mod-Datapacks als Fleisch führen, die Regel aber nicht erfüllen
// (Datapack-Tags mit replace:false können nichts entfernen). Vegetarier bleiben über wkm:contains_meat gesperrt.
ServerEvents.tags("item", (event) => {
  const ids = [
    "minecraft:rabbit_stew"
  ];
  ids.forEach((id) => event.remove("origins:meat", id));
  console.info("[WKM] wkmDietTags.js: " + ids.length + " Einträge aus origins:meat entfernt");
});

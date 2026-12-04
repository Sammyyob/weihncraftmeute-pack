// C31: Feldfrucht-Tags direkt füllen.
// Der Basis-Pack verweist forge:<x>, forge:crops/<x> und forge:{grain,vegetables,fruits}/<x>
// ringförmig aufeinander (z. B. forge:onion -> #forge:crops/onion -> #forge:onion). Der Tag-Loader
// (DependencySorter) verwirft die Kante, die den Ring schließt; der optionale Verweis fällt dann
// still weg. Welcher Tag leer bleibt, hängt von der Ladereihenfolge ab (2026-12-04 u. a.
// forge:crops/onion leer, 46 Mod-Rezepte ohne Zwiebel). Direkte Einträge sind reihenfolgeunabhängig.
ServerEvents.tags("item", (event) => {
  const families = [
    ["onion", "vegetables", ["farm_and_charm:onion"]],
    ["lettuce", "vegetables", ["farm_and_charm:lettuce"]],
    ["garlic", "vegetables", ["veggiesdelight:garlic", "veggiesdelight:garlic_clove"]],
    ["tomato", "vegetables", ["farmersdelight:tomato"]],
    ["cabbage", "vegetables", ["farmersdelight:cabbage", "farmersdelight:cabbage_leaf", "farm_and_charm:lettuce"]],
    ["cucumber", "vegetables", ["vintagedelight:cucumber"]],
    ["eggplant", "vegetables", ["society:eggplant"]],
    ["barley", "grain", ["farm_and_charm:barley"]],
    ["corn", "grain", ["farm_and_charm:corn"]],
    ["oat", "grain", ["farm_and_charm:oat"]],
    ["rice", "grain", ["farmersdelight:rice"]],
    ["wheat", "grain", ["minecraft:wheat"]],
    ["strawberries", "fruits", ["farm_and_charm:strawberry"]],
    ["blueberries", "fruits", ["society:blueberry"]],
  ];
  let n = 0;
  families.forEach((f) => {
    ["forge:" + f[0], "forge:crops/" + f[0], "forge:" + f[1] + "/" + f[0]].forEach((tag) => {
      f[2].forEach((id) => {
        event.add(tag, id);
        n++;
      });
    });
  });
  console.info("[WKM] wkmCropTags.js: " + families.length + " Feldfrüchte, " + n + " Tag-Einträge gesetzt");
});

// C33/C34: Gleiten von Fae und Pixie nach dem Override von fae/wings und pixie/wings absichern.
// Beim ersten Laden nach dem Umbenennen der Teil-Power (wings -> wkm_wings) stand die neue Teil-Power
// bei bestehenden Spielern nur in den Quellen, ohne aktive Instanz (2026-12-04: `power grant` meldete
// "already had", `power has` schlug fehl, Gleiten ging nicht). Revoke + Grant stellt sie her.
// C38: dieselbe Absicherung für die neue Oger-Power ogre/wkm_belly (bestehende Oger bekommen sie beim Login).
// C39: ebenso für die neue Cleric-Power wkm_arcane_insight (Merkmal: longer_potions, nur beim Cleric).
// `power has` liefert die Anzahl der Treffer (0/1) als Befehlsergebnis.
// Einträge: [Merkmal der Origin, zu prüfende Power, neu zu vergebende Power, Quelle]
PlayerEvents.loggedIn((event) => {
  const server = event.server;
  const name = event.player.username;
  const checks = [
    ["medievalorigins:fae/wings", "medievalorigins:fae/wings_wkm_wings", "medievalorigins:fae/wings_wkm_wings", "medievalorigins:fae"],
    ["medievalorigins:pixie/wings", "medievalorigins:pixie/wings_wkm_wings", "medievalorigins:pixie/wings_wkm_wings", "medievalorigins:pixie"],
    ["medievalorigins:ogre/gargantuan", "medievalorigins:ogre/wkm_belly_toggle", "medievalorigins:ogre/wkm_belly", "medievalorigins:ogre"],
    ["origins-classes:longer_potions", "origins-classes:wkm_arcane_insight", "origins-classes:wkm_arcane_insight", "origins-classes:cleric"],
  ];
  server.scheduleInTicks(20, () => {
    checks.forEach((w) => {
      if (server.runCommandSilent("power has " + name + " " + w[0]) < 1) return;
      if (server.runCommandSilent("power has " + name + " " + w[1]) >= 1) return;
      server.runCommandSilent("power revoke " + name + " " + w[2] + " " + w[3]);
      server.runCommandSilent("power grant " + name + " " + w[2] + " " + w[3]);
      console.info("[WKM] wkmOriginWings.js: " + w[2] + " für " + name + " neu vergeben");
    });
  });
});

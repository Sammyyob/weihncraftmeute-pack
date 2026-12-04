// C33/C34: Gleiten von Fae und Pixie nach dem Override von fae/wings und pixie/wings absichern.
// Beim ersten Laden nach dem Umbenennen der Teil-Power (wings -> wkm_wings) stand die neue Teil-Power
// bei bestehenden Spielern nur in den Quellen, ohne aktive Instanz (2026-12-04: `power grant` meldete
// "already had", `power has` schlug fehl, Gleiten ging nicht). Revoke + Grant stellt sie her.
// `power has` liefert die Anzahl der Treffer (0/1) als Befehlsergebnis.
PlayerEvents.loggedIn((event) => {
  const server = event.server;
  const name = event.player.username;
  const wings = [
    ["medievalorigins:fae/wings", "medievalorigins:fae/wings_wkm_wings", "medievalorigins:fae"],
    ["medievalorigins:pixie/wings", "medievalorigins:pixie/wings_wkm_wings", "medievalorigins:pixie"],
  ];
  server.scheduleInTicks(20, () => {
    wings.forEach((w) => {
      if (server.runCommandSilent("power has " + name + " " + w[0]) < 1) return;
      if (server.runCommandSilent("power has " + name + " " + w[1]) >= 1) return;
      server.runCommandSilent("power revoke " + name + " " + w[1] + " " + w[2]);
      server.runCommandSilent("power grant " + name + " " + w[1] + " " + w[2]);
      console.info("[WKM] wkmOriginWings.js: " + w[1] + " für " + name + " neu vergeben");
    });
  });
});

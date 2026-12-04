// C33-Nachtrag: Fae-Gleiten nach dem Override von fae/wings absichern.
// Beim ersten Laden nach dem Umbenennen der Teil-Power (wings -> wkm_wings) stand die neue Teil-Power
// bei bestehenden Fae nur in den Quellen, ohne aktive Instanz (2026-12-04: `power grant` meldete
// "already had", `power has` schlug fehl, Gleiten ging nicht). Revoke + Grant stellt sie her.
// `power has` liefert die Anzahl der Treffer (0/1) als Befehlsergebnis.
PlayerEvents.loggedIn((event) => {
  const server = event.server;
  const name = event.player.username;
  server.scheduleInTicks(20, () => {
    if (server.runCommandSilent("power has " + name + " medievalorigins:fae/wings") < 1) return;
    if (server.runCommandSilent("power has " + name + " medievalorigins:fae/wings_wkm_wings") >= 1) return;
    server.runCommandSilent("power revoke " + name + " medievalorigins:fae/wings_wkm_wings medievalorigins:fae");
    server.runCommandSilent("power grant " + name + " medievalorigins:fae/wings_wkm_wings medievalorigins:fae");
    console.info("[WKM] wkmFaeWings.js: Gleit-Power für " + name + " neu vergeben");
  });
});

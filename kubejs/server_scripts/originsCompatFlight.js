console.info("[WKM] originsCompatFlight.js loaded");

// Nach einem Dimensionswechsel (u. a. Skull-Cavern-Teleporter, der player.teleportTo nutzt) kennt der
// Client den Fähigkeitenstand nicht mehr: Der Server erlaubt den Flug (mayfly 1b, z. B. Pixie über
// PlayerAbilityLib), der Client sperrt ihn bis zum Reconnect. Ein Spielmoduswechsel behebt es, weil
// PlayerAbilityLib dann neu anwendet und die Fähigkeiten sendet. Dieses Skript tut dasselbe gezielt
// kurz nach jedem Dimensionswechsel.
(() => {
  const lastDim = {};

  PlayerEvents.loggedIn((event) => {
    lastDim[String(event.player.uuid)] = String(event.player.level.dimension);
  });

  PlayerEvents.loggedOut((event) => {
    delete lastDim[String(event.player.uuid)];
  });

  PlayerEvents.tick((event) => {
    const player = event.player;
    if (player.age % 10 !== 0) return;
    const id = String(player.uuid);
    const dim = String(player.level.dimension);
    const before = lastDim[id];
    lastDim[id] = dim;
    if (before === undefined || before === dim) return;

    player.server.scheduleInTicks(20, () => {
      if (player.isRemoved()) return;
      try {
        // Von PlayerAbilityLib per Mixin an ServerPlayer angehängt: wendet alle PAL-Fähigkeiten neu an
        // und sendet sie anschließend an den Client.
        player.refreshAllPalAbilities(true);
      } catch (e) {
        try {
          player.onUpdateAbilities();
        } catch (e2) {
          console.warn(`[WKM] Fähigkeiten nach Dimensionswechsel nicht neu gesendet: ${e2}`);
        }
      }
    });
  });
})();

console.info("[WKM] originsCompatEvents.js loaded");

ForgeEvents.onEvent(
  "net.minecraftforge.event.entity.player.PlayerContainerEvent$Open",
  (event) => {
    if (global.onOriginsCookContainerOpen) {
      global.onOriginsCookContainerOpen(event);
    }
  }
);

ForgeEvents.onEvent(
  "net.minecraftforge.event.entity.EntityJoinLevelEvent",
  (event) => {
    if (global.onOriginsCookItemSpawn) {
      global.onOriginsCookItemSpawn(event);
    }
  }
);

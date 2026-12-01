console.info("[WKM] originsCompat.js loaded");

(() => {
  const McBlock = Java.loadClass("net.minecraft.world.level.block.Block");
  const McBonemealableBlock = Java.loadClass(
    "net.minecraft.world.level.block.BonemealableBlock"
  );
  const McItemEntity = Java.loadClass(
    "net.minecraft.world.entity.item.ItemEntity"
  );
  const McAABB = Java.loadClass("net.minecraft.world.phys.AABB");
  const McAnimal = Java.loadClass("net.minecraft.world.entity.animal.Animal");
  const McPlayerInventory = Java.loadClass(
    "net.minecraft.world.entity.player.Inventory"
  );

  const hasNbtKey = (stack, key) => {
    if (!stack || stack.isEmpty() || !stack.hasNBT()) return false;
    const nbt = stack.getNbt();
    return Boolean(nbt && nbt.contains(key));
  };

  // ---------------------------------------------------------------------------
  // 1. Server-Gamerule: playersSleepingPercentage = 33
  // ---------------------------------------------------------------------------
  ServerEvents.loaded((event) => {
    event.server.runCommandSilent("gamerule playersSleepingPercentage 33");
  });

  // ---------------------------------------------------------------------------
  // 2. Tag-Sync beim Login (fuer Spieler, die Cook vor dem Patch waehlten)
  // ---------------------------------------------------------------------------
  let ClassPowerTypes = null;
  try {
    ClassPowerTypes = Java.loadClass(
      "io.github.apace100.originsclasses.power.ClassPowerTypes"
    );
  } catch (err) {
    console.warn(
      "[WKM] ClassPowerTypes nicht direkt ladbar (Tag-Callback uebernimmt): " +
        err
    );
  }

  const isCookPlayer = (player) => {
    if (!player || player.isFake()) return false;
    if (player.tags.contains("wkm_cook_food_bonus")) return true;
    if (ClassPowerTypes) {
      try {
        return Boolean(ClassPowerTypes.BETTER_CRAFTED_FOOD.isActive(player));
      } catch (e) {}
    }
    return false;
  };

  PlayerEvents.loggedIn((event) => {
    const { player } = event;
    if (ClassPowerTypes) {
      try {
        if (ClassPowerTypes.BETTER_CRAFTED_FOOD.isActive(player)) {
          player.tags.add("wkm_cook_food_bonus");
        } else {
          player.tags.remove("wkm_cook_food_bonus");
        }
      } catch (e) {}
    }
  });

  // ---------------------------------------------------------------------------
  // 3. Cook: FoodBonus fuer Kochtoepfe, Oefen und In-World-Kochstationen
  // ---------------------------------------------------------------------------
  const applyCookFoodBonus = (stack, player) => {
    if (!stack || stack.isEmpty()) return false;
    if (!stack.item.isEdible()) return false;
    if (hasNbtKey(stack, "FoodBonus")) return false;
    const food = stack.item.getFoodProperties(stack, player || null);
    if (!food) return false;
    const nutrition = food.getNutrition();
    const bonus = Math.max(1, Math.ceil(nutrition / 3.0));
    stack.getOrCreateTag().putInt("FoodBonus", bonus);
    return true;
  };

  // Weg A: Gemoddete Crafting-Grids & Oefen (Furnace, Smoker, Blast Furnace)
  ItemEvents.crafted((event) => {
    const { player, item } = event;
    if (!isCookPlayer(player)) return;
    applyCookFoodBonus(item, player);
  });

  ItemEvents.smelted((event) => {
    const { player, item } = event;
    if (!isCookPlayer(player)) return;
    applyCookFoodBonus(item, player);
  });

  // Weg B: GUI-Kochstationen (exakte Output-Slot-Indizes aus Bytecode)
  const COOKING_GUI_OUTPUT_SLOTS = {
    "net.minecraft.world.inventory.FurnaceMenu": [2],
    "net.minecraft.world.inventory.SmokerMenu": [2],
    "net.minecraft.world.inventory.BlastFurnaceMenu": [2],
    "vectorwing.farmersdelight.common.block.entity.container.CookingPotMenu": [8],
    "net.satisfy.farm_and_charm.client.gui.handler.RoasterGuiHandler": [7],
    "net.satisfy.farm_and_charm.client.gui.handler.StoveGuiHandler": [0],
    "net.satisfy.herbalbrews.client.gui.handler.TeaKettleGuiHandler": [0],
    "net.satisfy.herbalbrews.client.gui.handler.CauldronGuiHandler": [3],
    "satisfy.beachparty.client.gui.handler.TikiBarGuiHandler": [0],
    "satisfy.beachparty.client.gui.handler.MiniFridgeGuiHandler": [0],
    "net.satisfy.meadow.client.gui.handler.CheeseFormGuiHandler": [0],
    "net.satisfy.vinery.client.gui.handler.FermentationBarrelGuiHandler": [5],
    "net.satisfy.vinery.client.gui.handler.ApplePressGuiHandler": [3],
    "net.ribs.vintagedelight.screen.FermentingJarMenu": [7, 8, 9],
  };

  const getCookingOutputSlotIndices = (menu, className) => {
    const targetSlots = COOKING_GUI_OUTPUT_SLOTS[className];
    if (!targetSlots) return [];
    const indices = [];
    const slots = menu.slots;
    for (let i = 0; i < slots.size(); i++) {
      let s = slots.get(i);
      if (s.container instanceof McPlayerInventory) continue;
      if (targetSlots.includes(s.getSlotIndex())) {
        indices.push(i);
      }
    }
    return indices;
  };

  const snapshotStack = (stack) => {
    if (!stack || stack.isEmpty()) {
      return { id: "", count: 0, hasBonus: false };
    }
    return {
      id: String(stack.id),
      count: stack.count,
      hasBonus: hasNbtKey(stack, "FoodBonus"),
    };
  };

  const snapshotMenu = (menu, outputIndices) => {
    const out = {};
    for (let idx of outputIndices) {
      out[idx] = snapshotStack(menu.slots.get(idx).getItem());
    }
    const inv = {};
    const slots = menu.slots;
    for (let i = 0; i < slots.size(); i++) {
      let s = slots.get(i);
      if (s.container instanceof McPlayerInventory) {
        inv[i] = snapshotStack(s.getItem());
      }
    }
    return {
      out: out,
      inv: inv,
      carried: snapshotStack(menu.getCarried()),
    };
  };

  global.onOriginsCookContainerOpen = (event) => {
    const player = event.entity;
    if (!player || player.level.isClientSide()) return;
    if (!isCookPlayer(player)) return;

    const menu = event.container;
    if (!menu) return;
    const className = String(menu.getClass().getName());
    if (!COOKING_GUI_OUTPUT_SLOTS[className]) return;

    const outputIndices = getCookingOutputSlotIndices(menu, className);
    if (outputIndices.length === 0) return;

    const state = {
      snap: snapshotMenu(menu, outputIndices),
      flushScheduled: false,
    };

    const processDelta = () => {
      state.flushScheduled = false;
      if (!player.isAlive() || player.containerMenu !== menu) return;

      const prev = state.snap;
      const takenById = {};
      let totalTaken = 0;

      for (let idx of outputIndices) {
        let p = prev.out[idx];
        let curStack = menu.slots.get(idx).getItem();
        let c = snapshotStack(curStack);
        if (p && p.count > 0 && p.id !== "" && !p.hasBonus) {
          let delta = 0;
          if (c.id === p.id && c.count < p.count) {
            delta = p.count - c.count;
          } else if (c.id !== p.id) {
            delta = p.count;
          }
          if (delta > 0) {
            takenById[p.id] = (takenById[p.id] || 0) + delta;
            totalTaken += delta;
          }
        }
      }

      if (totalTaken > 0) {
        let changed = false;

        // 1. Linksklick -> Cursor (menu.getCarried())
        const carried = menu.getCarried();
        const cCarried = snapshotStack(carried);
        if (
          cCarried.count > 0 &&
          !cCarried.hasBonus &&
          takenById[cCarried.id] > 0
        ) {
          const prevCarriedCount =
            prev.carried.id === cCarried.id && !prev.carried.hasBonus
              ? prev.carried.count
              : 0;
          const gained = cCarried.count - prevCarriedCount;
          if (gained > 0 && prevCarriedCount === 0) {
            if (applyCookFoodBonus(carried, player)) {
              takenById[cCarried.id] = Math.max(
                0,
                takenById[cCarried.id] - gained
              );
              changed = true;
            }
          }
        }

        // 2. Shift-Klick / Hotbar-Swap -> Spieler-Inventarslots
        const slots = menu.slots;
        for (let i = 0; i < slots.size(); i++) {
          let s = slots.get(i);
          if (!(s.container instanceof McPlayerInventory)) continue;
          let curStack = s.getItem();
          let c = snapshotStack(curStack);
          if (c.count <= 0 || c.hasBonus) continue;
          let remaining = takenById[c.id] || 0;
          if (remaining <= 0) continue;

          let p = prev.inv[i] || { id: "", count: 0, hasBonus: false };
          let prevCount = p.id === c.id && !p.hasBonus ? p.count : 0;
          let gained = c.count - prevCount;
          if (gained <= 0) continue;

          let toBuff = Math.min(gained, remaining);
          if (prevCount === 0 && toBuff === curStack.count) {
            if (applyCookFoodBonus(curStack, player)) {
              takenById[c.id] = remaining - toBuff;
              changed = true;
            }
          } else {
            // Abspalten, falls in einen bestehenden ungebufften Stack gemerged wurde
            let buffed = curStack.copy();
            buffed.count = toBuff;
            if (applyCookFoodBonus(buffed, player)) {
              curStack.shrink(toBuff);
              player.give(buffed);
              takenById[c.id] = remaining - toBuff;
              changed = true;
            }
          }
        }

        // 3. Q-Drop aus Output-Slot -> frisch gespawntes ItemEntity beim Spieler
        for (let itemId in takenById) {
          let rem = takenById[itemId];
          if (rem <= 0) continue;
          let box = new McAABB(
            player.x - 2.5,
            player.y - 1.5,
            player.z - 2.5,
            player.x + 2.5,
            player.y + 2.5,
            player.z + 2.5
          );
          let entities = player.level.getEntitiesOfClass(McItemEntity, box);
          for (let k = 0; k < entities.size() && rem > 0; k++) {
            let ie = entities.get(k);
            let st = ie.getItem();
            if (
              String(st.id) === itemId &&
              ie.age <= 5 &&
              !hasNbtKey(st, "FoodBonus")
            ) {
              if (applyCookFoodBonus(st, player)) {
                ie.setItem(st);
                rem -= st.count;
              }
            }
          }
        }

        if (changed) {
          menu.broadcastChanges();
          player.inventoryMenu.broadcastChanges();
        }
      }

      state.snap = snapshotMenu(menu, outputIndices);
    };

    menu.addSlotListener({
      slotChanged: (m, slotIndex, stack) => {
        if (!state.flushScheduled && player.server) {
          state.flushScheduled = true;
          player.server.scheduleInTicks(1, processDelta);
        }
      },
      dataChanged: (m, idx, val) => {},
    });
  };

  // Weg C: In-World-Kochstationen (Campfire, FD Stove/Skillet/CuttingBoard, Let's Do, Society-Maschinen)
  const INSTANT_COOK_BLOCKS = new Set([
    "farmersdelight:cutting_board",
    "farm_and_charm:crafting_bowl",
    "farm_and_charm:mincer",
    "bakery:baker_station",
    "meadow:fondue",
    "brewery:wooden_brewingstation",
    "brewery:copper_brewingstation",
    "brewery:netherite_brewingstation",
    "society:fish_smoker",
    "society:dehydrator",
    "society:preserves_jar",
    "society:mayonnaise_machine",
    "society:espresso_machine",
    "society:cheese_press",
    "society:aging_cask",
    "society:ancient_cask",
    "society:wine_keg",
  ]);

  const DELAYED_COOK_BLOCKS = new Set([
    "minecraft:campfire",
    "minecraft:soul_campfire",
    "farmersdelight:stove",
    "farmersdelight:skillet",
  ]);

  const activeCookBlocks = new Map();

  BlockEvents.rightClicked((event) => {
    const { player, block, level, server } = event;
    if (!server || level.isClientSide()) return;
    if (!isCookPlayer(player)) return;

    const blockId = String(block.id);
    let ttl = 0;
    if (INSTANT_COOK_BLOCKS.has(blockId)) {
      ttl = 10;
    } else if (DELAYED_COOK_BLOCKS.has(blockId)) {
      ttl = 1200; // 60 Sekunden fuer Campfire / Stove / Skillet
    } else {
      return;
    }

    const now = server.tickCount;
    const key = `${level.dimension}|${block.x},${block.y},${block.z}`;
    activeCookBlocks.set(key, {
      dim: String(level.dimension),
      x: block.x + 0.5,
      y: block.y + 0.5,
      z: block.z + 0.5,
      expireTick: now + ttl,
    });

    if (activeCookBlocks.size > 64) {
      activeCookBlocks.forEach((entry, k) => {
        if (entry.expireTick < now) activeCookBlocks.delete(k);
      });
    }
  });

  global.onOriginsCookItemSpawn = (event) => {
    const level = event.level;
    if (!level || level.isClientSide()) return;
    const entity = event.entity;
    if (!(entity instanceof McItemEntity)) return;
    if (activeCookBlocks.size === 0) return;

    // Keine von Spielern weggeworfenen Items buffen
    if (entity.getOwner && entity.getOwner() != null) return;

    const stack = entity.getItem();
    if (!stack || stack.isEmpty() || !stack.item.isEdible()) return;
    if (hasNbtKey(stack, "FoodBonus")) return;

    const server = level.server;
    if (!server) return;
    const now = server.tickCount;
    const dim = String(level.dimension);
    const ex = entity.x;
    const ey = entity.y;
    const ez = entity.z;

    let matched = false;
    activeCookBlocks.forEach((entry, key) => {
      if (entry.expireTick < now) {
        activeCookBlocks.delete(key);
        return;
      }
      if (matched || entry.dim !== dim) return;
      let dx = ex - entry.x;
      let dy = ey - entry.y;
      let dz = ez - entry.z;
      if (dx * dx + dy * dy + dz * dz <= 2.5 * 2.5) {
        matched = true;
      }
    });

    if (matched && applyCookFoodBonus(stack, null)) {
      entity.setItem(stack);
    }
  };

  // ---------------------------------------------------------------------------
  // 4. Farmer: 30 % Chance auf Extra-Produkte (keine Seeds) bei Rechtsklick-Ernte
  // ---------------------------------------------------------------------------
  const FARMER_DENIED_CROPS = new Set([
    "farmersdelight:tomatoes",
    "farmersdelight:budding_tomatoes",
    "minecraft:melon_stem",
    "minecraft:pitcher_crop",
    "minecraft:torchflower_crop",
    "minecraft:pumpkin_stem",
    "minecraft:cocoa",
    "supplementaries:flax",
    "society:mana_fruit_crop",
  ]);

  const isSeedItem = (stack) => {
    if (!stack || stack.isEmpty()) return true;
    if (stack.hasTag("forge:seeds") || stack.hasTag("c:seeds")) return true;
    const id = String(stack.id);
    if (
      id.endsWith("_seed") ||
      id.endsWith("_seeds") ||
      id.endsWith("_pips") ||
      id.endsWith("_kernels") ||
      id.endsWith("_spores") ||
      id.includes(":seed_")
    ) {
      return true;
    }
    return false;
  };

  BlockEvents.rightClicked((event) => {
    const { block, player, server, hand, item, level } = event;
    if (!server || level.isClientSide()) return;
    if (hand != "MAIN_HAND" || player.isFake()) return;
    if (!player.tags.contains("wkm_farmer_harvest")) return;

    // Sonderfall society:mana_fruit_crop (analog havestHandling.js)
    if (String(block.id) === "society:mana_fruit_crop") {
      const props = block.getProperties();
      if (Number(props.get("age")) === 7) {
        const manaQuality = global.getCropQuality
          ? global.getCropQuality(block)
          : 0;
        const manaPos = block.pos.immutable();
        server.scheduleInTicks(2, () => {
          const afterProps = level.getBlock(manaPos).getProperties();
          if (Number(afterProps.get("age")) < 7 && Math.random() < 0.3) {
            const drop =
              manaQuality > 0
                ? Item.of(
                    "1x society:mana_fruit",
                    `{quality_food:{effects:[],quality:${manaQuality}}}`
                  )
                : Item.of("1x society:mana_fruit");
            level.getBlock(manaPos).popItemFromFace(drop, "up");
          }
        });
      }
      return;
    }

    const initialState = level.getBlockState(block.pos);
    if (
      !block.hasTag("minecraft:crops") ||
      FARMER_DENIED_CROPS.has(String(block.id)) ||
      !initialState.block.isMaxAge ||
      !initialState.block.isMaxAge(initialState)
    ) {
      return;
    }

    let radius = 0;
    if (item.hasTag("minecraft:hoes")) radius = 1;
    if (
      [
        "minecraft:netherite_hoe",
        "minecraft:diamond_hoe",
        "botania:elementium_hoe",
      ].includes(String(item.id))
    ) {
      radius = 2;
    }

    const candidates = [];
    for (let pos of BlockPos.betweenClosed(
      new BlockPos(block.x - radius, block.y, block.z - radius),
      new BlockPos(block.x + radius, block.y, block.z + radius)
    )) {
      let checkBlock = level.getBlock(pos);
      let checkState = level.getBlockState(pos);
      if (
        checkBlock.hasTag("minecraft:crops") &&
        !FARMER_DENIED_CROPS.has(String(checkBlock.id)) &&
        checkState.block.isMaxAge &&
        checkState.block.isMaxAge(checkState)
      ) {
        candidates.push({
          pos: pos.immutable(),
          state: checkState,
          quality: global.getCropQuality ? global.getCropQuality(checkBlock) : 0,
        });
      }
    }

    if (candidates.length === 0) return;
    const toolCopy = item.copy();

    server.scheduleInTicks(2, () => {
      for (let entry of candidates) {
        let afterState = level.getBlockState(entry.pos);
        let stillMax =
          afterState.block === entry.state.block &&
          afterState.block.isMaxAge &&
          afterState.block.isMaxAge(afterState);
        if (stillMax) continue;
        if (Math.random() >= 0.3) continue;

        let drops = McBlock.getDrops(
          entry.state,
          level,
          entry.pos,
          null,
          player,
          toolCopy
        );
        let targetBlock = level.getBlock(entry.pos);
        for (let i = 0; i < drops.size(); i++) {
          let drop = drops.get(i);
          if (isSeedItem(drop)) continue;
          let bonusDrop = drop.copy();
          if (entry.quality > 0 && !hasNbtKey(bonusDrop, "quality_food")) {
            bonusDrop.setNbt(
              `{quality_food:{effects:[],quality:${entry.quality}}}`
            );
          }
          targetBlock.popItemFromFace(bonusDrop, "up");
        }
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Fae: Area-Bonemeal nur fuer Gras (Radius 6, vertikal 3, max. 30 Bloecke)
  // ---------------------------------------------------------------------------
  const FAE_GRASS_TARGETS = new Set([
    "minecraft:grass_block",
    "minecraft:grass",
    "minecraft:fern",
  ]);

  ServerEvents.commandRegistry((event) => {
    const { commands: Commands } = event;
    event.register(
      Commands.literal("wkm_fae_grass_bonemeal")
        .requires((src) => src.hasPermission(2))
        .executes((ctx) => {
          const entity = ctx.source.entity;
          if (!entity) return 0;
          const level = entity.level;
          if (level.isClientSide()) return 0;

          const cx = Math.floor(entity.x);
          const cy = Math.floor(entity.y);
          const cz = Math.floor(entity.z);
          const r = 6;
          const vr = 3;

          const validPositions = [];
          for (let dx = -r; dx <= r; dx++) {
            for (let dy = -vr; dy <= vr; dy++) {
              for (let dz = -r; dz <= r; dz++) {
                let pos = new BlockPos(cx + dx, cy + dy, cz + dz);
                let kjsBlock = level.getBlock(pos);
                if (!FAE_GRASS_TARGETS.has(String(kjsBlock.id))) continue;
                let state = level.getBlockState(pos);
                let mcBlock = state.block;
                if (
                  mcBlock instanceof McBonemealableBlock &&
                  mcBlock.isValidBonemealTarget(level, pos, state, false)
                ) {
                  validPositions.push(pos);
                }
              }
            }
          }

          // Zufallsauswahl bis max. 30 Bloecke (analog AreaBonemealAction)
          for (let i = validPositions.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            let tmp = validPositions[i];
            validPositions[i] = validPositions[j];
            validPositions[j] = tmp;
          }

          const limit = Math.min(30, validPositions.length);
          for (let i = 0; i < limit; i++) {
            let pos = validPositions[i];
            let state = level.getBlockState(pos);
            let mcBlock = state.block;
            if (
              mcBlock instanceof McBonemealableBlock &&
              mcBlock.isValidBonemealTarget(level, pos, state, false)
            ) {
              mcBlock.performBonemeal(level, level.random, pos, state);
              level.spawnParticles(
                "minecraft:composter",
                true,
                pos.x + 0.5,
                pos.y + 1.0,
                pos.z + 0.5,
                0.3,
                0.2,
                0.3,
                4,
                0.05
              );
            }
          }
          return limit;
        })
    );
  });

  // ---------------------------------------------------------------------------
  // 6. Rancher: twin_breeding mit society:miracle_potion reparieren
  // ---------------------------------------------------------------------------
  ItemEvents.entityInteracted((event) => {
    const { hand, player, item, target, level, server } = event;
    if (!server || level.isClientSide()) return;
    if (hand != "MAIN_HAND" || String(item.id) !== "society:miracle_potion")
      return;
    if (!(target instanceof McAnimal) || target.isBaby()) return;

    // animalBreeding.js setzt InLove = 2000 per NBT ohne LoveCause;
    // einen Tick spaeter LoveCause auf player setzen und InLove-Zeit erhalten.
    server.scheduleInTicks(1, () => {
      if (!target.isAlive() || !player.isAlive()) return;
      const currentInLove = target.getInLoveTime();
      if (currentInLove > 0 && target.getLoveCause() == null) {
        target.setInLove(player);
        target.setInLoveTime(currentInLove);
      }
    });
  });
})();

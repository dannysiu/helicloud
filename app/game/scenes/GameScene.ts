import * as Phaser from "phaser";
import { gardenAudio } from "../audio";
import { BALANCE, CARGO, GAME_HEIGHT, GAME_WIDTH, POWER_UPS } from "../config";
import { emitGame, onGame } from "../events";
import { MISSIONS } from "../missions";
import { addPlant, addPowerUpArt, addRouteDecoration, createBackdrop, createCourier, createIsland, createWeather, INK, PAPER } from "../proceduralArt";
import { getThemeRoute } from "../themedRoutes";
import type { PowerUpId, RunSummary, StartRunOptions } from "../types";

type WorldObject = {
  node: Phaser.GameObjects.Container | Phaser.GameObjects.Arc | Phaser.GameObjects.Graphics | Phaser.GameObjects.Text | Phaser.GameObjects.Image;
  kind: "solid" | "collectible" | "plant" | "wind" | "rescue" | "secret" | "powerup" | "decoration";
  width: number;
  height: number;
  offsetY?: number;
  hostile?: boolean;
  grown?: boolean;
  collected?: boolean;
  direction?: number;
  value?: number;
  powerId?: PowerUpId;
};

export class GameScene extends Phaser.Scene {
  private options?: StartRunOptions;
  private player?: Phaser.GameObjects.Container;
  private objects: WorldObject[] = [];
  private backdrop: Phaser.GameObjects.Container[] = [];
  private weather?: Phaser.GameObjects.Container;
  private ghost?: Phaser.GameObjects.Container;
  private playing = false;
  private paused = false;
  private velocityY = 0;
  private distance = 0;
  private score = 0;
  private fruit = 0;
  private plants = 0;
  private rescues = 0;
  private damage = 0;
  private integrity = 100;
  private speed = BALANCE.flight.startSpeed;
  private spawnTimer = 0;
  private runTime = 0;
  private hudTimer = 0;
  private ghostTimer = 0;
  private ghostTrack: number[] = [];
  private currentPower: PowerUpId = "shield";
  private charges = 1;
  private shield = false;
  private boostUntil = 0;
  private magnetUntil = 0;
  private sunseedUntil = 0;
  private timeDewUntil = 0;
  private bubbleHits = 0;
  private invulnerableUntil = 0;
  private bonusUntil = 0;
  private nextBonusDistance = 1800;
  private objective = "Wake the sleeping garden";
  private cargoName = "Sunseed Satchel";
  private missionDistance = Infinity;
  private seed = 1;
  private random = () => Math.random();
  private keys?: Record<string, Phaser.Input.Keyboard.Key>;
  private cleanup: Array<() => void> = [];
  private pointerLift = false;

  constructor() {
    super("garden-flight");
  }

  preload(): void {
    this.load.image("route-atlas", "./assets/route-sprite-atlas.png");
  }

  create(): void {
    this.backdrop = createBackdrop(this, false);
    this.createIdleGarden();
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (!this.playing || this.paused || !this.options) return;
      if (this.options.controlMode === "mobile" && pointer.x > GAME_WIDTH * 0.7) return;
      this.pointerLift = true;
    });
    this.input.on("pointerup", () => { this.pointerLift = false; });
    this.input.on("pointerout", () => { this.pointerLift = false; });
    if (this.input.keyboard) {
      this.keys = this.input.keyboard.addKeys({
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        w: Phaser.Input.Keyboard.KeyCodes.W,
        up: Phaser.Input.Keyboard.KeyCodes.UP,
        e: Phaser.Input.Keyboard.KeyCodes.E,
        esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      }) as Record<string, Phaser.Input.Keyboard.Key>;
      this.keys.e.on("down", () => this.activatePower());
      this.keys.esc.on("down", () => {
        if (!this.playing) return;
        if (this.paused) emitGame("request-resume");
        else emitGame("request-pause");
      });
    }
    this.cleanup.push(
      onGame<StartRunOptions>("start", (detail) => this.startRun(detail)),
      onGame("pause", () => this.setPaused(true)),
      onGame("resume", () => this.setPaused(false)),
      onGame("restart", () => this.options && this.startRun(this.options)),
      onGame("quit", () => this.returnToIdle()),
      onGame<PowerUpId | undefined>("power", () => this.activatePower()),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup.splice(0).forEach((fn) => fn()));
    emitGame("ready");
  }

  private createIdleGarden(): void {
    const floating = createIsland(this, 1050, 500, 330, false, 1);
    floating.setDepth(-4).setAlpha(0.92);
    const branch = this.add.graphics({ x: 1110, y: 475 }).setDepth(-3);
    branch.lineStyle(9, 0x53654c, 0.7).lineBetween(-40, 0, 110, -90);
    for (let i = 0; i < 6; i += 1) branch.fillStyle(i % 2 ? 0xe6a0ab : 0xf3d579, 0.85).fillCircle(i * 25 - 18, -18 - i * 13, 11);
  }

  private startRun(options: StartRunOptions): void {
    this.options = options;
    this.seed = options.seed || 1;
    this.random = this.makeRandom(this.seed);
    this.objects.forEach((object) => object.node.destroy());
    this.objects = [];
    this.player?.destroy();
    this.ghost?.destroy();
    this.weather?.destroy();
    this.player = createCourier(this, options.cosmetics.theme, options.colorblind).setDepth(10);
    this.player.setPosition(260, 340);
    const mission = options.mode === "mission" ? MISSIONS.find((item) => item.id === options.missionId) ?? MISSIONS[0] : undefined;
    const route = options.routeId ? getThemeRoute(options.routeId) : undefined;
    this.cargoName = route?.cargo ?? (mission ? CARGO[mission.cargo].name : options.mode === "daily" ? "Daily Dreamseeds" : "Courier's Choice");
    this.objective = route?.objective ?? mission?.objective ?? (options.mode === "daily" ? "Daily: rescue a cloudling" : "Fly as far as the wind allows");
    this.missionDistance = route?.targetDistance ?? mission?.targetDistance ?? Infinity;
    const isNight = mission?.weather === "night" || options.cosmetics.theme === "aurora";
    this.backdrop.forEach((node) => node.destroy());
    this.backdrop = createBackdrop(this, isNight, route?.id);
    this.weather = createWeather(this, route?.weather ?? mission?.weather ?? (options.mode === "daily" ? "wind" : "sunrise"));
    if (options.ghost.length > 4) {
      this.ghost = createCourier(this, options.cosmetics.theme, options.colorblind).setAlpha(0.17).setScale(0.78).setDepth(7);
      this.ghost.setPosition(200, options.ghost[0]);
    }
    this.playing = true;
    this.paused = false;
    this.velocityY = 0;
    this.distance = 0;
    this.score = 0;
    this.fruit = 0;
    this.plants = 0;
    this.rescues = 0;
    this.damage = 0;
    this.integrity = 100;
    this.speed = BALANCE.flight.startSpeed * BALANCE.difficulty[options.difficulty].speed * BALANCE.speedMode[options.speedMode].speed;
    this.spawnTimer = 650;
    this.runTime = 0;
    this.hudTimer = 0;
    this.ghostTimer = 0;
    this.ghostTrack = [];
    this.currentPower = (Object.keys(POWER_UPS) as PowerUpId[])[this.seed % 5];
    this.charges = 1;
    this.shield = false;
    this.boostUntil = 0;
    this.magnetUntil = 0;
    this.sunseedUntil = 0;
    this.timeDewUntil = 0;
    this.bubbleHits = 0;
    this.invulnerableUntil = 1200;
    this.bonusUntil = 0;
    this.nextBonusDistance = 1800;
    this.pointerLift = false;
    this.cameras.main.fadeIn(options.reducedMotion ? 0 : 360, 250, 244, 222);
    emitGame("toast", `${this.cargoName} secured — fly gently.`);
    this.emitHud();
  }

  update(_time: number, delta: number): void {
    this.driftBackdrop(delta);
    if (!this.playing || this.paused || !this.player || !this.options) return;
    const dt = Math.min(delta, 34) / 1000;
    this.runTime += delta;
    const diff = BALANCE.difficulty[this.options.difficulty];
    const mission = this.options.mode === "mission" ? MISSIONS.find((item) => item.id === this.options?.missionId) : undefined;
    const cargo = mission ? CARGO[mission.cargo] : CARGO.sunseed;
    const keyboardLift = this.options.controlMode === "keyboard" && !!this.keys && (this.keys.space.isDown || this.keys.w.isDown || this.keys.up.isDown);
    const lifting = keyboardLift || this.pointerLift;
    const boostFactor = this.runTime < this.boostUntil ? 1.27 : 1;
    const gravity = BALANCE.flight.gravity * diff.gravity * cargo.weight * (this.runTime < this.boostUntil ? 0.72 : 1);
    const lift = BALANCE.flight.lift * cargo.handling * boostFactor * this.options.riseSensitivity;
    this.velocityY += (lifting ? lift : gravity) * dt;
    this.velocityY *= Math.pow(BALANCE.flight.momentum, dt * 60);
    this.velocityY = Phaser.Math.Clamp(this.velocityY, BALANCE.flight.maxRise * boostFactor, BALANCE.flight.maxFall);
    this.player.y += this.velocityY * dt;
    this.player.rotation = Phaser.Math.Linear(this.player.rotation, Phaser.Math.Clamp(this.velocityY / 1300, -0.18, 0.22), 0.12);
    const rotor = this.player.getByName("rotor") as Phaser.GameObjects.Graphics | null;
    if (rotor) rotor.rotation += delta * (lifting ? 0.025 : 0.017);
    const trail = this.player.getByName("trail") as Phaser.GameObjects.Graphics | null;
    if (trail) trail.alpha = lifting ? 0.95 : 0.45;
    if (this.player.y < 44 || this.player.y > GAME_HEIGHT - 45) this.takeHit(true);
    const speedMode = BALANCE.speedMode[this.options.speedMode].speed;
    this.speed = Math.min(BALANCE.flight.maxSpeed * speedMode, this.speed + BALANCE.flight.accelerationPerSecond * speedMode * dt);
    const actualSpeed = this.speed * (this.runTime < this.boostUntil ? 1.16 : 1) * (this.runTime < this.timeDewUntil ? 0.58 : 1);
    this.distance += actualSpeed * dt * 0.1;
    this.score += actualSpeed * dt * BALANCE.scoring.distanceMultiplier * 0.1;
    this.spawnTimer -= delta;
    if (this.spawnTimer <= 0) this.spawnSection();
    this.updateObjects(actualSpeed, dt);
    this.updateGhost();
    this.ghostTimer += delta;
    if (this.ghostTimer > 240) {
      this.ghostTrack.push(Math.round(this.player.y));
      this.ghostTimer = 0;
    }
    if (this.distance >= this.nextBonusDistance) {
      this.bonusUntil = this.runTime + 6000;
      this.nextBonusDistance += 1800;
      emitGame("toast", "Rare cloudberry bloom! Bonus garden ahead.");
      gardenAudio.effect("weather");
    }
    if ((this.options.mode === "mission" || this.options.routeId) && this.distance >= this.missionDistance) this.finish(true);
    this.hudTimer += delta;
    if (this.hudTimer > 120) { this.emitHud(); this.hudTimer = 0; }
  }

  private driftBackdrop(delta: number): void {
    const pace = this.options ? BALANCE.speedMode[this.options.speedMode].speed : 1;
    this.backdrop.slice(1).forEach((layer, index) => {
      layer.x -= delta * (0.009 + index * 0.014) * pace;
      if (layer.x < -230) layer.x += 230;
    });
    if (this.weather && !this.options?.reducedMotion) {
      this.weather.x -= delta * 0.045 * pace;
      if (this.weather.x < -80) this.weather.x = 0;
    }
  }

  private spawnSection(): void {
    if (!this.options) return;
    const progress = Math.min(1, this.distance / 6500);
    const gap = Phaser.Math.Linear(BALANCE.spawn.gapStart, BALANCE.spawn.gapMinimum, progress) * BALANCE.difficulty[this.options.difficulty].gap;
    const center = 210 + this.random() * 300;
    const width = 160 + this.random() * 150;
    const x = GAME_WIDTH + 160;
    const topY = center - gap / 2;
    const bottomY = center + gap / 2;
    const variant = Math.floor(this.random() * 3);
    const top = createIsland(this, x, topY - 55, width, true, variant).setDepth(2);
    const bottom = createIsland(this, x, bottomY + 55, width, false, variant + 1).setDepth(2);
    this.objects.push(
      { node: top, kind: "solid", width: width - 22, height: Math.max(42, topY), offsetY: -Math.max(42, topY) / 2 },
      { node: bottom, kind: "solid", width: width - 22, height: Math.max(42, GAME_HEIGHT - bottomY), offsetY: Math.max(42, GAME_HEIGHT - bottomY) / 2 },
    );
    const complexity = Math.min(0.76, 0.2 + progress * 0.62);
    if (this.random() < complexity) this.spawnHazard(x + width * 0.18, this.random() > 0.5 ? topY + 8 : bottomY - 8, this.random() > 0.55);
    if (this.random() < 0.62) this.spawnDecoration(x - width * 0.16, topY, bottomY, variant);
    if (this.random() < 0.82) this.spawnPlant(x + width * 0.45, this.random() > 0.5 ? topY + 17 : bottomY - 17);
    if (this.random() < 0.42 + (this.bonusUntil > this.runTime ? 0.4 : 0)) this.spawnFruitArc(x - width * 0.25, center, gap * 0.3);
    if (this.random() < 0.22) this.spawnWind(x + width * 0.7, center, this.random() > 0.5 ? -1 : 1);
    if (this.random() < 0.085) this.spawnRescue(x + width * 0.25, center - 35);
    if (this.random() < 0.055 && this.distance > 1300) this.spawnSecret(x + width * 0.45, center + 15);
    if (this.random() < 0.18) this.spawnPowerUp(x + width * 0.05, center + (this.random() - 0.5) * gap * 0.45);
    const interval = Phaser.Math.Linear(BALANCE.spawn.baseInterval, BALANCE.spawn.minimumInterval, progress);
    this.spawnTimer = interval * (0.87 + this.random() * 0.32) / Math.sqrt(BALANCE.speedMode[this.options.speedMode].speed);
  }

  private spawnHazard(x: number, y: number, vine: boolean): void {
    const g = this.add.graphics({ x, y }).setDepth(5);
    g.lineStyle(vine ? 9 : 6, vine ? 0x516c4e : 0x6f4f5d, 0.95);
    if (vine) {
      for (let i = 0; i < 5; i += 1) g.strokeCircle(i * 16 - 32, Math.sin(i * 1.8) * 18, 18);
    } else {
      g.lineBetween(-40, 0, 42, 0);
      for (let i = -36; i < 40; i += 13) g.fillStyle(0xa86c75, 1).fillTriangle(i, -2, i + 7, -22, i + 12, -2);
    }
    this.objects.push({ node: g, kind: "solid", width: 88, height: vine ? 48 : 30, hostile: true });
  }

  private spawnDecoration(x: number, topY: number, bottomY: number, variant: number): void {
    if (this.options?.routeId) {
      const node = addRouteDecoration(this, x, variant % 2 ? topY + 55 : bottomY - 55, this.options.routeId, 150).setDepth(5);
      this.objects.push({ node, kind: "decoration", width: 1, height: 1 });
      return;
    }
    const g = this.add.graphics({ x, y: 0 }).setDepth(3);
    if (variant === 0) {
      g.fillStyle(0xbde6e5, 0.6).fillRoundedRect(-18, topY - 4, 36, Math.min(150, bottomY - topY - 25), 14);
      g.lineStyle(3, 0xf5fbef, 0.48).lineBetween(-5, topY + 4, 3, topY + 118).lineBetween(12, topY + 8, 6, topY + 132);
    } else if (variant === 1) {
      const base = bottomY - 12;
      g.fillStyle(0x9a8b72, 0.8).fillRect(-34, base - 70, 20, 70).fillRect(12, base - 92, 22, 92).fillRect(-45, base - 78, 90, 13);
      g.fillStyle(PAPER, 0.2).fillCircle(23, base - 67, 7);
    } else {
      const y = topY + 20;
      g.lineStyle(10, 0x53654c, 0.82).lineBetween(-72, y, 68, y + 45);
      for (let i = 0; i < 6; i += 1) g.fillStyle(i % 2 ? 0xefa1ad : 0xf2d26e, 0.9).fillCircle(-48 + i * 24, y + 10 + i * 7, 7);
    }
    this.objects.push({ node: g, kind: "decoration", width: 1, height: 1 });
  }

  private spawnPlant(x: number, y: number): void {
    const hostile = this.random() < 0.34;
    const node = addPlant(this, x, y, hostile).setDepth(6);
    this.objects.push({ node, kind: "plant", width: 45, height: 45, hostile });
  }

  private spawnFruitArc(x: number, center: number, radius: number): void {
    for (let i = 0; i < 5; i += 1) {
      const y = center + Math.sin((i / 4) * Math.PI) * radius - radius / 2;
      const fruit = this.add.circle(x + i * 48, y, 9, i % 2 ? 0xf0b35b : 0xe98588, 0.95).setStrokeStyle(3, PAPER, 0.72).setDepth(8);
      this.objects.push({ node: fruit, kind: "collectible", width: 26, height: 26, value: this.bonusUntil > this.runTime ? 2 : 1 });
    }
  }

  private spawnWind(x: number, y: number, direction: number): void {
    const g = this.add.graphics({ x, y }).setDepth(4);
    g.fillStyle(0xeaf5e8, 0.12).fillRoundedRect(-100, -75, 200, 150, 40);
    for (let i = -40; i <= 40; i += 40) {
      g.lineStyle(3, 0xfdf8e7, 0.5).lineBetween(-72, i, 56, i).lineBetween(56, i, 39, i - 11).lineBetween(56, i, 39, i + 11);
    }
    g.scaleX = direction;
    this.objects.push({ node: g, kind: "wind", width: 190, height: 145, direction });
  }

  private spawnRescue(x: number, y: number): void {
    const cloud = this.add.graphics({ x, y }).setDepth(8);
    cloud.fillStyle(0xfbf5e3, 0.98).fillCircle(-12, 0, 15).fillCircle(7, -5, 19).fillCircle(24, 2, 13).fillEllipse(5, 10, 62, 25);
    cloud.fillStyle(INK, 0.9).fillCircle(1, 1, 2).fillCircle(14, 1, 2);
    cloud.lineStyle(2, INK, 0.6).arc(8, 7, 6, 0.2, Math.PI - 0.2);
    this.objects.push({ node: cloud, kind: "rescue", width: 68, height: 46 });
  }

  private spawnSecret(x: number, y: number): void {
    const g = this.add.graphics({ x, y }).setDepth(5);
    g.lineStyle(10, 0x9d7c72, 0.75).arc(0, 25, 54, Math.PI, 0).lineBetween(-54, 25, -54, 70).lineBetween(54, 25, 54, 70);
    for (let i = -45; i < 50; i += 18) g.fillStyle(0xc69ac9, 0.9).fillCircle(i, 5 + Math.abs(i) * 0.3, 7);
    this.objects.push({ node: g, kind: "secret", width: 92, height: 100 });
  }

  private spawnPowerUp(x: number, y: number): void {
    const live: PowerUpId[] = ["tailwind", "bubble-bloom", "time-dew"];
    const powerId = live[Math.floor(this.random() * live.length)];
    const art = addPowerUpArt(this, x, y, powerId, 92).setDepth(9);
    this.tweens.add({ targets: art, y: y - 10, duration: 850, yoyo: true, repeat: -1, ease: "Sine.InOut" });
    this.objects.push({ node: art, kind: "powerup", width: 72, height: 65, powerId });
  }

  private updateObjects(speed: number, dt: number): void {
    if (!this.player) return;
    const px = this.player.x;
    const py = this.player.y;
    const hit = BALANCE.flight.forgivingHitbox;
    for (const object of this.objects) {
      object.node.x -= speed * dt;
      if (object.collected) continue;
      const ox = object.node.x;
      const oy = object.node.y + (object.offsetY ?? 0);
      if (object.kind === "collectible" && this.runTime < this.magnetUntil) {
        const distance = Phaser.Math.Distance.Between(px, py, ox, oy);
        if (distance < 250) {
          object.node.x += (px - ox) * dt * 5;
          object.node.y += (py - oy) * dt * 5;
        }
      }
      const overlaps = Math.abs(px - ox) < (hit.width + object.width) / 2 && Math.abs(py - oy) < (hit.height + object.height) / 2;
      if (object.kind === "solid" && overlaps) this.takeHit(false);
      if (object.kind === "collectible" && overlaps) {
        object.collected = true;
        object.node.destroy();
        this.fruit += object.value ?? 1;
        this.score += BALANCE.scoring.fruit * (object.value ?? 1);
        if (this.fruit % 10 === 0) { this.charges = Math.min(2, this.charges + 1); emitGame("toast", `${POWER_UPS[this.currentPower].name} recharged.`); }
        gardenAudio.effect("collect");
      }
      if (object.kind === "rescue" && overlaps) {
        object.collected = true;
        object.node.destroy();
        this.rescues += 1;
        this.score += BALANCE.scoring.rescue;
        gardenAudio.effect("rescue");
        emitGame("toast", "Cloudling aboard! Tiny passenger, enormous gratitude.");
      }
      if (object.kind === "secret" && overlaps) {
        object.collected = true;
        this.score += BALANCE.scoring.secretRoute;
        this.integrity = Math.min(100, this.integrity + 10);
        gardenAudio.effect("grow");
        emitGame("toast", "Secret garden route discovered — cargo restored.");
      }
      if (object.kind === "powerup" && overlaps && object.powerId) {
        object.collected = true;
        object.node.destroy();
        this.currentPower = object.powerId;
        this.charges = Math.min(2, this.charges + 1);
        gardenAudio.effect("collect");
        emitGame("toast", `${POWER_UPS[object.powerId].name} collected — power ready.`);
        this.emitHud();
      }
      if (object.kind === "plant" && !object.grown && Math.abs(px - ox) < 145 && Math.abs(py - oy) < 125) this.growPlant(object);
      if (object.kind === "wind" && overlaps) {
        this.velocityY += (object.direction ?? 1) * 250 * dt;
      }
    }
    this.objects = this.objects.filter((object) => object.node.active && object.node.x > -260);
  }

  private growPlant(object: WorldObject): void {
    object.grown = true;
    this.plants += 1;
    this.score += BALANCE.scoring.plant;
    const helpful = !object.hostile || this.runTime < this.sunseedUntil;
    this.tweens.add({ targets: object.node, scaleX: helpful ? 1.45 : 1.7, scaleY: helpful ? 1.45 : 2.2, duration: this.options?.reducedMotion ? 0 : 500, ease: "Back.Out" });
    gardenAudio.effect("grow");
    if (helpful) {
      const fruit = this.add.circle(object.node.x + 45, object.node.y - 30, 11, 0xf1bf62, 1).setStrokeStyle(3, PAPER, 0.8).setDepth(9);
      this.objects.push({ node: fruit, kind: "collectible", width: 30, height: 30, value: 2 });
    } else {
      const thorn = this.add.graphics({ x: object.node.x + 42, y: object.node.y - 20 }).setDepth(7);
      thorn.lineStyle(7, 0x765060, 0.9).lineBetween(-25, 18, 35, -26).fillStyle(0xc16f7d, 1).fillTriangle(5, -5, 17, -34, 25, -1);
      this.objects.push({ node: thorn, kind: "solid", width: 60, height: 58, hostile: true });
    }
  }

  private activatePower(): void {
    if (!this.playing || this.paused || this.charges <= 0 || !this.player) return;
    this.charges -= 1;
    const now = this.runTime;
    switch (this.currentPower) {
      case "shield": this.shield = true; gardenAudio.effect("shield"); break;
      case "boost": this.boostUntil = now + 2600; gardenAudio.effect("boost"); break;
      case "prune":
        this.objects.filter((object) => object.hostile && Math.abs(object.node.x - this.player!.x) < 340).forEach((object) => {
          object.collected = true;
          this.tweens.add({ targets: object.node, alpha: 0, scale: 0.2, duration: this.options?.reducedMotion ? 0 : 280, onComplete: () => object.node.destroy() });
          this.score += 90;
        });
        gardenAudio.effect("prune");
        break;
      case "sunseed": this.sunseedUntil = now + 7000; gardenAudio.effect("grow"); break;
      case "magnet": this.magnetUntil = now + 7000; gardenAudio.effect("collect"); break;
      case "tailwind":
        this.boostUntil = now + 3600;
        this.invulnerableUntil = now + 3600;
        this.objects.filter((object) => object.hostile && object.node.x > this.player!.x && object.node.x < this.player!.x + 430).forEach((object) => {
          object.collected = true;
          this.tweens.add({ targets: object.node, alpha: 0, x: object.node.x + 80, duration: 260, onComplete: () => object.node.destroy() });
        });
        gardenAudio.effect("boost");
        break;
      case "bubble-bloom":
        this.bubbleHits = 2;
        this.shield = true;
        gardenAudio.effect("shield");
        break;
      case "time-dew":
        this.timeDewUntil = now + 4200;
        gardenAudio.effect("weather");
        break;
    }
    if (!this.options?.reducedMotion) {
      const ring = this.add.circle(this.player.x, this.player.y, 24, POWER_UPS[this.currentPower].color, 0.18).setStrokeStyle(6, POWER_UPS[this.currentPower].color, 0.7).setDepth(20);
      this.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 650, onComplete: () => ring.destroy() });
    }
    emitGame("toast", `${POWER_UPS[this.currentPower].name} activated.`);
    this.emitHud();
  }

  private takeHit(boundary: boolean): void {
    if (!this.player || this.runTime < this.invulnerableUntil) return;
    this.invulnerableUntil = this.runTime + 1100;
    if (this.shield || this.bubbleHits > 0) {
      if (this.bubbleHits > 0) {
        this.bubbleHits -= 1;
        this.shield = this.bubbleHits > 0;
      } else this.shield = false;
      gardenAudio.effect("shield");
      emitGame("toast", this.bubbleHits > 0 ? `Bubble Bloom protected you — ${this.bubbleHits} layer left.` : "Your shield softened the collision.");
    } else {
      const mission = this.options?.mode === "mission" ? MISSIONS.find((item) => item.id === this.options?.missionId) : undefined;
      const fragility = mission ? CARGO[mission.cargo].fragility : 1;
      const amount = (boundary ? 28 : 22) * fragility * BALANCE.difficulty[this.options?.difficulty ?? "balanced"].fragility;
      this.integrity = Math.max(0, this.integrity - amount);
      this.damage += 1;
      gardenAudio.effect("crash");
      if (this.options?.screenShake && !this.options.reducedMotion) this.cameras.main.shake(140, 0.006);
      this.player.setAlpha(0.35);
      this.time.delayedCall(220, () => this.player?.setAlpha(1));
      this.velocityY *= -0.45;
      this.player.y = Phaser.Math.Clamp(this.player.y, 55, GAME_HEIGHT - 55);
    }
    if (this.integrity <= 0) this.finish(false);
  }

  private updateGhost(): void {
    if (!this.ghost || !this.options?.ghost.length) return;
    const index = Math.min(this.options.ghost.length - 1, Math.floor(this.runTime / 240));
    this.ghost.y = Phaser.Math.Linear(this.ghost.y, this.options.ghost[index], 0.14);
    this.ghost.x = 202 + Math.sin(this.runTime / 380) * 8;
  }

  private setPaused(value: boolean): void {
    if (!this.playing) return;
    this.paused = value;
    this.pointerLift = false;
    if (value) this.tweens.pauseAll();
    else this.tweens.resumeAll();
  }

  private finish(completed: boolean): void {
    if (!this.playing) return;
    this.playing = false;
    this.pointerLift = false;
    const objectiveMet = this.plants >= 5 || this.fruit >= 12 || this.rescues >= 1 || this.damage <= 1;
    const stars = completed ? Math.min(3, 1 + (this.integrity >= 60 ? 1 : 0) + (objectiveMet ? 1 : 0)) : 0;
    const summary: RunSummary = {
      mode: this.options?.mode ?? "endless",
      missionId: this.options?.missionId,
      score: Math.round(this.score + (completed ? BALANCE.scoring.delivery : 0)),
      distance: Math.round(this.distance),
      fruit: this.fruit,
      plants: this.plants,
      rescues: this.rescues,
      damage: this.damage,
      stars,
      completed,
      seed: this.seed,
      duration: Math.round(this.runTime / 1000),
    };
    gardenAudio.effect(completed ? "delivery" : "crash");
    if (!this.options?.reducedMotion) {
      if (completed) this.cameras.main.flash(550, 255, 240, 180);
      else this.cameras.main.fade(400, 63, 55, 58);
    }
    emitGame(completed ? "complete" : "crash", { summary, ghost: this.ghostTrack });
  }

  private returnToIdle(): void {
    this.playing = false;
    this.paused = false;
    this.objects.forEach((object) => object.node.destroy());
    this.objects = [];
    this.player?.destroy();
    this.player = undefined;
    this.ghost?.destroy();
    this.ghost = undefined;
  }

  private emitHud(): void {
    emitGame("hud", {
      score: Math.round(this.score), distance: Math.round(this.distance), fruit: this.fruit, integrity: Math.round(this.integrity),
      power: this.currentPower, charges: this.charges, cargo: this.cargoName, objective: this.objective,
      wind: this.velocityY < -110 ? "Rising" : this.velocityY > 170 ? "Falling" : "Steady",
    });
  }

  private makeRandom(seed: number): () => number {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }
}

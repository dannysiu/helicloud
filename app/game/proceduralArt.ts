import * as Phaser from "phaser";
import { getThemeRoute } from "./themedRoutes";
import type { PowerUpId, ThemeRouteId } from "./types";

export const INK = 0x28453f;
export const PAPER = 0xfff8e7;

function petal(graphics: Phaser.GameObjects.Graphics, x: number, y: number, angle: number, color: number, length = 18): void {
  const px = x + Math.cos(angle) * length * 0.62;
  const py = y + Math.sin(angle) * length * 0.62;
  graphics.fillStyle(color, 0.95).fillEllipse(px, py, length, length * 0.52);
}

export function createCourier(scene: Phaser.Scene, theme: string, colorblind: boolean): Phaser.GameObjects.Container {
  const container = scene.add.container(260, 345);
  const shadow = scene.add.ellipse(3, 16, 86, 27, 0x173d3b, 0.18);
  const body = scene.add.graphics();
  const bodyColor = theme === "aurora" ? 0xb887cb : theme === "summer" ? 0xf0a04c : 0xe56f51;
  body.fillStyle(PAPER, 1).lineStyle(4, INK, 0.88);
  body.fillRoundedRect(-42, -17, 78, 37, 16).strokeRoundedRect(-42, -17, 78, 37, 16);
  body.fillStyle(bodyColor, 1).fillRoundedRect(-38, -13, 36, 29, 12);
  body.lineStyle(3, INK, 0.7).strokeRoundedRect(-38, -13, 36, 29, 12);
  body.fillStyle(0x9ed9dd, 0.92).fillRoundedRect(2, -12, 28, 24, 9);
  body.lineStyle(3, INK, 0.65).strokeRoundedRect(2, -12, 28, 24, 9);
  body.fillStyle(0xead193, 1).fillCircle(16, 0, 7);
  body.fillStyle(INK, 1).fillCircle(18, -1, 1.5);
  body.lineStyle(4, INK, 0.8).lineBetween(-41, 14, -55, 25).lineBetween(-55, 25, -26, 25).lineBetween(28, 13, 38, 24).lineBetween(38, 24, 13, 24);
  body.lineStyle(4, INK, 0.8).lineBetween(-41, -2, -68, -9).lineBetween(-68, -9, -76, -1);
  const cargo = scene.add.container(-18, 20);
  cargo.add(scene.add.rectangle(0, 9, 26, 19, 0xd9ad68, 1).setStrokeStyle(2, INK, 0.7));
  cargo.add(scene.add.circle(0, 3, 3, colorblind ? 0x202020 : 0xf1d35f));
  const rotor = scene.add.graphics();
  rotor.lineStyle(4, INK, 0.85).lineBetween(-5, -18, -5, -34);
  const flower = scene.add.graphics();
  for (let i = 0; i < 6; i += 1) petal(flower, -5, -38, (Math.PI * 2 * i) / 6, colorblind ? 0xffffff : 0xf5d966, 32);
  flower.fillStyle(0xb56b46, 1).fillCircle(-5, -38, 7);
  flower.setName("rotor");
  const trail = scene.add.graphics();
  for (let i = 0; i < 5; i += 1) trail.fillStyle(i % 2 ? 0xf1d06c : 0xe9a9bb, 0.7 - i * 0.1).fillCircle(-52 - i * 13, 4 + (i % 2) * 5, 3 - i * 0.25);
  trail.setName("trail");
  container.add([trail, shadow, cargo, body, rotor, flower]);
  return container;
}

export function createBackdrop(scene: Phaser.Scene, night = false, routeId?: ThemeRouteId): Phaser.GameObjects.Container[] {
  const palettes: Partial<Record<ThemeRouteId, [number, number, number]>> = {
    halloween: [0x241d46, 0x64466f, 0xf4d99c],
    "july-fourth": [0x6fb3df, 0xf2d2b7, 0xfff1c2],
    christmas: [0x88c6d7, 0xd8edf0, 0xfff8dc],
    "spring-hop": [0xb8e1df, 0xf4cfda, 0xffe77a],
    "new-year": [0x171c4a, 0x493c78, 0xf8db71],
    "arcane-academy": [0x51466f, 0x9b83a8, 0xf3d77f],
    "baker-street": [0x788881, 0xafa68f, 0xf0d89d],
    "sky-fellowship": [0x78a997, 0xa6b98f, 0xf4d070],
    "clockwork-tomorrow": [0x508ba3, 0x87afba, 0xf1c96b],
    "cursed-current": [0x263c4b, 0x496d72, 0x8fe3cf],
    "jade-apothecary": [0x9dcfbd, 0xe7d5b0, 0xf4ce73],
    "soulblade-city": [0x2f365d, 0x73556d, 0xe6d6b8],
    "slime-realm": [0x77cad1, 0x9fd7b0, 0xffdc74],
    "psychic-skyline": [0x353563, 0x766ba2, 0xd6aee8],
  };
  const palette = routeId ? palettes[routeId] : undefined;
  const skyColor = palette?.[0] ?? (night ? 0x293a62 : 0xbddedf);
  const washColor = palette?.[1] ?? (night ? 0x685c83 : 0xf5d9ad);
  const lightColor = palette?.[2] ?? (night ? 0xf4e7c6 : 0xf5c761);
  const sky = scene.add.rectangle(640, 360, 1280, 720, skyColor).setDepth(-30);
  const wash = scene.add.rectangle(640, 575, 1280, 290, washColor, 0.55).setDepth(-29);
  const sun = scene.add.circle(1050, 135, routeId === "new-year" || routeId === "halloween" || night ? 42 : 58, lightColor, 0.72).setDepth(-28);
  const layers: Phaser.GameObjects.Container[] = [];
  for (let layerIndex = 0; layerIndex < 3; layerIndex += 1) {
    const layer = scene.add.container(0, 0).setDepth(-25 + layerIndex * 3);
    for (let i = 0; i < 7; i += 1) {
      const x = i * 230 + layerIndex * 80;
      const y = 130 + ((i * 83 + layerIndex * 117) % 330);
      if (routeId && layerIndex < 2 && i % 2 === layerIndex && scene.textures.exists("route-atlas")) {
        const route = getThemeRoute(routeId);
        if (route) {
          const art = createAtlasCell(scene, x, y - 42, route.artCell, 115 + layerIndex * 35).setAlpha(layerIndex ? 0.38 : 0.18);
          layer.add(art);
        }
      }
      if (layerIndex < 2) {
        const cloud = scene.add.graphics({ x, y });
        cloud.fillStyle(night ? 0x9aa4c6 : 0xfbf6e8, 0.2 + layerIndex * 0.18);
        cloud.fillCircle(0, 0, 30 + layerIndex * 8).fillCircle(37, 5, 24 + layerIndex * 5).fillEllipse(18, 20, 110 + layerIndex * 25, 32);
        layer.add(cloud);
      } else {
        const island = scene.add.graphics({ x, y: y + 110 });
        island.fillStyle(night ? 0x45545f : 0x739781, 0.28).fillEllipse(0, 0, 130, 30);
        island.fillStyle(night ? 0x3c4658 : 0x6c6755, 0.22).fillTriangle(-55, 5, 60, 5, 5, 74);
        layer.add(island);
      }
    }
    layers.push(layer);
  }
  return [scene.add.container(0, 0, [sky, wash, sun]), ...layers];
}

function createAtlasCell(scene: Phaser.Scene, x: number, y: number, cell: number, size: number): Phaser.GameObjects.Image {
  const texture = scene.textures.get("route-atlas").getSourceImage() as HTMLImageElement;
  const cellWidth = texture.width / 4;
  const cellHeight = texture.height / 4;
  const column = cell % 4;
  const row = Math.floor(cell / 4);
  return scene.add.image(x, y, "route-atlas").setCrop(column * cellWidth, row * cellHeight, cellWidth, cellHeight).setDisplaySize(size, size);
}

export function addRouteDecoration(scene: Phaser.Scene, x: number, y: number, routeId: ThemeRouteId, size = 145): Phaser.GameObjects.Image {
  const route = getThemeRoute(routeId);
  return createAtlasCell(scene, x, y, route?.artCell ?? 15, size);
}

export function addPowerUpArt(scene: Phaser.Scene, x: number, y: number, powerId: PowerUpId, size = 88): Phaser.GameObjects.Image {
  const texture = scene.textures.get("route-atlas").getSourceImage() as HTMLImageElement;
  const cellWidth = texture.width / 4;
  const cellHeight = texture.height / 4;
  const segment = powerId === "tailwind" ? 0 : powerId === "bubble-bloom" ? 1 : 2;
  const segmentWidth = cellWidth / 3;
  return scene.add.image(x, y, "route-atlas")
    .setCrop(2 * cellWidth + segment * segmentWidth, 3 * cellHeight, segmentWidth, cellHeight)
    .setDisplaySize(size * 0.55, size);
}

export function createIsland(scene: Phaser.Scene, x: number, y: number, width: number, top: boolean, variant: number): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  const leaf = [0x668c69, 0x7ea36b, 0x5f927e][variant % 3];
  const earth = [0x7b6653, 0x80634f, 0x6c6a56][variant % 3];
  if (top) {
    g.fillStyle(earth, 0.98).fillRect(-width / 2, -22, width, 58).fillTriangle(-width / 2, 36, width / 2, 36, 0, 108);
    g.fillStyle(leaf, 1).fillEllipse(0, -22, width + 18, 35);
    g.lineStyle(4, INK, 0.4).strokeEllipse(0, -22, width + 18, 35);
    for (let i = -width / 2 + 18; i < width / 2; i += 30) g.lineStyle(3, 0x42684d, 0.7).lineBetween(i, -9, i + Math.sin(i) * 8, 42 + (i % 3) * 8);
  } else {
    g.fillStyle(earth, 0.98).fillRect(-width / 2, -36, width, 58).fillTriangle(-width / 2, -36, width / 2, -36, 0, -110);
    g.fillStyle(leaf, 1).fillEllipse(0, 22, width + 18, 35);
    g.lineStyle(4, INK, 0.4).strokeEllipse(0, 22, width + 18, 35);
  }
  container.add(g);
  return container;
}

export function addPlant(scene: Phaser.Scene, x: number, y: number, hostile: boolean): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.lineStyle(5, hostile ? 0x70465e : 0x3e7157, 0.9).lineBetween(0, 15, 0, -9);
  g.fillStyle(hostile ? 0xc87987 : 0x85aa64, 1).fillCircle(0, -15, 12);
  g.fillStyle(PAPER, 0.85).fillCircle(-3, -18, 3);
  container.add(g);
  container.setScale(0.52);
  return container;
}

export function createWeather(scene: Phaser.Scene, kind: string): Phaser.GameObjects.Container {
  const weather = scene.add.container(0, 0).setDepth(25);
  const g = scene.add.graphics();
  if (kind === "rain") {
    for (let i = 0; i < 75; i += 1) {
      const x = (i * 97) % 1300;
      const y = (i * 53) % 740;
      g.lineStyle(2, 0xd5f4f0, 0.32).lineBetween(x, y, x - 12, y + 25);
    }
  } else if (kind === "aurora") {
    for (let i = 0; i < 6; i += 1) g.fillStyle(i % 2 ? 0xd89ad1 : 0x8ed9bd, 0.08).fillEllipse(140 + i * 220, 180 + (i % 2) * 40, 420, 170);
  } else if (kind === "wind") {
    for (let i = 0; i < 20; i += 1) g.lineStyle(2, 0xffffff, 0.16).strokeCircle((i * 113) % 1280, (i * 67) % 720, 24 + (i % 4) * 10);
  } else if (kind === "snow") {
    for (let i = 0; i < 90; i += 1) g.fillStyle(0xffffff, 0.28 + (i % 3) * 0.12).fillCircle((i * 97) % 1300, (i * 61) % 740, 2 + (i % 4));
  } else if (kind === "fireworks") {
    for (let burst = 0; burst < 7; burst += 1) {
      const x = 90 + burst * 190;
      const y = 95 + (burst % 3) * 105;
      const color = [0xf05a67, 0xf8e178, 0xf7f6ee][burst % 3];
      for (let ray = 0; ray < 12; ray += 1) {
        const angle = ray * Math.PI / 6;
        g.lineStyle(3, color, 0.3).lineBetween(x + Math.cos(angle) * 12, y + Math.sin(angle) * 12, x + Math.cos(angle) * 42, y + Math.sin(angle) * 42);
      }
    }
  } else if (kind === "spring") {
    for (let i = 0; i < 45; i += 1) {
      const x = (i * 137) % 1300;
      const y = (i * 71) % 740;
      g.fillStyle(i % 2 ? 0xffd5e6 : 0xfff0a8, 0.26).fillEllipse(x, y, 11, 6);
    }
  } else if (kind === "confetti") {
    const colors = [0xf6d85f, 0xef7897, 0x83d7c3, 0xb79ae0];
    for (let i = 0; i < 100; i += 1) {
      const x = (i * 83) % 1300;
      const y = (i * 47) % 740;
      g.fillStyle(colors[i % colors.length], 0.38).fillRect(x, y, 3 + (i % 3), 9);
    }
  }
  weather.add(g);
  return weather;
}

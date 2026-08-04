import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    {
      ASSETS: {
        fetch: async () => new Response(
          await readFile(new URL("../dist/client/index.html", import.meta.url)),
          { headers: { "content-type": "text/html; charset=utf-8" } },
        ),
      },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the Cloudgarden Courier shell and metadata", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Cloudgarden Courier/);
  assert.match(html, /Preparing the skyways/);
  assert.match(html, /Painting the clouds/);
  assert.match(html, /og\.png/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/);
});

test("ships the static deployment and customization surface", async () => {
  const manifest = JSON.parse(await readFile(new URL("../public/assets/manifest.json", import.meta.url), "utf8"));
  const [game, config, readme, assetGuide, workflow] = await Promise.all([
    readFile(new URL("../app/game/scenes/GameScene.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/config.ts", import.meta.url), "utf8"),
    readFile(new URL("../README.md", import.meta.url), "utf8"),
    readFile(new URL("../ASSET_REPLACEMENT.md", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/deploy-pages.yml", import.meta.url), "utf8"),
  ]);
  await Promise.all([
    access(new URL("../public/og.png", import.meta.url)),
    access(new URL("../public/assets/route-sprite-atlas.png", import.meta.url)),
    access(new URL("../app/game/GameShell.tsx", import.meta.url)),
    access(new URL("../app/game/save.ts", import.meta.url)),
  ]);
  assert.equal(manifest.fallback, "procedural-phaser-graphics");
  assert.equal(Object.keys(manifest.powerUps).length, 8);
  assert.match(game, /spawnSection/);
  assert.match(game, /activatePower/);
  assert.match(config, /forgivingHitbox/);
  assert.match(readme, /GitHub Pages/);
  assert.match(readme, /Google sign-in/);
  assert.match(readme, /https:\/\/dannysiudata\.com\/helicloud\//);
  assert.match(assetGuide, /procedural artwork/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
  assert.doesNotMatch(`${game}${config}${readme}${assetGuide}`, /\bTODO\b/);
});

test("ships three speed modes, adjustable rise sensitivity, and ten new power-up concepts", async () => {
  const [config, game, shell] = await Promise.all([
    readFile(new URL("../app/game/config.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/scenes/GameScene.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/GameShell.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(config, /slow: \{ speed: 1/);
  assert.match(config, /normal: \{ speed: 1\.32/);
  assert.match(config, /expert: \{ speed: 1\.68/);
  assert.equal((config.match(/live: true/g) ?? []).length, 3);
  assert.equal((config.match(/live: (?:true|false)/g) ?? []).length, 10);
  assert.match(game, /spawnPowerUp/);
  assert.match(game, /timeDewUntil/);
  assert.match(game, /bubbleHits/);
  assert.match(shell, /Rise sensitivity/);
  assert.match(shell, /Power-up lab/);
});

test("ships original illustrated storybook and animated homage routes", async () => {
  const [routes, shell, seasonal] = await Promise.all([
    readFile(new URL("../app/game/themedRoutes.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/GameShell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game/seasonal.ts", import.meta.url), "utf8"),
  ]);
  assert.equal((routes.match(/collection: "Storybook Legends"/g) ?? []).length, 4);
  assert.equal((routes.match(/collection: "Animated Dreamways"/g) ?? []).length, 5);
  assert.match(shell, /Attributions/);
  assert.match(shell, /route-sprite-atlas\.png/);
  assert.doesNotMatch(`${routes}${seasonal}`, /[🦇🧛🧟🎃🎆🇺🇸🎄🐰🪩]/u);
  assert.doesNotMatch(routes, /Harry Potter|Lord of the Rings|Doctor Who|Jujutsu Kaisen|Bleach|Mob Psycho/);
});

test("uses Google authentication without ChatGPT sign-in routes", async () => {
  const [shell, auth] = await Promise.all([
    readFile(new URL("../app/game/GameShell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game/googleAuth.ts", import.meta.url), "utf8"),
  ]);
  assert.match(shell, /Sign in with Gmail or Google/);
  assert.match(auth, /GoogleAuthProvider/);
  assert.doesNotMatch(`${shell}${auth}`, /signin-with-chatgpt|signout-with-chatgpt|oai-authenticated-user/);
});

test("ships faster flight, soundtrack moods, and five seasonal routes", async () => {
  const [config, shell, seasonal, music] = await Promise.all([
    readFile(new URL("../app/game/config.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/GameShell.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game/seasonal.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/game/music.ts", import.meta.url), "utf8"),
  ]);
  assert.match(config, /startSpeed: 285/);
  assert.match(config, /lift: -1450/);
  assert.match(shell, /Seasonal skyways/);
  assert.match(shell, /Gameplay soundtrack/);
  assert.equal((seasonal.match(/id: "(?:halloween|july-fourth|christmas|spring-hop|new-year)"/g) ?? []).length, 5);
  assert.match(music, /Cloud Drift/);
  assert.match(music, /Rotor Rush/);
  assert.match(music, /Moonlit Mail/);
  assert.match(music, /James Lord Pierpont \(1857\)/);
  assert.doesNotMatch(music, /Jingle Bell Rock/);
});

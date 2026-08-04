# Cloudgarden Courier asset replacement guide

The game ships with complete procedural artwork, an original illustrated themed-route atlas, and synthesized audio. Custom files are optional.

`public/assets/route-sprite-atlas.png` is the 4 × 4 transparent sprite atlas used by seasonal, Storybook Legends, Animated Dreamways, and the three new collectible power-ups. It was generated specifically for Helicloud with OpenAI image generation on August 3, 2026, background-matted locally, and contains no third-party franchise artwork.

## Artwork format

- Use original PNG or WebP art with transparent backgrounds for helicopters, pilots, cargo, plants, powers, particles, and mission portraits.
- Use 2× source resolution where practical. Helicopter sheets are described as 128 × 80 logical frames, so a crisp source sheet can use 256 × 160 pixel frames.
- Keep visual collision margins transparent. Gameplay uses a forgiving 64 × 29 logical hitbox regardless of the visible helicopter shape.
- Backgrounds should be seamless horizontal layers at a 16:9 ratio. Recommended source size is 2560 × 1440.
- Preserve the layer order: sky, distant clouds, floating islands, midground plants, foreground leaves/branches, then weather/particles.

Place files below `public/assets/custom/` and replace the matching `null` value in the manifest with a site-relative path such as `"assets/custom/pip.webp"`. The manifest is loaded before Phaser starts. Missing or failed files continue to use procedural fallbacks.

## Animation sheets

A helicopter sheet may contain the following horizontal frames: neutral, rising, falling, boosted, shielded, and damaged. Keep each frame centered on the same rotor mast. Update `frameWidth` and `frameHeight` in the manifest when the logical frame size changes.

## Audio format

Use short OGG or MP3 loops for music, ambience, and rotor audio. One-shot effects should be trimmed closely and normalized consistently. Set the corresponding manifest value to the file path. The four volume groups remain independent even when custom audio is supplied.

## Rights and attribution

Only add artwork and audio you created or are licensed to redistribute. Do not add recognizable copyrighted characters, logos, or third-party game art.

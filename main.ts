// Gobble Getaway's hand-in for make.fun's turkey-run-game-01 (Node 22, standard library only).
// The game is game/, plain static files a desktop browser plays offline. This program copies game/
// and screenshots/ to /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with the kit's vendored library, the summary the judge reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The gate's own caps: more than 4 screenshots, one over 256 KiB, or game/ over 993 entries or 48 MiB
// would be refused, so buildDossier refuses them here first.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// One line for whoever runs it by hand; the grader ignores standard output.
const shots = existsSync(join(outputDir, 'screenshots')) ? readdirSync(join(outputDir, 'screenshots')).filter((n) => !n.startsWith('.')) : [];
console.log(`Gobble Getaway handed in to ${outputDir}: game/, ${shots.length} screenshots, dossier.json (${dossier.length} bytes)`);

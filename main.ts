import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root: string = dirname(fileURLToPath(import.meta.url));
const out: string = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(out, { recursive: true });

for (const name of ['game', 'screenshots']) {
  const src: string = join(root, name);
  const dst: string = join(out, name);
  if (!existsSync(src)) throw new Error(`Missing source directory: ${src}`);
  if (resolve(src) !== resolve(dst)) {
    rmSync(dst, { recursive: true, force: true });
    mkdirSync(dst, { recursive: true });
    cpSync(src, dst, { recursive: true, force: true });
  }
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
const dossierPath: string = join(out, 'dossier.json');
writeFileSync(dossierPath, typeof dossier === 'string' || Buffer.isBuffer(dossier) ? dossier : JSON.stringify(dossier, null, 2));

console.log(`Lantern Meld packaged to ${out} (${dossierPath})`);

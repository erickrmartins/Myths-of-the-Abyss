import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entryFile = path.join(__dirname, 'main.ts');
const outFile = path.join(__dirname, '.runner-bundle.mjs');

try {
  await esbuild.build({
    entryPoints: [entryFile],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    outfile: outFile,
    logLevel: 'silent',
  });
  await import(`file:///${outFile.replace(/\\/g, '/')}`);
} finally {
  if (fs.existsSync(outFile)) {
    fs.unlinkSync(outFile);
  }
}

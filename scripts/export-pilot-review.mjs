import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = path.resolve(process.argv[2] ?? path.join(root, 'dist', 'Chilli-Padel-Pilot-Review-2026-12-16.html'));
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/pilot/main.tsx'],
  outfile: 'pilot-review.js',
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
});
const script = result.outputFiles.find(file => file.path.endsWith('.js'))?.text;
const css = result.outputFiles.find(file => file.path.endsWith('.css'))?.text;
if (!script || !css) throw new Error('The review export needs both script and styles.');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="Padel Fanatics Chilli pilot: an interactive review with fictional records, local device storage and no live connections.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Chilli Pilot · Padel Fanatics</title>
<style>html,body,#root{margin:0;min-height:100%;}body{font-family:system-ui,sans-serif;}button,input,select{font:inherit;}table{border-collapse:collapse;}button{line-height:inherit;}${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
<div id="root"></div>
<noscript>This review needs JavaScript. It contains fictional club records and has no live service connections.</noscript>
<script>${script.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>
`;
await mkdir(path.dirname(destination), { recursive: true });
await writeFile(destination, html);
process.stdout.write(`${destination}\n${Buffer.byteLength(html)} bytes · self-contained review\n`);

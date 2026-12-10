// Gera dist-demo/index.html: um arquivo só, com JS e CSS embutidos, sem servidor.
// Os dados da demonstração ficam no navegador (src/demo/api-demo.ts).
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dist-demo');
mkdirSync(out, { recursive: true });

const result = await build({
  entryPoints: [path.join(root, 'src/demo/main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: {
    '@/lib/api': path.join(root, 'src/demo/api-demo.ts'),
    'next-intl': 'use-intl',
  },
  tsconfig: path.join(root, 'tsconfig.json'),
  logLevel: 'warning',
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const cssFile = path.join(out, 'app.css');
execFileSync(
  path.join(root, 'node_modules/.bin/tailwindcss'),
  ['-i', path.join(root, 'src/app/globals.css'), '-o', cssFile, '--minify'],
  { cwd: root, stdio: 'inherit' }
);
const css = readFileSync(cssFile, 'utf8');

const html = `<!DOCTYPE html>
<html lang="pt-BR" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Solicitação de Projetos Zion</title>
<meta name="claude:search" content="Demonstração de um sistema de solicitação de projetos para o time de tecnologia de uma igreja. Líderes enviam pedidos por um formulário, a moderação aprova ou recusa por área e os aprovados viram cards num Kanban com prazos, responsáveis, histórico e comentários. Visual escuro, parecido com um painel administrativo e com um quadro estilo Trello.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>:root{--font-montserrat:'Montserrat'}</style>
<style>${css}</style>
</head>
<body class="antialiased font-sans">
<div id="root"><p style="color:#fff;font-family:sans-serif;padding:40px">Carregando...</p></div>
<script>${js}</script>
</body>
</html>`;
writeFileSync(path.join(out, 'index.html'), html);
console.log(`dist-demo/index.html (${(html.length / 1024).toFixed(0)} KB)`);

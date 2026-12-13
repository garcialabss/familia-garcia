// Vite + Vitest.
// O index.html da raiz continua a ser a única fonte da página (e continua a funcionar sozinho, com os
// scripts antigos, se o Pages voltar a publicar a partir do ramo). No build:
//  - os <script> antigos (Firebase compat do gstatic + ficheiros .js) dão lugar a um só módulo, src/main.ts;
//  - os ficheiros saem com hash em assets/, com integrity (SRI) nas tags do index.html;
//  - o sw.js é gerado a partir do da raiz, com a lista de ficheiros do build e uma versão nova a cada build;
//  - ícones, manifest e a pasta v2/ (versão antiga, ainda publicada) são copiados tal como estão.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';

const ESTATICOS = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'arranque-guarda.js'];
const SCRIPTS_ANTIGOS = /[ \t]*<script src="(https:\/\/www\.gstatic\.com\/firebasejs\/[^"]+|(config|bg|logo|icons|dinheiro|repositorios|app|editor|extras)\.js)"[^>]*><\/script>\r?\n?/g;

const ficheiros = (d: string): string[] =>
  readdirSync(d).flatMap(n => (statSync(join(d, n)).isDirectory() ? ficheiros(join(d, n)) : [join(d, n)]));
const sha = (alg: string, b: string | Uint8Array) => createHash(alg).update(b).digest();

function appDaRaiz(): Plugin {
  return {
    name: 'familia-garcia:app',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const n = html.match(SCRIPTS_ANTIGOS)?.length ?? 0;
        if (n !== 13) throw new Error(`index.html: esperava 13 scripts antigos, encontrei ${n}`);
        return html.replace(SCRIPTS_ANTIGOS, '').replace('</body>', '<script type="module" src="/src/main.ts"></script>\n</body>');
      },
    },
    generateBundle(_o, bundle) {
      // ficheiros copiados tal como estão
      for (const f of [...ESTATICOS, ...ficheiros('v2')]) this.emitFile({ type: 'asset', fileName: f.replace(/\\/g, '/'), source: readFileSync(f) });

      // SRI nas tags do index.html
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') throw new Error('sem index.html no build');
      const conteudo = (f: string) => { const c = bundle[f]; return c.type === 'chunk' ? c.code : c.source; };
      let pagina = String(html.source);
      // manifest e ícones ficam com os nomes de sempre (os caminhos dos ícones dentro do manifest são relativos)
      for (const f of Object.keys(bundle)) {
        const m = f.match(/^assets\/(icon-192|icon-512|apple-touch-icon|manifest)-[^.]+\.(png|webmanifest)$/);
        if (!m) continue;
        pagina = pagina.split('./' + f).join(`${m[1]}.${m[2]}`);
        delete bundle[f];
      }
      let comSri = 0;
      pagina = pagina.replace(/<(script|link)\b([^>]*?)\s(src|href)="\.\/(assets\/[^"]+\.(?:js|css))"([^>]*)>/g, (t, tag, a, at, f, b) => {
        if (!bundle[f]) throw new Error('SRI: não encontrei ' + f);
        comSri++;
        return `<${tag}${a} ${at}="./${f}" integrity="sha384-${sha('sha384', conteudo(f)).toString('base64')}"${b}>`;
      });
      if (!comSri) throw new Error('SRI: nenhuma tag encontrada no index.html');
      html.source = pagina;

      // service worker: lista de ficheiros e versão a partir do conteúdo do build
      const lista = ['./', 'index.html', ...Object.keys(bundle).filter(f => f.startsWith('assets/') && !f.endsWith('.map')).sort(), ...ESTATICOS];
      const versao = sha('sha256', lista.map(f => f + ':' + (bundle[f] ? sha('sha256', conteudo(f)).toString('hex') : '')).join('\n')).toString('hex').slice(0, 10);
      const sw = readFileSync('sw.js', 'utf8');
      const novo = sw.replace(/const V='[^']*';/, `const V='fg-${versao}';`).replace(/const SHELL=\[[^\]]*\];/, `const SHELL=${JSON.stringify(lista)};`);
      if (novo === sw || !novo.includes(`fg-${versao}`) || !novo.includes('const SHELL=["./"')) throw new Error('sw.js: não consegui pôr a versão e a lista de ficheiros');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: novo });
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [appDaRaiz()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      input: 'index.html',
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        // o Firebase (~90% do código) fica num ficheiro à parte: quando só a app muda, o telemóvel não o volta a descarregar
        manualChunks: (id: string) => (/node_modules[\\/](@firebase|firebase)[\\/]/.test(id) ? 'firebase' : undefined),
      },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
      exclude: ['src/domain/tipos.ts', 'src/domain/index.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 },
    },
  },
});

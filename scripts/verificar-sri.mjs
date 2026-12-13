// Confirma que cada <script>/<link> de dist/index.html tem integrity (SRI) e que o hash bate com o ficheiro.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const dir = process.argv[2] || 'dist';
const html = readFileSync(`${dir}/index.html`, 'utf8');
const tags = [...html.matchAll(/<(script|link)\b[^>]*\s(?:src|href)="\.\/(assets\/[^"]+)"[^>]*>/g)];
let erros = 0;
for (const [tag, , f] of tags) {
  const i = tag.match(/integrity="sha384-([^"]+)"/)?.[1];
  const certo = createHash('sha384').update(readFileSync(`${dir}/${f}`)).digest('base64');
  if (i !== certo) { erros++; console.error('✗ SRI errado ou em falta:', f); } else console.log('✓ SRI', f);
}
if (/gstatic\.com\/firebasejs/.test(html)) { erros++; console.error('✗ ainda há scripts do Firebase do gstatic'); }
if (!tags.length) { erros++; console.error('✗ nenhum script em assets/'); }
process.exit(erros ? 1 : 0);

// O motor em TypeScript (src/domain) tem de dar exatamente os mesmos números que a app publicada.
// Os mesmos 9 cenários de tests/calculos.mjs, a partir do plano de exemplo, comparados com tests/referencia.json
// (a referência que o teste Playwright confirma na app real).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  contexto, entradasPorOmissao, estadoVazio, fmt, indiceMes, planoBrasil, textoPrecisam, totaisMes,
  type Entradas, type Plano, type ResultadoBrasil,
} from '../../src/domain';

const ler = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const plano: Plano = ler('../plano-exemplo.json');
const ref: Record<string, unknown> = ler('../referencia.json');

// o teste Playwright corre com o relógio a 11/12/2026, sem dados guardados e sem dinheiro extra
const hoje = indiceMes(new Date(2026, 11, 11));
const ctx = contexto(plano, () => estadoVazio(), []);

// o texto como aparece no ecrã (textContent com espaços normalizados, como em calculos.mjs)
const limpa = (s: string) => s.replace(/\s+/g, ' ').trim();
const num = (s: string) => { const m = s.replace(/\./g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
function noEcra(r: ResultadoBrasil) {
  const precisam = limpa(textoPrecisam(r.precisam));
  return {
    precisam,
    precisamNum: num(precisam),
    marcos: limpa(r.marcos.map(m => (m.feito ? '✓' : '') + m.nome + m.quando).join('')),
    nota: limpa(r.nota),
    mistura: limpa(r.precisam ? r.mistura.map(([t, v]) => t + '+' + fmt(v)).join('') : 'Já chegam lá. Mantenham o plano. ✓'),
  };
}

const base: Entradas = { ...entradasPorOmissao(plano), extra: 0, rq: 630, th: false, atr: 0, meta: 10000, vm: 0, vc: 0 };
const casos: Record<string, Entradas> = {
  'base': base,
  'meta 20000': { ...base, meta: 20000 },
  'carro 3000': { ...base, vc: 3000 },
  'carro 6000': { ...base, vc: 6000 },
  'moto 2500 + carro 3000': { ...base, vm: 2500, vc: 3000 },
  'abono do Théo': { ...base, th: true },
  'ordenado real da Raquel': { ...base, rq: 770 },
  'extra 300 por mês': { ...base, extra: 300 },
  'tudo junto': { ...base, extra: 300, rq: 770, th: true, vm: 2500, vc: 3000, meta: 20000 },
};

describe('igual à referência (tests/referencia.json)', () => {
  it('tem todos os cenários da referência', () => {
    expect(Object.keys(ref).sort()).toEqual([...Object.keys(casos), 'totais do mês'].sort());
  });
  for (const [nome, e] of Object.entries(casos)) {
    it(nome, () => {
      expect(noEcra(planoBrasil(ctx, e, hoje))).toStrictEqual(ref[nome]);
    });
  }
  it('totais do mês', () => {
    // sem mês guardado para hoje, a app abre no primeiro mês do plano
    expect(totaisMes(plano.months[0], estadoVazio())).toStrictEqual(ref['totais do mês']);
  });
});

describe('regras de bom senso', () => {
  const n = (k: string) => planoBrasil(ctx, casos[k], hoje).precisam;
  it('vender o carro reduz o que falta', () => expect(n('carro 3000')).toBeLessThanOrEqual(n('base')));
  it('vender o carro mais caro não aumenta o que falta', () => expect(n('carro 6000')).toBeLessThanOrEqual(n('carro 3000')));
  it('vender a moto reduz o que falta', () => expect(n('moto 2500 + carro 3000')).toBeLessThanOrEqual(n('carro 3000')));
  it('meta maior não reduz o que falta', () => expect(n('meta 20000')).toBeGreaterThanOrEqual(n('base')));
  it('abono do Théo não aumenta o que falta', () => expect(n('abono do Théo')).toBeLessThanOrEqual(n('base')));
  it('mais extra por mês não aumenta o que falta', () => expect(n('extra 300 por mês')).toBeLessThanOrEqual(n('base')));
  it('nenhum valor negativo', () => Object.keys(casos).forEach(k => expect(n(k)).toBeGreaterThanOrEqual(0)));
});

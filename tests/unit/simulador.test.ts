// Simulador: casos que a referência não cobre (saída manual, dinheiro extra, "demasiado", marcos já feitos…).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  contexto, entradasPorOmissao, estadoVazio, infoSaida, LIMITE_POR_MES, planoBrasil, progressoBrasil,
  saldoCarro, simular, textoPrecisam, type EstadoMes, type Plano,
} from '../../src/domain';

const plano: Plano = JSON.parse(readFileSync(new URL('../plano-exemplo.json', import.meta.url), 'utf8'));
const e0 = entradasPorOmissao(plano);
const ctx = contexto(plano, () => estadoVazio());

describe('saída da empresa', () => {
  it('estimativa por omissão (sai em novembro de 2028)', () => {
    const s = infoSaida(plano, e0);
    expect(s).toMatchObject({ ex: 22, mb: 1, yrs: 3, ov: false, nos: true, lab: 'Nov 2028' });
    expect(s.prop).toBe(Math.round(plano.K.base * 11 / 12 * 3 * 0.8));
    expect(s.comp).toBe(Math.round(14 / 30 * plano.K.base * 3));
    expect(s.tot).toBe(s.prop + s.comp);
  });
  it('valor escrito à mão, sem compensação, sai em dezembro', () => {
    const s = infoSaida(plano, { ...e0, valorSaida: 1234, compensacao: false, mesesAntes: 0, anoEntrada: 0 });
    expect(s).toMatchObject({ ex: 23, ov: true, tot: 1234, comp: 0, lab: 'Dez 2028', yrs: 4 });
  });
  it('meses antes negativos contam como 0', () => {
    expect(infoSaida(plano, { ...e0, mesesAntes: -3 }).mb).toBe(0);
  });
});

describe('simulação', () => {
  it('pontos por mês e dívida a zero no fim', () => {
    const r = simular(ctx, e0, 0, plano.I.length - 1);
    expect(r.pts).toHaveLength(plano.I.length);
    expect(r.free?.[0]).toMatch(/^\w{3} \d{4}$/);
  });
  it('dinheiro extra registado entra no mês certo', () => {
    const semFundo = simular(ctx, e0, 0, 3);
    const comFundo = simular(contexto(plano, () => estadoVazio(), [{ m: 2, d: 'venda', v: 500 }, { m: 99, d: 'fora', v: 1 }]), e0, 0, 3);
    expect(semFundo.pts.slice(0, 2)).toEqual(comFundo.pts.slice(0, 2));
    expect(comFundo.pts[2][0] + comFundo.pts[2][1]).not.toBe(semFundo.pts[2][0] + semFundo.pts[2][1]);
  });
  it('mês com despesas a mais gasta a poupança e depois aumenta a dívida', () => {
    const s: EstadoMes = { i: {}, x: [{ id: 'z', t: 'c', c: 'Casa', v: 50000 }] };
    const ctxMau = contexto(plano, k => (k === plano.months[5].k ? s : estadoVazio()));
    const r = simular(ctxMau, e0, 0, 6);
    const normal = simular(ctx, e0, 0, 6);
    expect(r.pts[5][0]).toBeGreaterThan(normal.pts[5][0]);
    expect(r.pts[5][1]).toBe(0);
  });
  it('sem ficar sem ordenado não se perde o ordenado entre a saída e a ida', () => {
    const a = simular(ctx, { ...e0, mesesAntes: 6 }, 0, 23), b = simular(ctx, { ...e0, mesesAntes: 6, semOrdenado: false }, 0, 23);
    expect(b.sav).toBeGreaterThan(a.sav);
  });
  it('crédito do carro', () => {
    expect(saldoCarro(plano, 0)).toBe(plano.K.car);
    expect(saldoCarro(plano, 24)).toBe(4217.55);
    expect(saldoCarro(plano, 500)).toBe(0);
  });
});

describe('ecrã do Brasil', () => {
  it('meta impossível → "demasiado" e metas depois de 2031', () => {
    const r = planoBrasil(ctx, { ...e0, meta: 10_000_000 }, -1);
    expect(r.precisam).toBe(LIMITE_POR_MES);
    expect(textoPrecisam(r.precisam)).toBe('demasiado');
    expect(r.marcos[1].quando).toBe('depois de 2031');
    expect(r.mistura.at(-1)?.[0]).toBe('Mais horas extra');
  });
  it('sem cartões a zero até ao fim → "depois de 2031"', () => {
    const p: Plano = { ...plano, K: { ...plano.K, debt: 10_000_000 } };
    const r = planoBrasil(contexto(p, () => estadoVazio()), e0, -1);
    expect(r.marcos[0].quando).toBe('depois de 2031');
    expect(r.marcos[0].feito).toBe(false);
  });
  it('marcos já feitos quando o mês atual passou', () => {
    const r = planoBrasil(ctx, e0, 100);
    expect(r.marcos.every(m => m.feito)).toBe(true);
  });
  it('com o ordenado real e o abono a mistura não os sugere', () => {
    const r = planoBrasil(ctx, { ...e0, th: true, rq: plano.K.rqReal, meta: 30000 }, -1);
    expect(r.mistura.map(m => m[0])).not.toContain(plano.K.thTxt);
    expect(r.mistura[0][0]).toBe('Freelance de informática');
  });
});

describe('progresso do Brasil', () => {
  it('cartões pagos (até ao total), dinheiro extra e ganhos extra recebidos', () => {
    const estados: EstadoMes[] = [
      { i: {}, x: [{ id: 'a', t: 'e', v: 100, ok: true }, { id: 'b', t: 'e', v: 50 }, { id: 'c', t: 'c', v: 10, ok: true }] },
      { i: {}, x: undefined as unknown as [] },
    ];
    const r = progressoBrasil(plano, 99999, [{ m: 0, d: 'x', v: 200.5 }], estados, 10000);
    expect(r.extra).toBe(200.5);
    expect(r.feito).toBe(plano.K.debt + 200.5 + 100);
    expect(r.alvo).toBe(plano.K.debt + 10000);
    expect(r.pc).toBeCloseTo((r.feito / r.alvo) * 100, 6);
    expect(progressoBrasil(plano, 0, [], [], 0).pc).toBe(0);
  });
});

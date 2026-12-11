// Totais do mês, dívidas e regras de cada linha.
import { describe, expect, it } from 'vitest';
import {
  ALLOC, estadoVazio, hasV, pagoPorDivida, paid, resumoDividas, totaisMes, typ, val,
  type Divida, type EstadoMes, type Mes,
} from '../../src/domain';

const mes: Mes = {
  k: '2027-01',
  e: [['e1', 'Ordenado', 'A', 1000, null], ['e2', 'Abono', 'B', 100, null]],
  c: [
    ['c1', 'Casa', 'Renda', 'Casal', 500, null],
    ['c2', 'Cartões', 'Cartão', 'A', 200, null],
    ['c3', 'Dia a dia', 'Mercado', 'Casal', 300, 'nota'],
  ],
};

describe('regras de cada linha', () => {
  it('hasV / val / paid', () => {
    expect(hasV(undefined)).toBe(false);
    expect(hasV({ v: '' })).toBe(false);
    expect(hasV({ v: null })).toBe(false);
    expect(hasV({ v: 0 })).toBe(true);
    expect(val(10, { v: '12.5' })).toBe(12.5);
    expect(val(10, {})).toBe(10);
    expect(paid(10, undefined)).toBe(0);
    expect(paid(10, { ok: true })).toBe(10);
    expect(paid(10, { ok: true, v: 8 })).toBe(8);
    expect(paid(10, { ok: false, v: 3 })).toBe(3);
    expect(paid(10, { ok: false })).toBe(0);
  });
  it('typ e lançamentos antigos', () => {
    expect(typ({ id: 'a', t: 'e', v: 1 })).toBe('e');
    expect(typ({ id: 'a', t: 'c', v: 1, c: 'Entradas' })).toBe('c');
    expect(typ({ id: 'a', t: 1700000000000, v: 1, c: 'Entradas' })).toBe('e');
    expect(typ({ id: 'a', t: 1700000000000, v: 1, c: 'Casa' })).toBe('c');
  });
  it('ALLOC', () => {
    expect(['Cartões', 'Poupança', 'Casa', undefined].map(ALLOC)).toEqual([true, true, false, false]);
  });
});

describe('totais do mês', () => {
  it('mês sem nada marcado', () => {
    expect(totaisMes(mes, estadoVazio())).toStrictEqual({ E: 1100, ER: 0, C: 1000, CP: 0, n: 3, np: 1000, d: 0 });
  });
  it('pagamentos, valores reais, parciais e lançamentos extra', () => {
    const s: EstadoMes = {
      i: { e1: { ok: true, v: 1050.1 }, c1: { ok: true }, c2: { ok: false, v: 50 }, c3: { ok: true, v: 320.2 } },
      x: [
        { id: 'x1', t: 'c', v: 0.1, c: 'Dia a dia' },
        { id: 'x2', t: 'c', v: 0.2, c: 'Dia a dia', ok: true },
        { id: 'x3', t: 'c', v: 25, c: 'Poupança' },
        { id: 'x4', t: 'e', v: 19.99, ok: true },
        { id: 'x5', t: 1700000000000, v: 5, c: 'Entradas' },
      ],
    };
    const r = totaisMes(mes, s);
    // E = 1050,10 + 100 + 19,99 + 5 ; ER = 1050,10 + 19,99
    expect(r.E).toBe(1175.09);
    expect(r.ER).toBe(1070.09);
    // C = 500 + 50 + 320,20 + 0,10 + 0,20 + 25 ; CP = 500 + 50 + 320,20 + 0,20
    expect(r.C).toBe(895.5);
    expect(r.CP).toBe(870.4);
    // por pagar: c2 (parcial, 50 − 50 = 0), x1 (0,10) e x3 (25)
    expect(r.n).toBe(3);
    expect(r.np).toBe(25.1);
    // desvio: entradas +75,09 ; despesas fora de alocação: c3 +20,20, x1 0,10, x2 0,20
    expect(r.d).toBe(54.59);
  });
});

describe('dívidas', () => {
  const GRP = { c1: 'casa', c2: 'c' };
  const DEB: Divida[] = [['c', 'Cartões', 1000, 100, ''], ['casa', 'Casa', 1000, 500, ''], ['moto', 'Moto', 300, 100, '']];
  const meses: Mes[] = [mes, { ...mes, k: '2027-02' }];
  const S: Record<string, EstadoMes> = {
    '2027-01': { i: { c1: { ok: true }, c2: { ok: true, v: 150 } }, x: [{ id: 'x', t: 'c', c: 'Cartões', v: 50.5, ok: true }, { id: 'y', t: 'c', c: 'Cartões', v: 9 }] },
  };
  const estado = (k: string) => S[k] ?? estadoVazio();
  it('pago por grupo', () => {
    expect(pagoPorDivida(meses, estado, GRP)).toStrictEqual({ casa: 500, c: 200.5 });
  });
  it('resumo das dívidas', () => {
    const r = resumoDividas(DEB, pagoPorDivida(meses, estado, GRP));
    expect(r.lista.map(d => [d.id, d.falta, d.prestacoes, Math.round(d.pc)])).toEqual([['c', 799.5, 8, 20], ['casa', 500, 1, 50], ['moto', 300, 3, 0]]);
    expect(r.falta).toBe(1599.5);
    expect(r.inicio).toBe(2300);
    expect(r.pc).toBeCloseTo(30.46, 2);
    expect(resumoDividas([], {}).pc).toBe(0);
  });
});

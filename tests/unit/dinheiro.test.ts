// Dinheiro em cêntimos: os mesmos casos de tests/calculos.mjs.
import { describe, expect, it } from 'vitest';
import { arredBanc, cent, eur, eur2, fmt, fmt0, indiceMes, juroC, rotuloMes, somaC } from '../../src/domain';

describe('dinheiro em cêntimos', () => {
  it('0,10 + 0,20 = 0,30 exatos', () => {
    expect(eur(somaC([0.1, 0.2]))).toBe(0.3);
    expect(fmt(0.1 + 0.2)).toBe('0,30 €');
  });
  it('19,99 × 3 = 59,97 exatos', () => expect(eur(cent(19.99) * 3)).toBe(59.97));
  it('arredondamento bancário (metade para o par)', () => {
    expect([2.5, 3.5, -2.5, 2.4999, 2.5001].map(arredBanc)).toEqual([2, 4, -2, 2, 3]);
  });
  it('juros mensais arredondados ao cêntimo (1234,50 € a 9%/ano = 9,26 €)', () => expect(juroC(cent(1234.5), 0.09 / 12)).toBe(926));
  it('crédito do carro após 24 meses = 4217,55 € (juros ao cêntimo)', () => {
    let b = cent(6620.1);
    for (let i = 0; i < 24; i++) b = b + juroC(b, 0.09 / 12) - cent(141.39);
    expect(eur(b)).toBe(4217.55);
  });
  it('€ → cêntimos sem lixo de vírgula flutuante', () => {
    expect([12.345, 1.005, -2.675, '', 'abc', '3,5', null, undefined, -0.001].map(cent)).toEqual([1235, 101, -268, 0, 0, 0, 0, 0, 0]);
    expect(cent('12.34')).toBe(1234);
  });
  it('somaC com função e com lista vazia', () => {
    expect(somaC([{ v: '1.10' }, { v: 2.2 }], x => x.v)).toBe(330);
    expect(somaC(null)).toBe(0);
    expect(somaC(undefined)).toBe(0);
  });
  it('eur e eur2', () => {
    expect(eur(NaN)).toBe(0);
    expect(eur(-0.4)).toBe(0);
    expect(eur2('12.345')).toBe(12.35);
  });
});

describe('formato', () => {
  it('fmt', () => {
    expect(fmt(1234567.891)).toBe('1 234 567,89 €');
    expect(fmt(-5)).toBe('-5,00 €');
    expect(fmt(-0.001)).toBe('0,00 €');
    expect(fmt('abc')).toBe('0,00 €');
  });
  it('fmt0', () => {
    expect(fmt0(10000)).toBe('10 000 €');
    expect(fmt0(undefined)).toBe('0 €');
    expect(fmt0(999.6)).toBe('1 000 €');
  });
  it('meses do plano', () => {
    expect(rotuloMes(0)).toBe('Jan 2027');
    expect(rotuloMes(23)).toBe('Dez 2028');
    expect(rotuloMes(-1)).toBe('Dez 2026');
    expect(indiceMes(new Date(2026, 11, 11))).toBe(-1);
    expect(indiceMes(new Date(2028, 10, 1))).toBe(22);
  });
});

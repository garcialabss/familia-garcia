// Dinheiro em cêntimos: toda a aritmética é feita em cêntimos inteiros, para não haver
// erros de arredondamento dos números decimais (ex.: 0,1 + 0,2 = 0,30000000000000004).
// Igual a dinheiro.js (versão em uso na app publicada).
import type { Centimos, Euros } from './tipos';

/**
 * € → cêntimos inteiros (aceita números ou texto; vazio/inválido conta como 0).
 * toPrecision(15) tira o lixo da vírgula flutuante antes de arredondar (12,345 × 100 = 1234,4999… → 1235)
 * e o arredondamento é simétrico: metade para longe do zero, como se faz à mão.
 */
export function cent(v: unknown): Centimos {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  const x = +(Math.abs(n) * 100).toPrecision(15);
  return (n < 0 ? -1 : 1) * Math.round(x) || 0;
}

/** cêntimos → € (número com no máximo 2 casas). */
export const eur = (n: Centimos): Euros => (Math.round(n) || 0) / 100;

/** Soma de valores em €, feita em cêntimos; devolve cêntimos. */
export function somaC<T>(lista: readonly T[] | null | undefined, f: (x: T) => unknown = x => x): Centimos {
  let t = 0;
  for (const x of lista ?? []) t += cent(f(x));
  return t;
}

/** Arredondamento bancário (metade para o par): 2,5 → 2 ; 3,5 → 4 ; o resto como Math.round. */
export function arredBanc(x: number): number {
  const f = Math.floor(x), d = x - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

/** Juros de um período sobre um saldo em cêntimos, arredondados ao cêntimo. */
export const juroC = (saldoC: Centimos, taxa: number): Centimos => arredBanc(saldoC * taxa);

/** Valor em € normalizado a 2 casas (para guardar no mesmo formato de sempre). */
export const eur2 = (v: unknown): Euros => eur(cent(v));

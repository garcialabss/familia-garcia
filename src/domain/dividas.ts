// Dívidas: quanto já foi pago de cada grupo e quanto falta (igual a debtPaid()/dividas() em app.js).
import { cent, eur } from './dinheiro';
import { paid, typ } from './mes';
import type { Divida, EstadoMes, Euros, Mes } from './tipos';

/** Total pago por grupo de dívida, em €, somando todos os meses. */
export function pagoPorDivida(
  meses: readonly Mes[],
  estado: (k: string) => EstadoMes,
  GRP: Readonly<Record<string, string>>,
): Record<string, Euros> {
  const p: Record<string, number> = {};
  for (const m of meses) {
    const s = estado(m.k);
    for (const c of m.c) {
      const g = GRP[c[0]];
      if (g) p[g] = (p[g] ?? 0) + cent(paid(c[4], s.i[c[0]]));
    }
    for (const x of s.x) if (typ(x) === 'c' && x.c === 'Cartões' && x.ok) p.c = (p.c ?? 0) + cent(x.v);
  }
  const r: Record<string, Euros> = {};
  for (const [k, v] of Object.entries(p)) r[k] = eur(v);
  return r;
}

export interface ResumoDivida {
  id: string;
  pago: Euros;
  falta: Euros;
  /** Percentagem paga (0–100). */
  pc: number;
  /** Prestações que faltam (aproximado, arredondado para cima). */
  prestacoes: number;
}

/** Resumo de cada dívida e o total que falta, a partir do que já foi pago. */
export function resumoDividas(DEB: readonly Divida[], pago: Readonly<Record<string, Euros>>) {
  let totC = 0, allC = 0;
  const lista: ResumoDivida[] = DEB.map(d => {
    const pd = pago[d[0]] ?? 0, f = eur(Math.max(0, cent(d[2]) - cent(pd)));
    totC += cent(f);
    allC += cent(d[2]);
    return { id: d[0], pago: pd, falta: f, pc: Math.min(100, (pd / d[2]) * 100), prestacoes: Math.ceil(f / d[3]) };
  });
  const falta = eur(totC), inicio = eur(allC);
  return { lista, falta, inicio, pc: inicio ? ((inicio - falta) / inicio) * 100 : 0 };
}

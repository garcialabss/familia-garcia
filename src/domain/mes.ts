// Totais de um mês e regras de cada linha (igual a calc() em app.js).
import { cent, eur } from './dinheiro';
import type { EstadoItem, EstadoMes, Euros, Lancamento, Mes, Totais } from './tipos';

/** A linha tem um valor real registado? */
export const hasV = (x: EstadoItem | null | undefined): x is EstadoItem & { v: number | string } =>
  !!x && x.v != null && x.v !== '';

/** Valor que conta para o mês: o real, se houver, senão o previsto. */
export const val = (p: Euros, x: EstadoItem | null | undefined): Euros => (hasV(x) ? +x.v : p);

/** Valor já pago/recebido: se marcada como paga, o real ou o previsto; senão só um pagamento parcial registado. */
export const paid = (p: Euros, x: EstadoItem | null | undefined): Euros =>
  !x ? 0 : x.ok ? (hasV(x) ? +x.v : p) : hasV(x) ? +x.v : 0;

/** Categorias que são alocação (não contam como desvio do previsto). */
export const ALLOC = (c: string | undefined): boolean => c === 'Cartões' || c === 'Poupança';

/** Tipo do lançamento: ganho ('e') ou despesa ('c'). Lançamentos antigos guardavam a hora em "t". */
export const typ = (x: Lancamento): 'e' | 'c' => (x.t === 'e' || x.t === 'c' ? x.t : x.c === 'Entradas' ? 'e' : 'c');

/** Estado vazio de um mês. */
export const estadoVazio = (): EstadoMes => ({ i: {}, x: [] });

/** Totais do mês: somas em cêntimos inteiros, devolvidas em € (mesmo formato de sempre). */
export function totaisMes(m: Mes, s: EstadoMes): Totais {
  let E = 0, ER = 0, C = 0, CP = 0, EP = 0, dC = 0, n = 0, np = 0;
  for (const e of m.e) {
    const x = s.i[e[0]];
    EP += cent(e[3]);
    E += cent(val(e[3], x));
    ER += cent(paid(e[3], x));
  }
  for (const q of m.c) {
    const x = s.i[q[0]], v = cent(val(q[4], x)), p = cent(paid(q[4], x));
    C += v;
    CP += p;
    if (!ALLOC(q[1])) dC += v - cent(q[4]);
    if (!x?.ok) {
      n++;
      np += Math.max(0, v - p);
    }
  }
  for (const x of s.x) {
    const v = cent(x.v);
    if (typ(x) === 'e') {
      E += v;
      ER += x.ok ? v : 0;
    } else {
      C += v;
      CP += x.ok ? v : 0;
      if (!ALLOC(x.c)) dC += v;
      if (!x.ok) {
        n++;
        np += v;
      }
    }
  }
  return { E: eur(E), ER: eur(ER), C: eur(C), CP: eur(CP), n, np: eur(np), d: eur(E - EP - dC) };
}

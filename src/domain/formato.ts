// Formatação de valores e meses, igual à da app (app.js).
import { cent } from './dinheiro';

export const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'] as const;
export const MESL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'] as const;
/** Ano do índice 0 do plano. */
export const ANO_INICIO = 2027;

const grp = (s: string): string => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function partes(v: unknown): [sinal: string, inteiros: string, decimais: string] {
  const c = cent(v), a = Math.abs(c);
  return [c < 0 && a ? '-' : '', grp(String(Math.floor(a / 100))), String(a % 100).padStart(2, '0')];
}

/** 1234.5 → "1 234,50 €" */
export function fmt(v: unknown): string {
  const [n, i, d] = partes(v);
  return n + i + ',' + d + ' €';
}

/** 10000 → "10 000 €" (sem cêntimos) */
export const fmt0 = (v: unknown): string => grp(String(Math.round(Number(v) || 0))) + ' €';

/** Índice do mês do plano → "Dez 2028". */
export const rotuloMes = (i: number): string => MES[((i % 12) + 12) % 12] + ' ' + (ANO_INICIO + Math.floor(i / 12));

/** Índice do mês do plano para uma data (janeiro de 2027 = 0; antes disso é negativo). */
export const indiceMes = (d: Date): number => (d.getFullYear() - ANO_INICIO) * 12 + d.getMonth();

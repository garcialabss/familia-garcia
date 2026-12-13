// Tipos do plano e do estado de cada mês, tal como estão guardados no Firestore (formato de sempre).
// Os valores em € são números com no máximo 2 casas; nos cálculos usa-se sempre cêntimos inteiros.

/** Euros (número com no máximo 2 casas decimais). */
export type Euros = number;
/** Cêntimos inteiros. */
export type Centimos = number;

/** Entrada prevista do mês: [id, nome, quem, valor, nota]. */
export type Entrada = [id: string, nome: string, quem: string, valor: Euros, nota: string | null];
/** Conta prevista do mês: [id, categoria, nome, quem, valor, nota]. */
export type Conta = [id: string, categoria: string, nome: string, quem: string, valor: Euros, nota: string | null];

export interface Mes {
  /** Chave do mês, "AAAA-MM". */
  k: string;
  n?: string;
  note?: string;
  e: Entrada[];
  c: Conta[];
}

/** Estado de uma entrada ou conta prevista (pago/recebido e valor real, se diferente do previsto). */
export interface EstadoItem {
  ok?: boolean;
  v?: number | string | null;
  by?: string;
  t?: number;
}

/** Lançamento extra do mês (ganho ou despesa). Lançamentos antigos guardavam a hora em "t". */
export interface Lancamento {
  id: string;
  t?: 'e' | 'c' | number;
  n?: string;
  v: number | string;
  c?: string;
  w?: string;
  ok?: boolean;
  by?: string;
  ts?: number;
}

export interface EstadoMes {
  i: Record<string, EstadoItem>;
  x: Lancamento[];
}

/** Dívida: [grupo, nome, total no início do plano, prestação, nota]. */
export type Divida = [grupo: string, nome: string, total: Euros, prestacao: Euros, nota: string];

/** Constantes do plano (K). */
export interface Constantes {
  debt: Euros;
  rate: number;
  pay0: Euros;
  pay: Euros;
  rq: Euros;
  rqReal: Euros;
  th: Euros;
  atr: Euros;
  sal: Euros;
  sub: Euros;
  base: Euros;
  car: Euros;
  carR: number;
  carP: Euros;
  rqTxt: string;
  thTxt: string;
  [outra: string]: unknown;
}

export interface Plano {
  months: Mes[];
  /** Entradas previstas por mês do plano (índice 0 = janeiro de 2027). */
  I: Euros[];
  /** Saídas previstas por mês do plano. */
  L: Euros[];
  K: Constantes;
  GRP: Record<string, string>;
  DEB: Divida[];
  ACT?: unknown;
  who?: string[];
}

/** Dinheiro extra registado no fundo do Brasil (m = índice do mês do plano). */
export interface FundoExtra {
  m: number;
  d: string;
  v: Euros;
}

/** Totais de um mês, em €. */
export interface Totais {
  E: Euros;
  ER: Euros;
  C: Euros;
  CP: Euros;
  n: number;
  np: Euros;
  d: Euros;
}

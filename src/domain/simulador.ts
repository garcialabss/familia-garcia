// Simulador do Brasil: mês a mês, todo em cêntimos; juros mensais com arredondamento bancário (juroC).
// Igual a exitInfo(), simTo(), carBal() e brasil() em app.js, mas sem ler o ecrã: recebe os valores dos campos.
import { cent, eur, juroC, somaC } from './dinheiro';
import { fmt, fmt0, rotuloMes } from './formato';
import { totaisMes, typ } from './mes';
import type { EstadoMes, Euros, FundoExtra, Plano } from './tipos';

/** Valores dos campos do simulador (os nomes entre parênteses são os ids no ecrã). */
export interface Entradas {
  /** Extra por mês (xin). */
  extra: number;
  /** Ordenado da Raquel usado no plano (rq). */
  rq: number;
  /** Abono do Théo (th). */
  th: boolean;
  /** Retroativos do abono, recebidos no 1.º mês (atr). */
  atr: number;
  /** Meta para o Brasil (mt). */
  meta: number;
  /** Índice do mês da ida (ida). */
  ida: number;
  /** Valor de venda da moto (vm). */
  vm: number;
  /** Valor de venda do carro (vc). */
  vc: number;
  /** Meses antes da ida em que sai da empresa (em). */
  mesesAntes: number;
  /** Ano de entrada na empresa (ey). */
  anoEntrada: number;
  /** Conta com a compensação por antiguidade (eacc). */
  compensacao: boolean;
  /** Fica sem ordenado entre a saída e a ida (enos). */
  semOrdenado: boolean;
  /** Valor da saída escrito à mão, em vez da estimativa (eov); null = usar a estimativa. */
  valorSaida: number | null;
}

/** Valores por omissão dos campos, como a app os mostra ao abrir. */
export const entradasPorOmissao = (p: Plano): Entradas => ({
  extra: 0, rq: p.K.rq, th: false, atr: p.K.atr, meta: 10000, ida: 23, vm: 0, vc: 0,
  mesesAntes: 1, anoEntrada: 2024, compensacao: true, semOrdenado: true, valorSaida: null,
});

export interface InfoSaida {
  /** Índice do mês da saída. */
  ex: number;
  mb: number;
  prop: Euros;
  comp: Euros;
  yrs: number;
  tot: Euros;
  ov: boolean;
  nos: boolean;
  lab: string;
}

/** Estimativa da saída da empresa. */
export function infoSaida(p: Plano, e: Entradas): InfoSaida {
  const ida = e.ida, mb = Math.max(0, e.mesesAntes || 0), ex = ida - mb, mm = ((ex % 12) + 12) % 12 + 1;
  const yr = 2027 + Math.floor(ex / 12), base = p.K.base;
  const prop = Math.round(((base * mm) / 12) * 3 * 0.8);
  const yrs = Math.max(0, yr - (e.anoEntrada || 2024) - (mm < 12 ? 1 : 0));
  const comp = e.compensacao ? Math.round((14 / 30) * base * yrs) : 0;
  const ov = e.valorSaida != null;
  return { ex, mb, prop, comp, yrs, tot: ov ? +(e.valorSaida as number) : prop + comp, ov, nos: e.semOrdenado, lab: rotuloMes(ex) };
}

/** Dados fixos de uma simulação (o que não muda entre chamadas ao simular()). */
export interface Contexto {
  plano: Plano;
  fundo: readonly FundoExtra[];
  /** Desvio de cada mês em relação ao previsto, em cêntimos (totaisMes().d). */
  desvioC: readonly number[];
}

/** Prepara o contexto: calcula uma vez o desvio de cada mês. */
export function contexto(plano: Plano, estado: (k: string) => EstadoMes, fundo: readonly FundoExtra[] = []): Contexto {
  return { plano, fundo, desvioC: plano.months.map(m => cent(totaisMes(m, estado(m.k)).d)) };
}

export interface ResultadoSim {
  debt: Euros;
  sav: Euros;
  /** Mês em que os cartões ficam a zero: [rótulo, índice]. */
  free: [string, number] | null;
  /** Mês em que se atinge a meta: [rótulo, índice]. */
  goal: [string, number] | null;
  /** [dívida, poupança] em € no fim de cada mês. */
  pts: [Euros, Euros][];
}

const extraNoMesC = (fundo: readonly FundoExtra[], i: number) => somaC(fundo.filter(f => +f.m === i), f => f.v);

/** Simula do mês 0 até ao mês `end` com `x` € extra por mês. */
export function simular(ctx: Contexto, e: Entradas, x: number, end: number): ResultadoSim {
  const { plano: D, fundo } = ctx, K = D.K;
  let debt = cent(K.debt), sav = 0, free: ResultadoSim['free'] = null, goal: ResultadoSim['goal'] = null;
  const pts: ResultadoSim['pts'] = [], mt = cent(e.meta || 0), E = infoSaida(D, e);
  for (let i = 0; i <= end; i++) {
    let inc = cent(D.I[i]) - cent(K.rq) + cent(e.rq) + cent(x) + (e.th ? cent(K.th) : 0) + (e.th && i === 0 ? cent(e.atr) : 0)
      + extraNoMesC(fundo, i) + (i === E.ex ? cent(E.tot) : 0);
    if (E.nos && i > E.ex && i <= e.ida) inc -= cent(K.sal) + (i % 12 === 6 || i % 12 === 10 ? cent(K.sub) : 0);
    debt += juroC(debt, K.rate / 12);
    const pay = Math.min(debt, cent(i === 0 ? K.pay0 : K.pay));
    debt -= pay;
    let av = inc - cent(D.L[i]) - pay + (ctx.desvioC[i] ?? 0);
    if (av < 0) {
      const u = Math.min(sav, -av);
      sav -= u;
      av += u;
      debt -= av;
    } else {
      const y = Math.min(av, debt);
      debt -= y;
      av -= y;
      sav += av;
    }
    const lab = rotuloMes(i);
    if (debt < 100 && free == null) free = [lab, i];
    if (sav >= mt && goal == null) goal = [lab, i];
    pts.push([eur(debt), eur(sav)]);
  }
  return { debt: eur(debt), sav: eur(sav), free, goal, pts };
}

/** Saldo do crédito do carro ao fim de n meses (cêntimos, juros arredondados ao cêntimo). */
export function saldoCarro(p: Plano, n: number): Euros {
  const K = p.K, taxa = K.carR / 12;
  let b = cent(K.car);
  for (let i = 0; i < n; i++) b = b + juroC(b, taxa) - cent(K.carP);
  return eur(Math.max(0, b));
}

/** Limite a partir do qual a app mostra "demasiado". */
export const LIMITE_POR_MES = 5000;

export interface Marco {
  nome: string;
  quando: string;
  feito: boolean;
}

export interface ResultadoBrasil {
  /** Simulação até ao fim do plano, com o extra atual (gráfico e marcos). */
  sim: ResultadoSim;
  saida: InfoSaida;
  /** Rótulo do mês da ida. */
  ida: string;
  /** Saldo do crédito do carro no mês a seguir à ida. */
  creditoCarro: Euros;
  /** Venda do carro menos o crédito (pode ser negativo). */
  liquidoCarro: Euros;
  /** Poupança necessária no fim (meta menos o que a venda da moto e do carro dá). */
  objetivo: Euros;
  /** Quanto falta pôr por mês (múltiplos de 5 €); >= LIMITE_POR_MES quer dizer "demasiado". */
  precisam: Euros;
  marcos: Marco[];
  /** Frase por baixo do valor. */
  nota: string;
  /** Sugestões para chegar ao valor: [texto, €]. Vazia quando já chegam lá. */
  mistura: [string, Euros][];
}

/** Calcula tudo o que o ecrã do Brasil mostra. `hoje` é o índice do mês atual (indiceMes()). */
export function planoBrasil(ctx: Contexto, e: Entradas, hoje: number): ResultadoBrasil {
  const D = ctx.plano, K = D.K, x = e.extra, end = e.ida;
  const sim = simular(ctx, e, x, D.I.length - 1);
  const ida = rotuloMes(end), saida = infoSaida(D, e);
  const marcos: Marco[] = [
    { nome: 'Cartões a zero', quando: sim.free ? sim.free[0] : 'depois de 2031', feito: !!sim.free && sim.free[1] <= hoje },
    { nome: 'Meta Brasil (' + fmt0(e.meta) + ')', quando: sim.goal ? sim.goal[0] : 'depois de 2031', feito: !!sim.goal && sim.goal[1] <= hoje },
    { nome: 'Saída da empresa', quando: saida.lab, feito: saida.ex <= hoje },
    { nome: 'Embarque 🇧🇷', quando: ida, feito: end <= hoje },
  ];
  const vm = e.vm || 0, vc = e.vc || 0, cb = saldoCarro(D, end + 1), net = eur(cent(vc) - cent(cb));
  const objetivo = eur(Math.max(0, cent(e.meta) - cent(vm) - cent(net)));
  let need = 0;
  while (need < LIMITE_POR_MES) {
    const q = simular(ctx, e, x + need, end);
    if (q.debt < 1 && q.sav >= objetivo) break;
    need += 5;
  }
  const nota = `Durante ${end + 1} meses, além do extra que já puseram. ` + (vc
    ? net >= 0 ? `O carro deixa ${fmt(net)} depois de pagar o crédito.` : `O carro não chega para o crédito: faltam ${fmt(-net)}.`
    : `Na ida ainda faltam ~${fmt(cb)} do crédito do carro.`);
  let lf = cent(need);
  const mistura: [string, Euros][] = [];
  const add = (t: string, v: number) => {
    if (lf <= 0) return;
    const u = Math.min(lf, cent(v));
    mistura.push([t, eur(u)]);
    lf -= u;
  };
  if (!e.th) add(K.thTxt, K.th);
  if (e.rq < K.rqReal) add(K.rqTxt, eur(cent(K.rqReal) - cent(e.rq)));
  add('Freelance de informática', 200);
  add('Entregas de moto ao fim de semana', 200);
  add('Part-time ao sábado', 250);
  add('Mais horas extra', 9999);
  return { sim, saida, ida, creditoCarro: cb, liquidoCarro: net, objetivo, precisam: need, marcos, nota, mistura };
}

/** Texto do valor "quanto falta por mês", como aparece no ecrã. */
export const textoPrecisam = (need: Euros): string => (need >= LIMITE_POR_MES ? 'demasiado' : fmt(need));

export interface Progresso {
  feito: Euros;
  alvo: Euros;
  extra: Euros;
  /** Percentagem (0–100). */
  pc: number;
}

/** Anel do Brasil: cartões pagos + dinheiro extra + ganhos extra recebidos, face a dívida + meta. */
export function progressoBrasil(
  p: Plano,
  pagoCartoes: Euros,
  fundo: readonly FundoExtra[],
  estados: Iterable<EstadoMes>,
  meta: number,
): Progresso {
  const cardsC = Math.min(cent(p.K.debt), cent(pagoCartoes)), extraC = somaC(fundo, f => f.v);
  let ganhosC = 0;
  for (const s of estados) for (const q of s.x ?? []) if (typ(q) === 'e' && q.ok) ganhosC += cent(q.v);
  const feitoC = cardsC + extraC + ganhosC, alvoC = cent(p.K.debt) + cent(meta);
  return { feito: eur(feitoC), alvo: eur(alvoC), extra: eur(extraC), pc: Math.min(100, (feitoC / alvoC) * 100) };
}

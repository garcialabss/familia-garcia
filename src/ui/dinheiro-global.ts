// A app (app.js e companhia) usa as contas de dinheiro através de window.__DIN.
// No build, vêm do motor em TypeScript (src/domain), em vez de dinheiro.js.
import { arredBanc, cent, eur, eur2, juroC, somaC } from '../domain/dinheiro';

(window as unknown as { __DIN: unknown }).__DIN = Object.freeze({ cent, eur, somaC, arredBanc, juroC, eur2 });

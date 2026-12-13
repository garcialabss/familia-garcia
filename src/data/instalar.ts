// Põe o Firebase (SDK modular, com a forma do compat) em window.firebase, a não ser que já lá esteja
// um (os testes injetam o Firebase simulado antes de a app arrancar).
import { criarFirebase } from './firebase';

const w = window as unknown as { firebase?: unknown };
if (!w.firebase) w.firebase = criarFirebase();

// Dinheiro em cêntimos: toda a aritmética da app é feita em cêntimos inteiros, para não haver
// erros de arredondamento dos números decimais (ex.: 0,1 + 0,2 = 0,30000000000000004).
// O formato guardado no Firestore não muda (euros com 2 casas): converte-se ao ler e só se volta
// a euros para mostrar no ecrã ou guardar.
(function(g){
'use strict';
// € → cêntimos inteiros (aceita números ou texto; vazio/inválido conta como 0).
// toPrecision(15) tira o lixo da vírgula flutuante antes de arredondar (12,345 × 100 = 1234,4999… → 1234,5 → 1235)
// e o arredondamento é simétrico: metade para longe do zero, como se faz à mão.
const cent=v=>{const n=+v;if(!Number.isFinite(n))return 0;const x=+(Math.abs(n)*100).toPrecision(15);return (n<0?-1:1)*Math.round(x)||0};
// cêntimos → € (número com no máximo 2 casas)
const eur=n=>(Math.round(n)||0)/100;
// soma de valores em €, feita em cêntimos; devolve cêntimos
const somaC=(lista,f=x=>x)=>{let t=0;for(const x of lista||[])t+=cent(f(x));return t};
// arredondamento bancário (metade para o par): 2,5 → 2 ; 3,5 → 4 ; o resto como Math.round
function arredBanc(x){const f=Math.floor(x),d=x-f;if(Math.abs(d-0.5)<1e-9)return f%2===0?f:f+1;return Math.round(x)}
// juros de um período sobre um saldo em cêntimos, arredondados ao cêntimo (único sítio onde se arredondam juros)
const juroC=(saldoC,taxa)=>arredBanc(saldoC*taxa);
// valor em € normalizado a 2 casas (para guardar no mesmo formato de sempre)
const eur2=v=>eur(cent(v));
g.__DIN=Object.freeze({cent,eur,somaC,arredBanc,juroC,eur2});
})(typeof window!=='undefined'?window:globalThis);

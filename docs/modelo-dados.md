# Modelo de dados novo (roadmap #7)

## Porquê
Hoje o plano inteiro vive em `config/plano` como texto JSON e cada mês em `meses/{AAAA-MM}` = `{i, x}`.
Cada gravação substitui o documento inteiro: se os dois telemóveis gravam ao mesmo tempo, a última apaga a outra.
E as regras do Firestore não conseguem validar o que está dentro de um texto JSON.

## Formato novo
| Documento | Conteúdo |
|---|---|
| `config/app` | `schemaVersion` (2), `lerNovo` (interruptor), `migradoEm` |
| `plano/geral` | `I`, `L`, `GRP`, `who`, `K`, `_tipo` e as listas que dão a ordem: `meses`, `dividas`, `fases` |
| `plano/geral/meses/{AAAA-MM}` | `k`, `n`, `note`, `o`, `e:{id:{…}}`, `c:{id:{…}}`, `i:{id:{ok,v,by,t}}`, `x:{id:{…}}` |
| `dividas/{id}` | `nome`, `saldo`, `prestacao`, `nota`, `o` |
| `metas/{id}` | `fase`, `faseO`, `o`, `nome`, `ganho`, `feito` (substitui `plano/acoes`) |

Todos levam `updatedAt` (hora do servidor) e `updatedBy` (uid). As gravações são **por campo**
(`set` com `mergeFields`, ou um lote): pagar uma conta só mexe em `i.<id>` desse mês, por isso duas pessoas
a mexer ao mesmo tempo em coisas diferentes já não se apagam.

Notas de desenho:
- `plano/meses/{AAAA-MM}` não é um caminho de documento válido no Firestore (número ímpar de partes), por isso os meses ficam em `plano/geral/meses/{AAAA-MM}`.
- As listas de lançamentos (`x`) passam a mapa por id (com `_o` para manter a ordem), porque não se pode mudar um elemento de uma lista sem regravar a lista toda.
- Valores em euros com 2 casas, como hoje (a aritmética em cêntimos do #6 continua em `dinheiro.js`).
- Valores com listas dentro de listas (o Firestore não as aceita) vão como texto num campo terminado em `J`.
- Ids que deixam de existir no plano não são apagados (nada se apaga); as listas de `plano/geral` dizem quais contam.

## Código (`repositorios.js`)
- A app continua a **ler o formato antigo** e a gravá-lo como sempre.
- Em paralelo grava o formato novo (`espelharMes`, `espelharAcoes`, `espelharPlano`, e no desfazer/restaurar).
  Se for recusado (as regras atuais fecham as coleções novas), pára em silêncio até a app voltar a abrir.
- Com `config/app.lerNovo = true` a app passa a ler o plano, os meses e as ações do formato novo, convertidos para
  os mesmos objetos de sempre. Se o formato novo estiver incompleto, volta sozinha a ler o antigo.
- As funções (lembretes) continuam a ler `config/plano` e `meses/`, que continuam a ser gravados.

## Passos
1. ✅ Cópia de segurança pela app.
2. ✅ Camada de repositórios + gravação dupla (publicado, interruptor desligado).
3. ⏸ **Precisa de autorização do dono:**
   - publicar as regras de `firestore.novo.rules` na consola do Firebase (e copiá-las para `firestore.rules`);
   - correr a migração: na app aberta, consola do navegador → `await __REPO.migrar()` (simulação, só conta) e depois
     `await __REPO.migrar({simular:false})`; confirmar com `await __REPO.verificar()` → `{ok:true}`.
     A migração é idempotente: lê só o formato antigo e escreve sempre o mesmo resultado.
4. ⏸ **Precisa de autorização do dono:** ligar a leitura nova com `await __REPO.ligarLeituraNova()`
   (volta a migrar, verifica e só então põe `lerNovo=true`).

## Voltar atrás
- Leitura: `await __REPO.desligarLeituraNova()` (a app volta a ler o formato antigo, que nunca deixou de ser gravado).
- Regras: voltar a publicar o conteúdo atual de `firestore.rules`.
- Dados: as cópias semanais em `copias/` (menu → Cópias) continuam a ser feitas a partir do formato antigo.

## Testes
- `tests/modelo.mjs`: conversões sem perdas, app com as coleções recusadas, gravação dupla + migração + verificação,
  e a leitura nova a mostrar exatamente o mesmo que a antiga.
- `tests/regras-novo.test.mjs` + `tests/regras.test.mjs` com `REGRAS=firestore.novo.rules` (no emulador, GitHub Actions).

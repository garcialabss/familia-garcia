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
3. ✅ Regras publicadas na consola a 11/12/2026 (autorizado pelo dono); `firestore.rules` atualizado igual.
   Migração feita com `__REPO.migrar({simular:false})`: 58 documentos (plano geral, 24 meses, 8 dívidas, 25 metas);
   `__REPO.verificar()` → `{ok:true}`; repetir a simulação dá 0 diferenças. Cópia antes: `copias/2026-12-11-22-03`.
4. ✅ Leitura nova ligada com `__REPO.ligarLeituraNova()` (`config/app.lerNovo=true`). A app mostra exatamente o mesmo
   que a ler o formato antigo. A gravação continua dupla: o formato antigo é mantido para as funções (lembretes)
   e para poder voltar atrás.

5. ✅ (14/12/2026) Lembretes a ler o formato novo: `functions/dados.js` segue o mesmo interruptor (`config/app.lerNovo`)
   e lê `plano/geral` + `plano/geral/meses`, com o formato antigo como reserva se o novo faltar ou estiver incompleto.
   `tests/lembretes.mjs` (corre antes de cada publicação das funções) confirma que dão exatamente as mesmas mensagens.
   Cada lembrete diário regista em `avisos/_estado.formato` de que formato leu.

6. ✅ (14/12/2026, autorizado pelo dono) O aviso de movimento passou a ser `avisoMovimentoNovo`, acionado por
   `plano/geral/meses/{k}`; a função antiga `avisoMovimento` (acionada por `meses/{k}`) foi substituída no deploy.
   O documento do mês já traz o plano desse mês, por isso o aviso não precisa de ler mais nada.

Ainda por fazer (precisa de autorização do dono, depois de uns dias a confirmar que os avisos chegam):
- A app deixar de gravar o formato antigo (`config/plano`, `meses/`, `plano/acoes`). Os dados antigos ficam, só deixam
  de ser atualizados. O lembrete de reserva manual (`scripts/lembretes.mjs`) ainda lê o formato antigo: passar também.
- O deploy das funções avisou que não conseguiu limpar imagens antigas do build ("small monthly bill"); ver na consola
  (Artifact Registry) e, se o dono autorizar, pôr uma regra de limpeza automática.

## Voltar atrás
- Leitura: `await __REPO.desligarLeituraNova()` (a app volta a ler o formato antigo, que nunca deixou de ser gravado).
- Regras: voltar a publicar o conteúdo atual de `firestore.rules`.
- Dados: as cópias semanais em `copias/` (menu → Cópias) continuam a ser feitas a partir do formato antigo.

## Testes
- `tests/modelo.mjs`: conversões sem perdas, app com as coleções recusadas, gravação dupla + migração + verificação,
  e a leitura nova a mostrar exatamente o mesmo que a antiga.
- `tests/regras-novo.test.mjs` + `tests/regras.test.mjs` com `REGRAS=firestore.novo.rules` (no emulador, GitHub Actions).

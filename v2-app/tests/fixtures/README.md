# Fixtures de save da revisão 21

Estas fixtures são saída determinística do código da revisão 21
(commit `9472b9a`, merge do PR #22), não JSON escrito à mão. O gerador
monta estados por spread sobre `newGame`/`chooseStarter` da rev21, com
seed e timestamps fixos, e serializa com `serializeSave`/`exportSave`
da rev21. O envelope é exatamente o valor que iria para
`localStorage['pokeclicker_v2_save_a']`.

## Regenerar

A partir de `v2-app/`:

```bash
mkdir -p /tmp/pokeclicker-rev21-src
git -C .. archive 9472b9a v2-app/src | tar -x -C /tmp/pokeclicker-rev21-src
REV21_SRC=/tmp/pokeclicker-rev21-src/v2-app/src \
  npx tsx tests/fixtures/generate-rev21-fixtures.mjs
git diff -- tests/fixtures
```

Regenerar sem diff é a prova de proveniência. Editar uma fixture à mão
invalida o checksum FNV do envelope e os testes de contrato falham.

## Variantes

| Arquivo | Conteúdo | Risco coberto |
| --- | --- | --- |
| `save-rev21-inicio.json` | inicial escolhido, rota 1 | boot básico |
| `save-rev21-meio.json` | 3 insígnias, time/Caixa, shiny, presets, Mega Stones | preservação comum |
| `save-rev21-fim.json` | Pokédex 151, shinies, 8 insígnias, 17 Mega Stones, entre runs | coleção sagrada completa |
| `save-rev21-chefe.json` | batalha de ginásio em andamento com fila/timer | sanitize não quebra chefe |
| `save-rev21-time-vazio.json` | `team: []` com Caixa cheia | recuperação sem apagar coleção |
| `save-rev21-so-dex.json` | sem time/Caixa, Pokédex presente | recuperação pela Pokédex |
| `save-rev21-caixa-500.json` | 500 membros na Caixa, duplicatas incluídas | volume/quota/render |
| `save-rev21-export-meio.txt` | código base64 da fixture `meio` | import de código antigo |

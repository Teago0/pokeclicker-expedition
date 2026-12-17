# Contrato de save e preservação de coleção

Este documento fixa o contrato que qualquer mudança de save precisa
respeitar. Ele não muda comportamento: descreve o formato atual e as
invariantes provadas pelas fixtures da revisão 21 em
`tests/fixtures/` e por `tests/core/save-fixtures.test.ts`.

## Formato atual

- Schema atual: `3` (já era `3` na revisão 21; não há migração
  obrigatória rev21 → rev24).
- Envelope serializado: `{ schemaVersion, savedAt, checksum, state }`,
  com checksum FNV-1a sobre `JSON.stringify(state)`.
- Persistência em dois slots alternados:
  `pokeclicker_v2_save_a` e `pokeclicker_v2_save_b`. Entre slots
  válidos vence o maior `savedAt`; slot corrompido cai para o outro.
- Export/import usa o mesmo envelope em base64, com prévia antes de
  substituir o save atual.

## Invariantes

1. **Coleção sagrada:** carregar, sanitizar, migrar, exportar/importar
   ou recuperar um save nunca pode remover itens de `dexCaught`,
   `dexShiny`, `badges` ou `megaStones` que estavam no save válido.
   O conjunto carregado é sempre um superconjunto do conjunto salvo.
2. **Sem reset silencioso:** time vazio com Caixa ou Pokédex presentes
   recupera um parceiro a partir da coleção existente. Só volta à
   escolha de inicial quando não há nenhum registro de coleção.
3. **Roundtrip estável:** load → save → load preserva a coleção e não
   degrada o estado a cada ciclo.
4. **Slot corrompido não apaga o bom:** se o slot mais novo estiver
   corrompido, o carregamento usa o slot anterior válido.
5. **Código antigo importa:** um código de export gerado pela revisão
   21 continua importável, com a mesma coleção.
6. **Volume não quebra:** Caixa com centenas de membros, incluindo
   duplicatas, carrega sem perder membros nem coleção.

## Fora deste contrato (fatias seguintes)

Escrita segura em falha de quota, persistência imediata do offline de
boot, `pagehide`, import/reset sem ressurreição de slot antigo, recusa
de schema futuro e sanitize completo de campos internos são
endurecimentos planejados. Eles devem entrar em PRs próprios, usando
estas fixtures como rede de regressão, sem bump de schema enquanto a
semântica não mudar.

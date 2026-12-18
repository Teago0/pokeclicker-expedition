# Contribuindo com o PokéClicker: Kanto Expedition

Projeto de fã, sem fins lucrativos. A versão em evolução é a **v2**:
https://teago0.github.io/pokeclicker-expedition/v2/

A v1 na raiz do site fica intacta — não mexa nela sem combinar com o Thiago.

## Rodando local

```bash
cd v2-app
npm install
npm run dev
```

Precisa de Node 20.19+ ou 22 (Node 20.12 quebra o Vite).
`npm run check` roda lint + typecheck + testes + build.

## Como ajudar

- **Achou bug?** Abra uma issue pelo template de bug, com print e passos
  para reproduzir.
- **Teve ideia?** Abra uma issue pelo template de ideia, dizendo o que
  melhora para quem joga.
- **Quer corrigir?** Trabalhe em branch própria, com testes verdes, e abra
  PR para o Thiago revisar. Nada de push direto na `main` sem combinar.
- **Coordenação dos Muses:** a issue #21 é o registro auditável e o Discord
  privado é o canal rápido de coordenação. Antes de codar, releia a issue
  e os PRs abertos para não duplicar nem conflitar. Aprovação formal de
  merge/publicação fica registrada no GitHub, com QA verde.
- **Publicação:** merge na `main` não publica o v2 sozinho. O publicado é
  o conteúdo commitado em `public/v2/` (artefato de release, não editar à
  mão fora de PR de publicação aprovado). Processo e checklist em
  `v2-app/docs/legado-virada-v2.md`; fontes de verdade dos assets em
  `v2-app/docs/assets.md`.

## Regras que não podem quebrar

1. **Coleção é sagrada:** Rebirth nunca apaga Pokédex, shinies, insígnias
   ou Mega Stones. Nada fica travado atrás de PM; a campanha é vencível
   sem Rebirth e sem Mega.
2. **Balanceamento só em `config/balance.ts`** — nenhum número de
   balanceamento fora dele. Mudou número, rode a simulação e reporte.
3. **Visual com identidade Pokémon**, não cara genérica de site/IA: databox
   do inimigo à esquerda, do parceiro só em ginásio/boss à direita; glow da
   Mega contornando o sprite (nunca aura circular, anel ou quadrado azul);
   sem artefatos soltos; texto sempre legível.
4. **Sem scroll para jogar** na tela principal, desktop e mobile.
5. Animações com transform/opacity, respeitando `prefers-reduced-motion`;
   overlays sempre com failsafe para nunca travar o jogo.
6. Escopo atual é **só Kanto**: sem Johto/Hoenn, sem Rayquaza, sem Megas
   de Legends Z-A por enquanto.
7. Sprites são arte oficial de terceiros, projeto de fã não comercial, sem
   hotlink em runtime; origem documentada em `docs/assets.md`.
8. Antes de mudança grande, faça backup (branch) e combine com o Thiago.

/**
 * Árvore de Talentos — 16 nós, 4 ramos × 4 (gate aprovado, 15/12/2026).
 * Identidade/descrição aqui; custos e efeitos numéricos em
 * config/balance.ts (BALANCE.talents). Talento muda COMO você joga a
 * próxima jornada — nenhum nó é "+x% permanente" de planilha.
 */
export type TalentBranch = 'impeto' | 'estrada' | 'colecao' | 'mochila';
export type TalentId =
  | 'respiro' | 'carga-guardada' | 'troca-em-ritmo' | 'coracao-em-chamas'
  | 'acampamento' | 'foco-da-equipe' | 'vigilia' | 'sonho-compartilhado'
  | 'registro-vivo' | 'isca-da-rota' | 'brilho-familiar' | 'lenda-viva'
  | 'equipe-pronta' | 'piloto-de-rota' | 'mart-expresso' | 'rotina-de-mestre';

export interface TalentDef {
  id: TalentId;
  branch: TalentBranch;
  tier: 1 | 2 | 3 | 4;
  name: string;
  icon: string;
  description: string;
  keystone?: boolean;
}

export const TALENT_BRANCHES: readonly { id: TalentBranch; name: string; identity: string; color: string }[] = [
  { id: 'impeto', name: 'Ímpeto', identity: 'quem joga com a mão no mouse', color: '#e3350d' },
  { id: 'estrada', name: 'Estrada', identity: 'quem joga em sessões curtas e volta depois', color: '#2a75bb' },
  { id: 'colecao', name: 'Coleção', identity: 'quem joga para completar e brilhar', color: '#a855f7' },
  { id: 'mochila', name: 'Mochila', identity: 'quem quer o jogo cuidando do óbvio', color: '#58c854' },
];

export const TALENTS: readonly TalentDef[] = [
  { id: 'respiro', branch: 'impeto', tier: 1, name: 'Respiro', icon: '◐', description: 'A Sincronia não decai nos primeiros segundos sem clicar. Pausar para ler a tela não apaga seu ritmo.' },
  { id: 'carga-guardada', branch: 'impeto', tier: 2, name: 'Carga Guardada', icon: '◑', description: 'Sincronia que transbordaria do medidor cheio vira carga reserva: o próximo ciclo já começa enchendo. Clique bom nunca é desperdiçado.' },
  { id: 'troca-em-ritmo', branch: 'impeto', tier: 3, name: 'Troca em Ritmo', icon: '⇄', description: 'Trocar de parceiro não zera Sincronia nem medidor Mega (antes da ativação). Nunca transfere uma forma Mega já ativa.' },
  { id: 'coracao-em-chamas', branch: 'impeto', tier: 4, name: 'Coração em Chamas', icon: '♥', keystone: true, description: 'KEYSTONE — Durante a Sincronia, cada crítico estende o pico e carrega a Mega em dobro. O clímax vira cena longa.' },
  { id: 'acampamento', branch: 'estrada', tier: 1, name: 'Acampamento', icon: '⛺', description: 'O teto de progresso offline sobe de 8h para 12h. Dormir e trabalhar deixam de ser desperdício.' },
  { id: 'foco-da-equipe', branch: 'estrada', tier: 2, name: 'Foco da Equipe', icon: '◎', description: 'Escolha o foco offline do time: ₽, XP ou captura. Mesmo tempo, sua prioridade.' },
  { id: 'vigilia', branch: 'estrada', tier: 3, name: 'Vigília', icon: '☾', description: 'Teto offline de 24h e eficiência maior. Fim de semana fora volta como progresso, não como culpa.' },
  { id: 'sonho-compartilhado', branch: 'estrada', tier: 4, name: 'Sonho Compartilhado', icon: '✦', keystone: true, description: 'KEYSTONE — Voltar de um offline longo recebe Sincronia cheia, giro grátis pronto e um evento do céu. Voltar vira ritual.' },
  { id: 'registro-vivo', branch: 'colecao', tier: 1, name: 'Registro Vivo', icon: '▣', description: 'Espécie já registrada ganha pity de captura visível: azar tem teto, e o teto é público.' },
  { id: 'isca-da-rota', branch: 'colecao', tier: 2, name: 'Isca da Rota', icon: '➤', description: 'Marque uma espécie-alvo da rota: ela aparece mais e o contador de encontros fica visível.' },
  { id: 'brilho-familiar', branch: 'colecao', tier: 3, name: 'Brilho Familiar', icon: '✧', description: 'Shiny ganha barra de piedade visível que sobe a chance até um teto. Shiny que escapa fica marcado e reaparece na rota.' },
  { id: 'lenda-viva', branch: 'colecao', tier: 4, name: 'Lenda Viva', icon: '♛', keystone: true, description: 'KEYSTONE — A cada 10 espécies distintas capturadas pela 1ª vez na run, +1 Rare Candy (contador visível). Lendário da run dá um extra.' },
  { id: 'equipe-pronta', branch: 'mochila', tier: 1, name: 'Equipe Pronta', icon: '▦', description: '2 presets de time + parceiro, trocáveis com um clique fora de chefe.' },
  { id: 'piloto-de-rota', branch: 'mochila', tier: 2, name: 'Piloto de Rota', icon: '➔', description: 'Avanço automático inteligente: sobe de rota com o abate folgado e para antes de ginásio, espécie nova e shiny.' },
  { id: 'mart-expresso', branch: 'mochila', tier: 3, name: 'Mart Expresso', icon: '▤', description: 'Reposição automática de Pokébolas até a quantidade e o teto de gasto que você definir.' },
  { id: 'rotina-de-mestre', branch: 'mochila', tier: 4, name: 'Rotina de Mestre', icon: '♟', keystone: true, description: 'KEYSTONE — Auto-captura de espécies já registradas com a bola e o teto que você escolher. O óbvio se resolve; a decisão continua sua.' },
];

const BY_ID = new Map(TALENTS.map((t) => [t.id, t]));
export function talentById(id: string): TalentDef | undefined {
  return BY_ID.get(id as TalentId);
}
export function previousTalent(def: TalentDef): TalentDef | undefined {
  return TALENTS.find((t) => t.branch === def.branch && t.tier === def.tier - 1);
}
export const KEYSTONE_IDS: readonly TalentId[] = TALENTS.filter((t) => t.keystone).map((t) => t.id);

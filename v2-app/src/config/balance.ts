/**
 * Balanceamento — TODOS os números do jogo moram aqui (Fase 0 §6).
 * Nenhum número mágico em componente ou no core: mudar balanceamento =
 * mudar este arquivo + rodar o simulador (`npm run sim`) e os testes.
 *
 * AJUSTE APROVADO PELO THIAGO (15/12/2026): SEM escada de ajudantes/
 * instalações. Não existe renda passiva comprável nem segundo time.
 * A economia fecha com: batalha (clique + DPS do time capturado),
 * captura, ginásios, roleta (grátis + extras em ₽) e ovos como recompensa.
 * ₽ é gasto em: time (slots), itens (bolas, pedras, boosters) e poucas
 * melhorias com efeito visual no mapa.
 */
export const BALANCE = {
  /** Passo fixo da lógica (ms). Render é rAF; lógica é 10 Hz. */
  tickMs: 100,
  /** Cadência do hold-to-attack: mouse = teclado (regra do core). */
  holdAttackMs: 240,

  enemy: {
    /** hp = baseHp * hpGrowth^(etapa-1) * (1 + streakBonus * sequência) */
    baseHp: 14,
    hpGrowth: 1.32,
    streakBonus: 0.02,
    /** KOs para limpar uma rota e desbloquear a próxima etapa. */
    kosToAdvance: 80,
    /** Chefe: HP total do time = enemyHp(etapa) * multiplicador, timer é a pressão. */
    gymHpMultiplier: 7,
    eliteHpMultiplier: 7,
    championHpMultiplier: 7.5,
    gymTimerSeconds: 30,
    eliteTimerSeconds: 35,
    championTimerSeconds: 40,
    /**
     * Dano do chefe no parceiro (tempero, não pressão principal):
     * dps = bossDamageBase * bossDamageGrowth^(etapa-1). Calibrado para o
     * timer estourar antes do parceiro cair quando o nível acompanha a rota.
     */
    bossDamageBase: 1.6,
    bossDamageGrowth: 1.08,
  },

  reward: {
    /** ₽ por KO = max(minMoney, moneyPerHp * hp). Renda acompanha poder. */
    moneyPerHp: 0.24,
    minMoney: 3,
    /** XP por KO = max(1, xpPerHp * hp); parceiro recebe tudo, time uma fração. */
    xpPerHp: 0.07,
    teamXpShare: 0.6,
    /** Bônus de captura: fração do ₽ do KO; espécie nova paga um extra por etapa. */
    captureMoneyFraction: 0.5,
    newSpeciesBonusPerStage: 20,
    /** Prêmio de ginásio/Liga = moneyReward(enemyHp) * multiplicador. */
    gymPrizeMultiplier: 14,
    elitePrizeMultiplier: 18,
    championPrizeMultiplier: 30,
    /**
     * Revanche (já vencido) paga esta fração do prêmio. Fase 5: 0,25 fazia
     * a revanche do Campeão render 2,00× ₽/min da melhor rota (farm óbvio
     * na varredura do bot); 0,15 mantém ~1,3–1,6× — recompensa, não atalho.
     */
    rematchPrizeFraction: 0.15,
  },

  click: {
    baseDamage: 1,
    /** Upgrade de clique: custo = upgradeBaseCost * upgradeCostGrowth^nível, +1 dano. */
    upgradeBaseCost: 120,
    upgradeCostGrowth: 1.26,
    /** Níveis-marco do clique: cada um multiplica o dano (rev29 fatia 1: ×1,6, não dobra). */
    milestoneLevels: [10, 25, 50, 100] as readonly number[],
    milestoneMultiplier: 1.6,
    critChance: 0.05,
    critMultiplier: 3,
    /**
     * Vantagem de tipo do parceiro contra o inimigo (fatia 2, tipos
     * suavizados): super ×1,6 recompensa cobertura; fraco ×0,6 pune de
     * forma legível, sem parede. Vale para clique e time.
     */
    superEffectiveMultiplier: 1.6,
    notVeryEffectiveMultiplier: 0.6,
  },

  team: {
    /** Slots do time: 2 iniciais, até 6. Custo em ₽ por slot (índice = slot-1). */
    maxSlots: 6,
    slotCosts: [0, 0, 400, 2_500, 18_000, 90_000] as readonly number[],
    /**
     * DPS de um membro = power * dpsPerPower * levelGrowth^(nível-1).
     * Sem ajudantes: é daqui que vem o idle. Shiny bate mais forte.
     */
    dpsPerPower: 0.18,
    levelGrowth: 1.09,
    shinyDpsMultiplier: 1.5,
    maxLevel: 100,
  },

  partner: {
    /** XP para o próximo nível = xpBase * xpGrowth^(nível-1). */
    xpBase: 18,
    xpGrowth: 1.24,
    /** Dano de clique escala com nível e poder da espécie do parceiro. */
    damagePerLevel: 0.035,
    powerFactorBase: 0.85,
    powerFactorDivisor: 60,
    /** HP do parceiro em batalha de chefe (placa só aparece aí, à direita). */
    hpBase: 60,
    hpPerLevel: 14,
    hpPerPower: 2,
  },

  capture: {
    /** Chance = captureChance da espécie * multiplicador da bola, com teto. */
    maxChance: 0.95,
    shinyChance: 1 / 512,
    /** Bolas iniciais na mochila. */
    startingBalls: 15,
    /** Nível do capturado = nível da etapa - isto (mínimo 1). */
    capturedLevelOffset: 3,
  },

  /** Preços (₽) e multiplicadores de captura das bolas. Master não é vendida. */
  balls: {
    'poke-ball': { price: 30, multiplier: 1 },
    'great-ball': { price: 120, multiplier: 1.8 },
    'ultra-ball': { price: 350, multiplier: 4 },
    'master-ball': { price: 0, multiplier: Number.POSITIVE_INFINITY },
  } as Record<string, { price: number; multiplier: number }>,

  /** Preços base dos itens (₽). Candy/ovo encarecem com o total já comprado. */
  items: {
    'fire-stone': 800,
    'water-stone': 800,
    'thunder-stone': 800,
    'leaf-stone': 800,
    'moon-stone': 800,
    'link-cable': 1_000,
    'rare-candy': 500,
    'lucky-egg': 600,
    'oran-berry': 150,
    'sacred-ash': 900,
    egg: 1_500,
  } as Record<string, number>,
  candyPriceGrowth: 1.07,
  eggPriceGrowth: 1.05,

  /** Buffs temporários: repetidos SOMAM duração (multiplicador é o maior). */
  buffs: {
    xAttack: { multiplier: 2, seconds: 45 },
    luckyEgg: { multiplier: 2, seconds: 300 },
    rouletteDamage: { multiplier: 3, seconds: 30 },
    rouletteMoney: { multiplier: 2, seconds: 60 },
    rouletteShiny: { multiplier: 8, seconds: 60 },
  },

  /**
   * Grupos de multiplicadores com teto (rev29 fatia 1, ideia adaptada do
   * PokéTide): dentro do grupo os bônus competem; nenhum grupo estoura o
   * teto. Cartas são fatia futura — os tetos já moram aqui.
   */
  groups: {
    synchronyCap: 2.0,
    buffCap: 3.0,
    /** Clamp do grupo Tipo (fatia 2): [mínimo, máximo] do multiplicador. */
    typeCap: [0.3, 2.4] as readonly [number, number],
    cardClickCap: 0.60,
    cardTeamCap: 0.80,
    cardMoneyCap: 0.50,
  },

  /** X-Attack: preço dinâmico em KOs de renda da etapa de referência. */
  itemsDynamic: {
    xAttackPriceKills: 8,
  },

  eggs: {
    /** Passos para chocar: clique e KO contam (incubação jogando). */
    stepsNeeded: 300,
    stepsPerClick: 1,
    stepsPerKo: 5,
    maxIncubating: 3,
  },

  roulette: {
    /** Giro grátis com cooldown; extras pagos em ₽ com custo crescente. */
    freeCooldownSeconds: 120,
    /**
     * Custo do giro extra em "KOs de renda" da etapa atual: acompanha a
     * economia em qualquer ponto da campanha. Dentro do dia, cada giro
     * extra encarece o próximo (anti-farm); lote até 100.
     */
    // Reteste 16/12: custo 4 fazia o EV só em ₽ valer ~2,12× o giro.
    // 12 KOs de renda + crescimento 3% mantém prêmio/item atraente sem
    // transformar giro pago em farm de caixa; giro grátis segue tempero.
    extraCostKills: 12,
    extraCostGrowth: 1.03,
    /**
     * Auditoria 16/12: custo/prêmio em ₽ precificados pela PROGRESSÃO
     * (maior etapa liberada ou piso por insígnias permanentes), nunca
     * pela rota atual — voltar à Rota 1 não barateia o giro pago nem
     * transforma a roleta em farm de itens planos (candy/ovo/Master).
     * Índice = nº de insígnias; valor = etapa de referência do custo.
     */
    badgeCostStage: [1, 4, 6, 8, 10, 12, 14, 17, 20] as readonly number[],
    maxBatch: 100,
    /** Prêmio em ₽ = moneyReward(enemyHp(etapa)) * isto (jackpot multiplica). */
    moneyPrizeKills: 25,
    moneyJackpotMultiplier: 3,
    /**
     * Tabela de prêmios (peso = %). SEM Rayquaza Shiny, sem Mega Stone,
     * sem lendário (decisão do Thiago): tempero, não economia paralela.
     */
    prizes: [
      { id: 'money', label: 'Chuva de ₽', weight: 22 },
      { id: 'damage', label: 'Frenesi 3× dano (30s)', weight: 16 },
      { id: 'money-buff', label: 'Amuleto 2× ₽ (60s)', weight: 12 },
      { id: 'balls', label: 'Great Balls ×5', weight: 12 },
      { id: 'candy', label: 'Rare Candies ×2', weight: 10 },
      { id: 'egg', label: 'Ovo Pokémon', weight: 8 },
      { id: 'shiny', label: 'Sorte Shiny 8× (60s)', weight: 8 },
      { id: 'x-attack', label: 'X-Attack ×2', weight: 6 },
      { id: 'money-jackpot', label: 'Super Bônus ₽ (3×)', weight: 4 },
      { id: 'master-ball', label: 'Master Ball', weight: 2 },
    ] as readonly { id: string; label: string; weight: number }[],
  },

  /** Melhorias do mapa: poucas, visuais, com efeito legível. Preço em ₽. */
  improvements: {
    'centro-pokemon': { price: 5_000, partnerHpBonus: 0.5 },
    pokemart: { price: 8_000, shopDiscount: 0.15 },
    bicicleta: { price: 12_000, eggStepMultiplier: 2 },
    'moeda-amuleto': { price: 25_000, moneyBonus: 0.2 },
  } as Record<string, { price: number; partnerHpBonus?: number; shopDiscount?: number; eggStepMultiplier?: number; moneyBonus?: number }>,

  /** Recompensa ao limpar pela 1ª vez uma etapa-marco (evento leve). */
  eventRewards: {
    'mt-moon': { itemId: 'moon-stone', qty: 1, text: 'Você achou uma Pedra da Lua no Mt. Moon!' },
    'ponte-nugget': { moneyKills: 20, text: 'Na Ponte Nugget, um treinador te deu uma pepita de ouro!' },
    'ss-anne': { itemId: 'x-attack', qty: 2, text: 'O capitão do S.S. Anne te deu X-Attacks!' },
    'torre-pokemon': { itemId: 'moon-stone', qty: 1, text: 'Um espírito da Torre Pokémon deixou uma Pedra da Lua.' },
    'esconderijo-rocket': { moneyKills: 30, text: 'Você desbaratou o Esconderijo Rocket e achou ₽ escondidos!' },
    'zona-safari': { itemId: 'great-ball', qty: 10, text: 'O guarda da Zona do Safari te deu Great Balls!' },
    'silph-co': { itemId: 'master-ball', qty: 1, text: 'O presidente da Silph Co. te deu uma Master Ball!' },
    'mansao-pokemon': { itemId: 'egg', qty: 1, text: 'Na Mansão Pokémon havia um Ovo esquecido no laboratório.' },
  } as Record<string, { itemId?: string; qty?: number; moneyKills?: number; text: string }>,

  /** Desbloqueio gradual (onboarding por revelação, sem parede de texto). */
  unlocks: {
    // Loja aberta desde a Rota 1: com 15 bolas iniciais e 80 KOs para
    // limpar a rota, travar o PokéMart deixava a captura impossível no
    // começo (teste 16/12/2026). Comprar bola é a válvula da coleção.
    shopStage: 1,
    rouletteStage: 4,
    journeyStage: 2,
  },

  offline: {
    efficiency: 0.3,
    capHours: 8,
    /** Tetos maiores vêm de talentos de prestígio (QoL horizontal, Fase 3). */
    prestigeCapHours: [12, 24] as readonly number[],
    /** Capturas offline têm teto por retorno. */
    maxCaptures: 12,
  },

  prestige: {
    /**
     * PM = floor(pmScale * sqrt(₽VitalícioDaRun / pmMoneyDivisor)) + pmPerBadge * insígniasDaRun.
     * Rebirth é aceleração opcional pós-campanha: a campanha é calibrada SEM
     * prestígio (bot "casual sem Rebirth zera a Liga" nos testes).
     */
    pmScale: 6,
    pmMoneyDivisor: 1_000_000,
    pmPerBadge: 2,
    /**
     * Gatilho: SÓ após vencer a Liga (pós-campanha, decisão do Thiago
     * 15/12/2026). Rebirth nunca é ferramenta para passar de ginásio.
     * Âncora: a primeira renascença é sempre de run completa e rende
     * ~20–28 PM (8 insígnias × 2 + parcela do ₽ vitalício da run).
     */
    unlock: 'league' as const,
  },


  /**
   * Sincronia: o medidor único que fundiu COMBO+FEVER (Fase 0 §1.2).
   * Enche clicando, ativa sozinho no topo por uma janela curta.
   */
  synchrony: {
    gainPerClick: 1.0,
    decayPerSecond: 2.5,
    /** Sem Respiro, a decadência começa após este silêncio; com, 3 s (doc). */
    decayDelayMs: 1000,
    respiroDelayMs: 3000,
    activeSeconds: 10,
    damageMultiplier: 2.0,
    moneyMultiplier: 1.8,
    /** Carga Guardada: reserva que já nasce enchendo o próximo ciclo. */
    cargaReserveBonus: 40,
    /** Coração em Chamas: extensão por crítico e teto por ativação. */
    critExtensionSeconds: 0.5,
    critExtensionCapSeconds: 5,
  },

  /** Mega Evolução: medidor por clique, janela curta, 1 por batalha. */
  mega: {
    gainPerClick: 5,
    gainPerKo: 5,
    durationSeconds: 30,
    /** Multiplicador de dano da forma Mega por pedra. */
    damageMultByStone: {
      beedrillite: 5.1, pidgeotite: 5.1, venusaurite: 4.8,
      'charizardite-x': 5.4, 'charizardite-y': 5.4, blastoisinite: 7.5,
      gyaradosite: 6.0, gengarite: 5.9, kangaskhanite: 5.9, pinsirite: 6.0,
      slowbronite: 5.4, steelixite: 6.2, scizorite: 6.3, alakazite: 5.7,
      aerodactylite: 6.0, 'mewtwonite-y': 7.5, 'mewtwonite-x': 7.5,
    } as Record<string, number>,
    /** Desafio de pedra: HP total = enemyHp(etapa) × isto, timer próprio. */
    challengeHpMultiplier: 5,
    challengeTimerSeconds: 45,
    /** Vitrine de Celadon: ~45–60 min de renda da rota (âncora do doc). */
    celadonStonePrice: 350_000,
    celadonBadgesNeeded: 7,
    /** Pity do Kangaskhan no Safari: encontros até ele aparecer garantido. */
    kangaskhanPityEncounters: 25,
  },

  /** Talentos: custo por tier (2→3→4→6, ramo 15, árvore 60) e efeitos. */
  talents: {
    costByTier: [0, 2, 3, 4, 6] as readonly number[],
    offlineCapAcampamentoHours: 12,
    offlineCapVigiliaHours: 24,
    offlineEfficiencyVigilia: 0.75,
    offlineFocusMultiplier: 1.6,
    sonhoOfflineHours: 4,
    sonhoBuffSeconds: 120,
    sonhoBuffMultiplier: 2,
    /** Registro Vivo: derrotas sem capturar até a garantia, por raridade. */
    capturePityCommon: 12,
    capturePityRare: 25,
    capturePityRareChanceBelow: 0.1,
    iscaWeightMultiplier: 4,
    /** Brilho Familiar: derrotas até o teto e multiplicador máximo. */
    shinyPityCapDefeats: 300,
    shinyPityMaxMultiplier: 4,
    shinyEscapeReturnEncounters: 12,
    lendaSpeciesPerCandy: 10,
    lendaLegendaryBonusCandies: 1,
    presetsCount: 2,
    /** Piloto: avança quando o TTK estimado cai abaixo disto (segundos). */
    pilotoMaxTtkSeconds: 1.6,
    pilotoMinStageKos: 12,
    martDefaultTarget: 25,
    martDefaultSpendCap: 5_000,
    /** Mart Expresso nunca drena o caixa abaixo desta reserva. */
    martReserveMoney: 2_500,
    autoCaptureDefaultSpendCap: 20_000,
  },

  /** Alvos de ritmo verificados pelo simulador (Fase 0 §6). */
  targets: {
    /** TTK de inimigo comum ao entrar na rota com poder típico (segundos). */
    ttkOnRouteEntry: [2.5, 4] as readonly [number, number],
    /** Fração do timer do ginásio usada no poder "esperado". */
    gymTimerUsage: [0.7, 0.85] as readonly [number, number],
    /** Nenhuma zona morta maior que isto sem compra acessível (segundos). */
    maxDeadZoneSeconds: 90,
  },
} as const;

/** HP do inimigo comum da etapa (1-indexada) dada a sequência de KOs nela. */
export function enemyHp(stage: number, streak = 0): number {
  const { baseHp, hpGrowth, streakBonus } = BALANCE.enemy;
  return baseHp * hpGrowth ** (stage - 1) * (1 + streakBonus * streak);
}

/** HP total do time de um chefe (ginásio/Elite/campeão) da etapa. */
export function bossTotalHp(stage: number, kind: 'gym' | 'elite' | 'champion'): number {
  const mult =
    kind === 'gym'
      ? BALANCE.enemy.gymHpMultiplier
      : kind === 'elite'
        ? BALANCE.enemy.eliteHpMultiplier
        : BALANCE.enemy.championHpMultiplier;
  return enemyHp(stage) * mult;
}

/** HP de cada Pokémon do chefe: os últimos são mais fortes que os primeiros. */
export function bossMemberHp(stage: number, kind: 'gym' | 'elite' | 'champion', teamSize: number): number[] {
  const total = bossTotalHp(stage, kind);
  const weights = Array.from({ length: teamSize }, (_, i) =>
    teamSize === 1 ? 1 : 0.75 + (0.5 * i) / (teamSize - 1),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (total * w) / sum);
}

export function bossTimerMs(kind: 'gym' | 'elite' | 'champion'): number {
  const seconds =
    kind === 'gym'
      ? BALANCE.enemy.gymTimerSeconds
      : kind === 'elite'
        ? BALANCE.enemy.eliteTimerSeconds
        : BALANCE.enemy.championTimerSeconds;
  return seconds * 1000;
}

/** Dano por segundo que o chefe causa no parceiro (tempero). */
export function bossDamagePerSecond(stage: number): number {
  return BALANCE.enemy.bossDamageBase * BALANCE.enemy.bossDamageGrowth ** (stage - 1);
}

/** ₽ ganhos ao derrotar um inimigo com este HP. */
export function moneyReward(hp: number): number {
  return Math.max(BALANCE.reward.minMoney, BALANCE.reward.moneyPerHp * hp);
}

/** XP ganhos ao derrotar um inimigo com este HP. */
export function xpReward(hp: number): number {
  return Math.max(1, BALANCE.reward.xpPerHp * hp);
}

/** Custo do próximo upgrade de clique dado o nível atual de upgrades. */
export function clickUpgradeCost(level: number): number {
  return Math.ceil(BALANCE.click.upgradeBaseCost * BALANCE.click.upgradeCostGrowth ** level);
}

/** Dano de clique bruto (antes de tipo/crítico/buffs). */
export function clickDamage(upgradeLevel: number, partnerLevel: number, partnerPower = 10): number {
  const milestones = BALANCE.click.milestoneLevels.filter((m) => upgradeLevel >= m).length;
  const base = BALANCE.click.baseDamage + upgradeLevel;
  const levelFactor = 1 + BALANCE.partner.damagePerLevel * (partnerLevel - 1);
  const powerFactor = BALANCE.partner.powerFactorBase + partnerPower / BALANCE.partner.powerFactorDivisor;
  return base * BALANCE.click.milestoneMultiplier ** milestones * levelFactor * powerFactor;
}

/** DPS passivo de um membro do time (antes de tipo/buffs). */
export function memberDps(power: number, level: number, shiny = false): number {
  const base = power * BALANCE.team.dpsPerPower * BALANCE.team.levelGrowth ** (level - 1);
  return shiny ? base * BALANCE.team.shinyDpsMultiplier : base;
}

/** HP máximo do parceiro em batalha de chefe. */
export function partnerMaxHp(level: number, power: number, improvementBonus = 0): number {
  const base = BALANCE.partner.hpBase + BALANCE.partner.hpPerLevel * level + BALANCE.partner.hpPerPower * power;
  return Math.round(base * (1 + improvementBonus));
}

/** XP necessários para sair deste nível. */
export function xpForNextLevel(level: number): number {
  return Math.round(BALANCE.partner.xpBase * BALANCE.partner.xpGrowth ** (level - 1));
}

/** Preço de um item na loja, já com desconto de melhoria e escala de candy/ovo. */
export function itemPrice(
  itemId: string,
  opts: { candiesBought?: number; eggsBought?: number; shopDiscount?: number; referenceStage?: number } = {},
): number {
  const ball = BALANCE.balls[itemId];
  let price = ball ? ball.price : (BALANCE.items[itemId] ?? 0);
  if (itemId === 'x-attack') {
    price = BALANCE.itemsDynamic.xAttackPriceKills * moneyReward(enemyHp(opts.referenceStage ?? 1));
  }
  if (itemId === 'rare-candy') price *= BALANCE.candyPriceGrowth ** (opts.candiesBought ?? 0);
  if (itemId === 'egg') price *= BALANCE.eggPriceGrowth ** (opts.eggsBought ?? 0);
  price *= 1 - (opts.shopDiscount ?? 0);
  return Math.ceil(price);
}

/** Custo total de um lote de giros extras da roleta (1..100), já pagos no início. */
export function rouletteBatchCost(spins: number, extrasAlreadyToday = 0, stage = 1): number {
  const n = Math.max(0, Math.min(BALANCE.roulette.maxBatch, Math.floor(spins)));
  const base = BALANCE.roulette.extraCostKills * moneyReward(enemyHp(stage));
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += base * BALANCE.roulette.extraCostGrowth ** (extrasAlreadyToday + i);
  }
  return Math.ceil(total);
}

/** PM ganhos num Rebirth com este ₽ vitalício da run e nº de insígnias da run. */
export function prestigeGain(runLifetimeMoney: number, runBadges: number): number {
  const { pmScale, pmMoneyDivisor, pmPerBadge } = BALANCE.prestige;
  return Math.floor(pmScale * Math.sqrt(Math.max(0, runLifetimeMoney) / pmMoneyDivisor)) + pmPerBadge * runBadges;
}

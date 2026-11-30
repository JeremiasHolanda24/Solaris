import {
  ReactNode,
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type Lang = 'pt' | 'en';

export const LANGUAGE_STORAGE_KEY = 'solaris_language_v1';

const pt = {
  // Document
  'doc.title': 'Solaris — Ação Orbital 2D',

  // Common
  'common.settings': 'Configurações',
  'common.closeSettings': 'Fechar configurações',
  'common.done': 'Concluir',
  'common.resetDefaults': 'Restaurar Padrões',
  'common.cancel': 'Cancelar',
  'common.back': 'Voltar',
  'common.test': 'Testar',
  'common.skip': 'Pular',

  // Title Screen
  'title.fullscreen': 'Tela Cheia',
  'title.fullscreenAria': 'Tela cheia',
  'title.tagline':
    'Pilote a sonda Solaris, esquive de investidas inimigas e colete centelhas para ativar a Sobrecarga.',
  'title.play': 'Jogar',
  'title.highScore': 'Recorde',
  'title.hintTouch': '{moveSide} Mover · {aimSide} Mirar/Disparar · Botão Impulso',
  'title.hintDesktop':
    '{moveKeys} Mover · {shootKeys} Disparar · {dashKeys} Impulso · {pauseKeys} Pausar · {muteKeys} Som',

  // Sides
  'side.leftCap': 'Esquerda',
  'side.rightCap': 'Direita',
  'side.leftLower': 'esquerda',
  'side.rightLower': 'direita',

  // Active HUD
  'hud.wave': 'Onda {wave}',
  'hud.overdrive': 'Sobrecarga',
  'hud.overdriveActive': 'Sobrecarga Ativa',
  'hud.warningCritical': 'WARNING · CASCO CRÍTICO',
  'hud.cautionLow': 'CAUTION · CASCO BAIXO',
  'hud.shieldsAria': 'Escudos: {hp} de {maxHp}',
  'hud.repairingHull': 'REPARANDO CASCO',
  'hud.pause': 'Pausar',
  'hud.resume': 'Continuar',
  'hud.dash': 'Impulso',
  'hud.touchGuide': '{moveSide} mover · {aimSide} mirar',

  // Pause & Lore Modal
  'pause.title': 'PAUSADO',
  'pause.status': 'Onda {wave} · {score} pontos',
  'pause.resume': 'Continuar',
  'pause.logs': 'Registros de Bordo',
  'pause.restart': 'Reiniciar',
  'pause.mainMenu': 'Voltar ao Início',
  'lore.title': 'REGISTROS DE BORDO',
  'lore.tabMission': 'Missão Solaris',
  'lore.tabSentinels': 'Naves Sentinelas',

  // Game Over Modal
  'gameOver.title': 'FIM DE MISSÃO',
  'gameOver.newRecord': 'Novo recorde alcançado',
  'gameOver.lostShields': 'A sonda Solaris perdeu todos os escudos',
  'gameOver.score': 'Pontuação',
  'gameOver.highScore': 'Recorde',
  'gameOver.waveReached': 'Onda Alcançada',
  'gameOver.killsCombo': 'Abates · Maior Combo',
  'gameOver.playAgain': 'Jogar Novamente',
  'gameOver.home': 'Início',

  // Rotate to Landscape
  'rotate.title': 'VIRE PARA A HORIZONTAL',
  'rotate.description':
    'Gire o aparelho para a posição horizontal para pilotar a Solaris com visão ampla da arena.',
  'rotate.fullscreenBtn': 'Ativar Tela Cheia na Horizontal',

  // Tutorial Modal
  'tutorial.title': 'CONTROLES DA SONDA SOLARIS',
  'tutorial.subtitleTouch': 'Chegada à zona de combate · Controles táteis ativos',
  'tutorial.subtitleDesktop': 'Chegada à zona de combate · Teclado e Mouse',
  'tutorial.moveTitle': 'Mover a Nave',
  'tutorial.moveTouch': 'Arraste o polegar na metade {side} da tela para pilotar.',
  'tutorial.moveDesktop': 'Use {keys} para manobrar pela arena.',
  'tutorial.aimTitle': 'Mirar e Disparar',
  'tutorial.aimTouch': 'Arraste na metade {side} para mirar e atirar automaticamente.',
  'tutorial.aimDesktop': 'Mire com o Mouse e segure {keys} para disparar.',
  'tutorial.dashTitle': 'Impulso (Esquiva)',
  'tutorial.dashTouch': 'Toque no botão Impulso para atravessar ataques com invulnerabilidade.',
  'tutorial.dashDesktop': 'Pressione {keys} para esquivar com invulnerabilidade.',
  'tutorial.overdriveTitle': 'Sobrecarga & Reparo',
  'tutorial.overdriveDesc':
    'Centelhas douradas carregam a Sobrecarga; núcleos azul-ciano raros reparam o casco.',
  'tutorial.disableFuture': 'Desativar tutorial (não mostrar novamente nas próximas partidas)',
  'tutorial.startCombat': 'Iniciar Combate',

  // Settings Modal
  'settings.title': 'CONFIGURAÇÕES',
  'settings.tabsAria': 'Seções de configurações',
  'settings.tabGeneral': 'Geral',
  'settings.tabMobile': 'Celular',
  'settings.tabKeyboard': 'Teclado PC',
  'settings.languageLabel': 'Idioma / Language',
  'settings.languageSub': 'Idioma da interface e registros',
  'settings.audioSection': 'ÁUDIO',
  'settings.muted': 'Mudo',
  'settings.active': 'Ativo',
  'settings.audioMaster': 'Volume Geral',
  'settings.audioSfx': 'Efeitos de Combate',
  'settings.audioSfxSub': 'Disparos, explosões e impulso',
  'settings.audioVoice': 'Voz da Nave',
  'settings.audioVoiceSub': 'Alertas de integridade do casco',
  'settings.audioUi': 'Interface & Pausa',
  'settings.audioUiSub': 'Cliques de menu e ambiente',
  'settings.gameplaySection': 'JOGO & VISUAL',
  'settings.shake': 'Tremor de Câmera',
  'settings.shakeSub': 'Impacto ao disparar ou sofrer dano',
  'settings.hudScale': 'Tamanho da HUD',
  'settings.hudScaleSub': 'Escala dos placares e indicadores',
  'settings.offscreen': 'Indicadores de Borda',
  'settings.offscreenSub': 'Setas para inimigos fora da tela',
  'settings.cockpitFx': 'Danos na Cabine',
  'settings.cockpitFxSub': 'Vidro rachado e pulso vermelho',
  'settings.tutorial': 'Tutorial de Controles',
  'settings.tutorialSub': 'Exibir guia ao iniciar a missão',
  'settings.performanceSection': 'DESEMPENHO',
  'settings.quality': 'Qualidade Gráfica',
  'settings.qualitySub': 'Resolução, partículas e efeitos visuais',
  'settings.qualityAuto': 'Automática',
  'settings.qualityAutoCurrent': '(atual: {level})',
  'settings.qualityHigh': 'Alta',
  'settings.qualityMedium': 'Média',
  'settings.qualityLow': 'Baixa',
  'settings.qualityLowSub': 'Modo desempenho',
  'settings.fpsLimit': 'Limite de FPS',
  'settings.fpsLimitSub': 'Taxa máxima de quadros por segundo',
  'settings.fpsAuto': 'Automático',
  'settings.showFps': 'Mostrar FPS',
  'settings.showFpsSub': 'Exibe contador discreto no rodapé',
  'quality.short.high': 'Alta',
  'quality.short.medium': 'Média',
  'quality.short.low': 'Baixa',
  'graphics.autoReducedToast': 'Qualidade reduzida automaticamente',

  // Mobile Controls Tab
  'mobile.hint': 'Arraste Mover, Mirar e Impulso livremente para qualquer ponto da tela.',
  'mobile.hudScore': 'PONTUAÇÃO',
  'mobile.hudWaveOverdrive': 'ONDA · SOBRECARGA',
  'mobile.hudShields': 'ESCUDOS',
  'mobile.moveLabel': 'Mover',
  'mobile.aimLabel': 'Mirar',
  'mobile.dashLabel': 'Impulso',
  'mobile.moveAria': 'Posição do analógico Mover',
  'mobile.aimAria': 'Posição do analógico Mirar',
  'mobile.dashAria': 'Posição do botão Impulso',
  'mobile.stickSize': 'Tamanho dos Analógicos',
  'mobile.stickSizeSub': 'Raio base 56px ({px}px)',
  'mobile.dashSize': 'Tamanho do Botão Impulso',
  'mobile.dashSizeSub': 'Tamanho base 64px ({px}px)',
  'mobile.opacity': 'Opacidade dos Controles',
  'mobile.opacitySub': 'Transparência dos controles táteis',
  'mobile.fixedSticks': 'Joysticks fixos',
  'mobile.fixedSticksSub': 'Fixa os analógicos nas posições acima',

  // Keyboard Tab
  'kb.listeningHint':
    'Pressione qualquer tecla ou clique com qualquer botão do mouse para vincular.',
  'kb.defaultHint': 'Clique em um atalho para alterar a tecla ou botão do mouse.',
  'kb.pressPrompt': 'Pressione...',
  'kb.clearPrimaryAria': 'Limpar atalho principal de {action}',
  'kb.clearSecondaryAria': 'Limpar atalho secundário de {action}',
  'kb.action.moveUp': 'Mover Cima',
  'kb.action.moveDown': 'Mover Baixo',
  'kb.action.moveLeft': 'Mover Esquerda',
  'kb.action.moveRight': 'Mover Direita',
  'kb.action.shoot': 'Atirar',
  'kb.action.dash': 'Impulso (Esquiva)',
  'kb.action.pause': 'Pausar',
  'kb.action.mute': 'Silenciar Som',
} as const;

export type TranslationKey = keyof typeof pt;

const en: Record<TranslationKey, string> = {
  // Document
  'doc.title': 'Solaris — 2D Orbital Action',

  // Common
  'common.settings': 'Settings',
  'common.closeSettings': 'Close settings',
  'common.done': 'Done',
  'common.resetDefaults': 'Reset to Defaults',
  'common.cancel': 'Cancel',
  'common.back': 'Back',
  'common.test': 'Test',
  'common.skip': 'Skip',

  // Title Screen
  'title.fullscreen': 'Fullscreen',
  'title.fullscreenAria': 'Fullscreen',
  'title.tagline':
    'Pilot the Solaris probe, evade Sentinel strikes, and collect Sparks to unleash Overdrive.',
  'title.play': 'Play',
  'title.highScore': 'High Score',
  'title.hintTouch': '{moveSide} Move · {aimSide} Aim/Fire · Dash Button',
  'title.hintDesktop':
    '{moveKeys} Move · {shootKeys} Fire · {dashKeys} Dash · {pauseKeys} Pause · {muteKeys} Mute',

  // Sides
  'side.leftCap': 'Left',
  'side.rightCap': 'Right',
  'side.leftLower': 'left',
  'side.rightLower': 'right',

  // Active HUD
  'hud.wave': 'Wave {wave}',
  'hud.overdrive': 'Overdrive',
  'hud.overdriveActive': 'Overdrive Active',
  'hud.warningCritical': 'WARNING · HULL CRITICAL',
  'hud.cautionLow': 'CAUTION · HULL LOW',
  'hud.shieldsAria': 'Shields: {hp} of {maxHp}',
  'hud.repairingHull': 'REPAIRING HULL',
  'hud.pause': 'Pause',
  'hud.resume': 'Resume',
  'hud.dash': 'Dash',
  'hud.touchGuide': '{moveSide} move · {aimSide} aim',

  // Pause & Lore Modal
  'pause.title': 'PAUSED',
  'pause.status': 'Wave {wave} · {score} pts',
  'pause.resume': 'Resume',
  'pause.logs': 'Ship Logs',
  'pause.restart': 'Restart',
  'pause.mainMenu': 'Main Menu',
  'lore.title': 'SHIP LOGS',
  'lore.tabMission': 'Solaris Mission',
  'lore.tabSentinels': 'Sentinel Craft',

  // Game Over Modal
  'gameOver.title': 'MISSION FAILED',
  'gameOver.newRecord': 'New High Score!',
  'gameOver.lostShields': 'Solaris probe lost all shields',
  'gameOver.score': 'Score',
  'gameOver.highScore': 'High Score',
  'gameOver.waveReached': 'Wave Reached',
  'gameOver.killsCombo': 'Kills · Best Combo',
  'gameOver.playAgain': 'Play Again',
  'gameOver.home': 'Home',

  // Rotate to Landscape
  'rotate.title': 'ROTATE TO LANDSCAPE',
  'rotate.description':
    'Rotate your device horizontally to pilot Solaris with full arena visibility.',
  'rotate.fullscreenBtn': 'Enter Landscape Fullscreen',

  // Tutorial Modal
  'tutorial.title': 'SOLARIS PROBE CONTROLS',
  'tutorial.subtitleTouch': 'Arriving in combat zone · Touch controls active',
  'tutorial.subtitleDesktop': 'Arriving in combat zone · Keyboard & Mouse',
  'tutorial.moveTitle': 'Move Ship',
  'tutorial.moveTouch': 'Drag your thumb on the {side} half of the screen to steer.',
  'tutorial.moveDesktop': 'Use {keys} to maneuver across the arena.',
  'tutorial.aimTitle': 'Aim & Fire',
  'tutorial.aimTouch': 'Drag on the {side} half to aim and fire automatically.',
  'tutorial.aimDesktop': 'Aim with the Mouse and hold {keys} to fire.',
  'tutorial.dashTitle': 'Dash (Evade)',
  'tutorial.dashTouch': 'Tap the Dash button to phase through incoming fire.',
  'tutorial.dashDesktop': 'Press {keys} to dash with brief invulnerability.',
  'tutorial.overdriveTitle': 'Overdrive & Repair',
  'tutorial.overdriveDesc':
    'Golden Sparks charge Overdrive; rare cyan cores restore hull integrity.',
  'tutorial.disableFuture': "Disable tutorial (don't show again on future runs)",
  'tutorial.startCombat': 'Start Combat',

  // Settings Modal
  'settings.title': 'SETTINGS',
  'settings.tabsAria': 'Settings sections',
  'settings.tabGeneral': 'General',
  'settings.tabMobile': 'Mobile',
  'settings.tabKeyboard': 'PC Keys',
  'settings.languageLabel': 'Idioma / Language',
  'settings.languageSub': 'Interface & ship logs language',
  'settings.audioSection': 'AUDIO',
  'settings.muted': 'Muted',
  'settings.active': 'Active',
  'settings.audioMaster': 'Master Volume',
  'settings.audioSfx': 'Combat SFX',
  'settings.audioSfxSub': 'Weapons, explosions, and dash',
  'settings.audioVoice': 'Ship Voice',
  'settings.audioVoiceSub': 'Hull integrity alerts',
  'settings.audioUi': 'UI & Pause',
  'settings.audioUiSub': 'Menu clicks and ambience',
  'settings.gameplaySection': 'GAMEPLAY & VISUALS',
  'settings.shake': 'Camera Shake',
  'settings.shakeSub': 'Impact on firing or taking hits',
  'settings.hudScale': 'HUD Scale',
  'settings.hudScaleSub': 'Size of scores and indicators',
  'settings.offscreen': 'Edge Indicators',
  'settings.offscreenSub': 'Arrows for offscreen enemies',
  'settings.cockpitFx': 'Cockpit Damage',
  'settings.cockpitFxSub': 'Cracked canopy and red alert pulse',
  'settings.tutorial': 'Controls Tutorial',
  'settings.tutorialSub': 'Show guide when starting a run',
  'settings.performanceSection': 'PERFORMANCE',
  'settings.quality': 'Graphics Quality',
  'settings.qualitySub': 'Resolution, particles, and visual effects',
  'settings.qualityAuto': 'Auto',
  'settings.qualityAutoCurrent': '(current: {level})',
  'settings.qualityHigh': 'High',
  'settings.qualityMedium': 'Medium',
  'settings.qualityLow': 'Low',
  'settings.qualityLowSub': 'Performance mode',
  'settings.fpsLimit': 'FPS Limit',
  'settings.fpsLimitSub': 'Maximum frames per second cap',
  'settings.fpsAuto': 'Auto',
  'settings.showFps': 'Show FPS',
  'settings.showFpsSub': 'Shows compact counter at the bottom',
  'quality.short.high': 'High',
  'quality.short.medium': 'Medium',
  'quality.short.low': 'Low',
  'graphics.autoReducedToast': 'Quality lowered automatically',

  // Mobile Controls Tab
  'mobile.hint': 'Drag Move, Aim, and Dash freely anywhere on screen.',
  'mobile.hudScore': 'SCORE',
  'mobile.hudWaveOverdrive': 'WAVE · OVERDRIVE',
  'mobile.hudShields': 'SHIELDS',
  'mobile.moveLabel': 'Move',
  'mobile.aimLabel': 'Aim',
  'mobile.dashLabel': 'Dash',
  'mobile.moveAria': 'Move stick position',
  'mobile.aimAria': 'Aim stick position',
  'mobile.dashAria': 'Dash button position',
  'mobile.stickSize': 'Stick Size',
  'mobile.stickSizeSub': 'Base radius 56px ({px}px)',
  'mobile.dashSize': 'Dash Button Size',
  'mobile.dashSizeSub': 'Base size 64px ({px}px)',
  'mobile.opacity': 'Control Opacity',
  'mobile.opacitySub': 'Transparency of touch controls',
  'mobile.fixedSticks': 'Fixed sticks',
  'mobile.fixedSticksSub': 'Lock sticks to the positions above',

  // Keyboard Tab
  'kb.listeningHint': 'Press any key or click any mouse button to bind.',
  'kb.defaultHint': 'Click a slot to rebind a key or mouse button.',
  'kb.pressPrompt': 'Press...',
  'kb.clearPrimaryAria': 'Clear primary binding for {action}',
  'kb.clearSecondaryAria': 'Clear secondary binding for {action}',
  'kb.action.moveUp': 'Move Up',
  'kb.action.moveDown': 'Move Down',
  'kb.action.moveLeft': 'Move Left',
  'kb.action.moveRight': 'Move Right',
  'kb.action.shoot': 'Fire',
  'kb.action.dash': 'Dash (Evade)',
  'kb.action.pause': 'Pause',
  'kb.action.mute': 'Mute Audio',
};

const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = { pt, en };

export function detectInitialLanguage(): Lang {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
  }
  return 'en';
}

export function translate(
  lang: Lang,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const template = DICTIONARIES[lang][key] ?? DICTIONARIES.pt[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`
  );
}

interface I18nContextValue {
  lang: Lang;
  numberLocale: 'pt-BR' | 'en-US';
  setLang: (next: Lang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLanguage);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
      document.title = translate(lang, 'doc.title');
    }
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      numberLocale: lang === 'pt' ? 'pt-BR' : 'en-US',
      setLang,
      t,
    }),
    [lang, setLang, t]
  );

  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}

import { resolveMinBattlesForPureBoss } from '../../core/map/mapEngine';
import { playUiSfx, stopOneShotSample } from '../audio/soundEngine';
import type { AchievementDefinition, RunDefeatContext } from '../../core/types';
import { HexActionBtn, RibbonTitle } from '../components/DiegeticUi';
import { EventArtwork } from '../components/EventArtwork';
import { AncestralKeyIcon } from '../components/GameIcons';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';

const BOSS_DEFEAT_ECHOES: Record<string, string> = {
  minotauro:
    '«O Minotauro guarda o centro imóvel, mas a Chave fria em sua mão ainda busca outra fechadura.»',
  yamata_no_orochi:
    '«As cabeças de Orochi silenciam a margem escura, porém nenhuma serpente consegue dissolver a Chave.»',
  polifemo:
    '«Sob o olho de Polifemo a fuga se parte em pedra, e a Chave retorna fria ao limiar sem nome.»',
  fafnir:
    '«Fafnir vela sobre o ouro envenenado enquanto a Chave recusa o sono sob as cinzas do norte.»',
  loki:
    '«O riso de Loki ecoa no crepúsculo partido, mas a Chave permanece intacta contra o vazio.»',
  tifon:
    '«A tormenta de Tifão estilhaça os céus de cinza, porém a Chave não pertence a este abismo.»',
};

const MYTH_DEFEAT_ECHOES: Record<string, string> = {
  myth_daedalus:
    '«As engrenagens do labirinto se fecham; mesmo vencida, a Sombra desperta segurando a Chave fria.»',
  myth_orochi:
    '«As águas turvas de Izumo cobrem os passos caídos, deixando apenas o metal mudo da Chave na névoa.»',
  myth_odyssey:
    '«Os recifes da travessia cobram seu tributo; resta à Sombra erguer a Chave mais uma vez.»',
  myth_volsung:
    '«Os presságios do norte se cumprem no gelo, mas a Chave ainda pulsa à espera do próximo passo.»',
  myth_ragnarok:
    '«As cinzas do fim apagam o horizonte, devolvendo a Sombra à soleira silenciosa da Chave.»',
  myth_typhon:
    '«Sob os vultos da tormenta o fôlego cede, deixando apenas a Chave a apontar o retorno.»',
};

/**
 * Resolves a single atmospheric defeat echo linked to the actual culprit/myth and the Ancestral Key (#22).
 */
export function resolveDefeatEcho(
  defeatContext?: RunDefeatContext
): string {
  if (defeatContext?.eventTitle) {
    return `«O silêncio de "${defeatContext.eventTitle}" fecha a passagem, e a Chave retorna fria às mãos da Sombra.»`;
  }
  if (defeatContext?.enemyId && BOSS_DEFEAT_ECHOES[defeatContext.enemyId]) {
    return BOSS_DEFEAT_ECHOES[defeatContext.enemyId];
  }
  if (defeatContext?.mythId && MYTH_DEFEAT_ECHOES[defeatContext.mythId]) {
    return MYTH_DEFEAT_ECHOES[defeatContext.mythId];
  }
  if (defeatContext?.enemyName) {
    return `«Mesmo diante de ${defeatContext.enemyName}, a Chave não se quebra — apenas aguarda na névoa.»`;
  }
  return '«Mesmo após a queda, o peso silencioso da Chave lembra à Sombra que a travessia recomeça.»';
}

/**
 * Full-viewport Slay-the-Spire Game Over / Victory Summary (`>= 90%` parity):
 * - Zero outer panel box over misty backdrop.
 * - Top RibbonTitle (`Vitória sobre o Crepúsculo` or `Fim da Jornada`).
 * - Two-column right-aligned metric ledger flanked by A Sombra (left) and Victory Boss or true defeat culprit (right).
 * - Myth progression bar + beveled HexActionBtn (`Voltar ao Início`) centered below.
 */
export function EndRunScreen() {
  const {
    state,
    catalogs,
    dispatch,
    runHistory,
    meta,
    lastRunRewardBreakdown,
    runUnlockedAchievementIds,
  } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const achCatalog = catalogs.achievements ?? {};
  const allAchievements = Object.values(achCatalog);
  const unlockedThisRunDefs: AchievementDefinition[] = runUnlockedAchievementIds
    .map((id) => achCatalog[id])
    .filter((d): d is AchievementDefinition => Boolean(d));
  const inProgressAchievements = allAchievements.filter((def) => {
    if (def.secret || def.target <= 1) return false;
    const entry = meta.achievements[def.id];
    if (entry?.unlocked) return false;
    return (entry?.progress ?? 0) > 0;
  })
    .sort((a, b) => {
      const pa = (meta.achievements[a.id]?.progress ?? 0) / a.target;
      const pb = (meta.achievements[b.id]?.progress ?? 0) / b.target;
      return pb - pa;
    })
    .slice(0, 3);
  const summary = state.runSummary;
  const isVictory = state.phase === 'VICTORY';

  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const currentNode = state.currentMapNodes.find((n) => n.id === state.currentNodeId);
  const bossDef = currentMyth ? catalogs.enemies[currentMyth.bossEnemyId] : undefined;

  const isEventDefeat =
    !isVictory &&
    !state.activeCombat &&
    Boolean(state.eventState || currentNode?.type === 'EVENT');

  const defeatEnemy = (() => {
    if (isVictory || isEventDefeat) return undefined;
    const combat = state.activeCombat;
    if (combat && combat.enemies.length > 0) {
      if (combat.defeatedByEnemyInstanceId) {
        const killer = combat.enemies.find(
          (e) => e.instanceId === combat.defeatedByEnemyInstanceId
        );
        if (killer) return killer;
      }
      const living = combat.enemies.find((e) => e.hp > 0);
      if (living) return living;
      return combat.enemies[0];
    }
    const fallbackEnemyId = currentNode?.enemyIds?.[0];
    if (fallbackEnemyId && catalogs.enemies[fallbackEnemyId]) {
      return catalogs.enemies[fallbackEnemyId];
    }
    return currentNode?.type === 'BOSS' ? bossDef : undefined;
  })();

  const eventTitle = state.eventState?.event.title ?? currentNode?.label;
  const defeatCausePhrase = isEventDefeat
    ? ` no evento "${eventTitle ?? 'desconhecido'}"`
    : defeatEnemy
    ? ` diante de ${defeatEnemy.name}`
    : '';
  const progressPct = summary
    ? Math.round((summary.mythsCleared / Math.max(1, summary.totalMyths)) * 100)
    : 0;

  const rows: ReadonlyArray<[string, string | number]> = summary
    ? [
        ['Mitos Concluídos', `${summary.mythsCleared}/${summary.totalMyths}`],
        ['Batalhas Vencidas', summary.battlesWon],
        ['Elites Abatidos', summary.eliteWins],
        ['Chefes Derrotados', summary.bossWins],
        ['Ouro Acumulado', summary.goldEarned],
        ['Tamanho do Baralho', summary.deckSize],
        ...(summary.challengePactIds && summary.challengePactIds.length > 0
          ? [
              [
                'Pactos Ativos',
                summary.challengePactIds
                  .map((id) => catalogs.challengePacts?.[id]?.name ?? id)
                  .join(', '),
              ] as [string, string],
            ]
          : []),
        ...(summary.mutationIds && summary.mutationIds.length > 0
          ? [
              [
                'Mutações Abissais',
                summary.mutationIds
                  .map((id) => catalogs.mutations?.[id]?.name ?? id)
                  .join(', '),
              ] as [string, string],
            ]
          : []),
      ]
    : [];

  const effectiveDefeatContext: RunDefeatContext = summary?.defeatContext ?? {
    mythId: currentMyth?.id,
    enemyId:
      defeatEnemy && 'definitionId' in defeatEnemy
        ? defeatEnemy.definitionId
        : defeatEnemy?.id,
    enemyName: defeatEnemy?.name,
    eventTitle: isEventDefeat ? eventTitle : undefined,
  };
  const minBattlesRequired = resolveMinBattlesForPureBoss(
    state.challengePactIds,
    catalogs
  );
  const defeatEcho = !isVictory ? resolveDefeatEcho(effectiveDefeatContext) : null;

  return (
    <main
      style={{
        flex: 1,
        minHeight: isCompactHeight ? 0 : '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflowY: 'auto',
        gap: isCompactHeight ? 12 : 24,
        padding: isCompactHeight ? '14px 18px' : '28px 24px',
        background:
          'radial-gradient(circle at 50% 42%, #24292d 0%, #050608 74%)',
      }}
      data-testid="end-run-screen"
    >
      <RibbonTitle
        title={isVictory ? 'Vitória sobre o Crepúsculo!' : 'Fim da Jornada'}
      />

      <p style={{ margin: 0, color: 'var(--text-bone)', fontSize: '0.95rem', textAlign: 'center', maxWidth: 580 }}>
        {isVictory
          ? `Você superou os três mitos e venceu ${bossDef?.name ?? 'o Chefe Final'}. Crônica: ${runHistory.victories} vitória(s) • ${runHistory.wonMythIds.length}/${Object.keys(catalogs.myths).length} mitos vencidos.`
          : `Sua jornada terminou em ${currentMyth?.name ?? 'um mito antigo'}${currentNode ? ` (${currentNode.hexNumber}. ${currentNode.label})` : ''}${defeatCausePhrase}. ${
              currentNode?.type === 'BOSS' && state.battlesInCurrentMyth < minBattlesRequired
                ? `Dica: chegar ao Chefe com menos de ${minBattlesRequired} batalhas invoca 1 Elite e 1 Básico como guardas.`
                : 'Dica: observe a Agilidade dos inimigos para evitar emboscadas e fortaleça sua Defesa.'
            }`}
      </p>

      {defeatEcho && (
        <p
          data-testid="end-run-defeat-echo"
          style={{
            margin: '-12px 0 0',
            color: '#9e7d4a',
            fontStyle: 'italic',
            fontSize: '0.88rem',
            textAlign: 'center',
            maxWidth: 560,
          }}
        >
          {defeatEcho}
        </p>
      )}

      {isVictory && (
        <p
          data-testid="end-run-victory-key-echo"
          style={{
            margin: '-12px 0 0',
            color: '#9e7d4a',
            fontStyle: 'italic',
            fontSize: '0.88rem',
            textAlign: 'center',
            maxWidth: 580,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <AncestralKeyIcon size={17} color="#9e7d4a" />
          <span>
            «Os portais silenciam atrás da Sombra; ainda assim, a Chave Ancestral permanece morna em suas mãos, apontando para além do crepúsculo.»
          </span>
        </p>
      )}

      {/* Center Flanking Stage: A Sombra (left) | Tabular Score Breakdown | Boss (right) */}
      <div
        style={{
          width: '100%',
          maxWidth: 960,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            transform: isVictory ? undefined : 'rotate(-78deg) translateY(20px)',
            opacity: isVictory ? 1 : 0.72,
            filter: 'drop-shadow(0 10px 18px #000)',
          }}
        >
          <ShadowLayeredSprite
            baseSpritePath={catalogs.races[state.character.raceId].baseSpritePath}
            wispFramePaths={catalogs.races[state.character.raceId].shadowWispFrames}
            animateWisps={isVictory}
            equippedDivineIds={state.character.divineElementIds}
            divineCatalog={catalogs.divineElements}
            size={isCompactHeight ? 118 : 198}
          />
        </div>

        {/* Clean 2-column Ledger Table matching StS */}
        {summary && (
          <div style={{ minWidth: isCompactHeight ? 230 : 280, maxWidth: 340, flex: '1 1 240px' }}>
            {rows.map(([label, val]) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '4px 0',
                  fontSize: '0.98rem',
                  fontWeight: 600,
                }}
              >
                <span style={{ color: '#b2b8ba' }}>{label}</span>
                <span style={{ color: '#e4e7e8' }}>{val}</span>
              </div>
            ))}
            <div
              style={{
                borderTop: '1px solid rgba(207, 212, 214, 0.35)',
                marginTop: 8,
                paddingTop: 8,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.05rem',
                fontWeight: 700,
              }}
            >
              <span>Seed</span>
              <span style={{ color: '#9e7d4a' }}>{summary.seed}</span>
            </div>
          </div>
        )}

        {isVictory && bossDef && (
          <div
            data-testid="end-run-culprit-art"
            style={{
              opacity: 0.35,
              filter: 'drop-shadow(0 10px 20px #000)',
            }}
          >
            <img
              src={bossDef.spritePath}
              alt={bossDef.name}
              decoding="async"
              style={{
                display: 'block',
                width: 'auto',
                height: 'auto',
                maxWidth: isCompactHeight ? 140 : 224,
                maxHeight: isCompactHeight ? 112 : 185,
                objectFit: 'contain',
              }}
            />
          </div>
        )}

        {!isVictory && isEventDefeat && (
          <div
            data-testid="end-run-culprit-art"
            aria-label={eventTitle ?? 'Evento fatal'}
            style={{
              width: isCompactHeight ? 112 : 185,
              height: isCompactHeight ? 112 : 185,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid rgba(207, 212, 214, 0.25)',
              opacity: 0.92,
              filter: 'drop-shadow(0 10px 20px #000)',
            }}
          >
            <EventArtwork
              eventId={state.eventState?.event.id ?? currentNode?.eventId ?? 'event_fio_ariadne'}
            />
          </div>
        )}

        {!isVictory && !isEventDefeat && defeatEnemy && (
          <div
            data-testid="end-run-culprit-art"
            style={{
              opacity: 0.92,
              filter: 'drop-shadow(0 10px 20px #000)',
            }}
          >
            <img
              src={defeatEnemy.spritePath}
              alt={defeatEnemy.name}
              decoding="async"
              style={{
                display: 'block',
                width: 'auto',
                height: 'auto',
                maxWidth: isCompactHeight ? 140 : 224,
                maxHeight: isCompactHeight ? 112 : 185,
                objectFit: 'contain',
              }}
            />
          </div>
        )}
      </div>

      {/* Rewards: Abyssal Coins, Unlocked Achievements & In-Progress Goals */}
      {summary && (
        <section
          aria-label="Recompensas Permanentes da Jornada"
          data-testid="end-run-meta-summary"
          style={{
            width: '100%',
            maxWidth: 760,
            padding: isCompactHeight ? '10px 14px' : '12px 16px',
            borderRadius: 4,
            background: 'rgba(10, 12, 15, 0.84)',
            border: '1px solid rgba(158, 125, 74, 0.35)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem' }}>
            <strong style={{ color: '#9e7d4a', fontSize: '0.86rem' }}>
              ◆ Moedas Abissais Obtidas
            </strong>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cfd4d6' }}>
              <span>Desempenho na jornada:</span>
              <span>+{lastRunRewardBreakdown?.runCoins ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cfd4d6' }}>
              <span>Bônus de conquistas:</span>
              <span>
                +{unlockedThisRunDefs.reduce((sum, a) => sum + a.rewardCoins, 0)}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: '#f0ebd8',
                fontWeight: 700,
                borderTop: '1px solid rgba(207, 212, 214, 0.14)',
                paddingTop: 4,
                marginTop: 2,
              }}
            >
              <span>Total acumulado:</span>
              <span style={{ color: '#9e7d4a' }}>{meta.abyssalCoins} Moedas</span>
            </div>
            {lastRunRewardBreakdown && lastRunRewardBreakdown.riskMultiplier > 1 && (
              <span style={{ fontSize: '0.72rem', color: '#8f9699' }}>
                Multiplicador de risco aplicado: ×{lastRunRewardBreakdown.riskMultiplier.toFixed(2)}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem' }}>
            <strong style={{ color: '#e4e7e8', fontSize: '0.84rem' }}>
              Conquistas ({unlockedThisRunDefs.length} nesta jornada)
            </strong>
            {unlockedThisRunDefs.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {unlockedThisRunDefs.slice(0, 4).map((ach) => (
                  <div
                    key={ach.id}
                    style={{ display: 'flex', justifyContent: 'space-between', color: '#e8d7b7' }}
                  >
                    <span>◆ {ach.title}</span>
                    <span style={{ color: '#9e7d4a' }}>+{ach.rewardCoins}</span>
                  </div>
                ))}
                {unlockedThisRunDefs.length > 4 && (
                  <span style={{ color: '#8f9699', fontSize: '0.72rem' }}>
                    +{unlockedThisRunDefs.length - 4} outra(s) conquista(s) no arquivo
                  </span>
                )}
              </div>
            ) : (
              <span style={{ color: '#8f9699' }}>
                Nenhuma nova conquista concluída nesta travessia.
              </span>
            )}

            {inProgressAchievements.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 2 }}>
                <span style={{ fontSize: '0.7rem', color: '#9aa1a4' }}>
                  Em andamento:
                </span>
                {inProgressAchievements.map((ach) => {
                  const prog = Math.min(
                    ach.target,
                    meta.achievements[ach.id]?.progress ?? 0
                  );
                  return (
                    <div
                      key={ach.id}
                      style={{ display: 'flex', justifyContent: 'space-between', color: '#aeb4b6', fontSize: '0.72rem' }}
                    >
                      <span>{ach.title}</span>
                      <span>
                        {prog}/{ach.target}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Bottom Progress Bar + Hexagonal Return Button */}
      {summary && (
        <div style={{ width: '100%', maxWidth: 520, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{ width: '100%' }}>
            <div
              style={{
                height: 10,
                background: '#121519',
                borderRadius: 999,
                overflow: 'hidden',
                border: '1px solid rgba(207, 212, 214, 0.24)',
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: isVictory ? '#8b9470' : '#9e7d4a',
                }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.82rem',
                color: 'var(--text-bone)',
                marginTop: 6,
              }}
            >
              <span>Progresso [{summary.mythsCleared}/{summary.totalMyths} Mitos]</span>
              <span>HP Final: {summary.finalHp}/{summary.maxHp}</span>
            </div>
          </div>

          <HexActionBtn
            label="Voltar ao Início"
            highlighted
            onClick={() => {
              stopOneShotSample('sfxDeath');
              playUiSfx('CLICK');
              dispatch({ type: 'EXIT_END_RUN' });
            }}
            testId="exit-end-run-btn"
          />
        </div>
      )}
    </main>
  );
}

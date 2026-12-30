import { memo, useMemo, useState } from 'react';
import type { EnemyCategory, EnemyIntent, GameCatalogs } from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import type { RunHistoryState } from '../hooks/storageAdapter';
import { ModalDialog } from './ModalDialog';

export type CodexTab = 'BESTIARY' | 'ARCHIVE' | 'CHRONICLE';

interface CodexModalProps {
  catalogs: GameCatalogs;
  runHistory: RunHistoryState;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<EnemyCategory, string> = {
  BASIC: 'Criatura Comum',
  ELITE: 'Guardião Elite',
  BOSS: 'Chefe Abissal',
};

const STATUS_NAMES: Record<string, string> = {
  POISON: 'Veneno',
  BURN: 'Queimadura',
  STRENGTH: 'Força',
  WEAK: 'Fraqueza',
};

function formatIntentSummary(intent: EnemyIntent): string {
  const base =
    intent.type === 'ATTACK'
      ? `Ataque: ${intent.value}${intent.hits && intent.hits > 1 ? `×${intent.hits}` : ''} de dano`
      : intent.type === 'DEFEND'
      ? `Defesa: +${intent.value}`
      : intent.type === 'BUFF'
      ? `Fortalecimento: +${intent.value} ${STATUS_NAMES[intent.statusId ?? 'STRENGTH'] ?? intent.statusId ?? 'Força'}${
          intent.blockValue ? ` e +${intent.blockValue} Defesa` : ''
        }`
      : `Maldição: aplica ${intent.value} ${STATUS_NAMES[intent.statusId ?? 'WEAK'] ?? intent.statusId ?? 'Fraqueza'}`;
  return intent.description ? `${base} (${intent.description})` : base;
}

/**
 * Códice Abissal modal presenting discovered Bestiary creatures, Shadow Archive,
 * and past Run Chronicles in a collectible non-gating LIMBO presentation (#109).
 */
export const CodexModal = memo(function CodexModal({ catalogs, runHistory, onClose }: CodexModalProps) {
  const [activeTab, setActiveTab] = useState<CodexTab>('BESTIARY');

  const {
    encounteredSet,
    defeatedSet,
    seenCardsSet,
    seenRelicsSet,
    seenDivineSet,
  } = useMemo(
    () => ({
      encounteredSet: new Set(runHistory.encounteredEnemyIds),
      defeatedSet: new Set(runHistory.defeatedEnemyIds),
      seenCardsSet: new Set(runHistory.seenCardIds),
      seenRelicsSet: new Set(runHistory.seenRelicVisualIds),
      seenDivineSet: new Set(runHistory.seenDivineElementIds),
    }),
    [runHistory]
  );

  const { allEnemies, allCards, allRelicVisuals, allDivineElements, allMyths } = useMemo(
    () => ({
      allEnemies: Object.values(catalogs.enemies),
      allCards: Object.values(catalogs.cards),
      allRelicVisuals: Object.values(catalogs.relicVisuals),
      allDivineElements: Object.values(catalogs.divineElements),
      allMyths: Object.values(catalogs.myths),
    }),
    [catalogs]
  );

  const tabButtonStyle = (active: boolean) => ({
    padding: '7px 14px',
    fontSize: '0.82rem',
    borderRadius: 4,
    border: active
      ? '1px solid rgba(158, 125, 74, 0.78)'
      : '1px solid rgba(207, 212, 214, 0.2)',
    background: active ? 'rgba(158, 125, 74, 0.2)' : 'rgba(10, 12, 15, 0.84)',
    color: active ? '#f0ebd8' : '#a7aeb1',
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  });

  return (
    <ModalDialog
      onClose={onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="20px"
      ariaLabelledBy="chronicle-title"
      testId="chronicle-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 820 }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxHeight: '86vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          padding: '20px 22px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h2 id="chronicle-title" style={{ margin: 0, fontSize: '1.2rem', color: '#e4e7e8' }}>
              Códice Abissal
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--text-bone)' }}>
              Bestiário descoberto ({defeatedSet.size}/{allEnemies.length} vencidos), arquivo de cartas e registro de jornadas.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            data-autofocus
            onClick={() => {
              playUiSfx('CLICK');
              onClose();
            }}
            data-testid="close-chronicle-btn"
          >
            Fechar
          </button>
        </div>

        <div role="tablist" aria-label="Abas do Códice Abissal" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'BESTIARY'}
            data-testid="codex-tab-bestiary"
            style={tabButtonStyle(activeTab === 'BESTIARY')}
            onClick={() => {
              playUiSfx('CLICK');
              setActiveTab('BESTIARY');
            }}
          >
            Bestiário Vivo ({encounteredSet.size}/{allEnemies.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ARCHIVE'}
            data-testid="codex-tab-archive"
            style={tabButtonStyle(activeTab === 'ARCHIVE')}
            onClick={() => {
              playUiSfx('CLICK');
              setActiveTab('ARCHIVE');
            }}
          >
            Arquivo da Sombra ({seenCardsSet.size}/{allCards.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'CHRONICLE'}
            data-testid="codex-tab-chronicle"
            style={tabButtonStyle(activeTab === 'CHRONICLE')}
            onClick={() => {
              playUiSfx('CLICK');
              setActiveTab('CHRONICLE');
            }}
          >
            Crônica de Jornadas ({runHistory.victories + runHistory.defeats})
          </button>
        </div>

        {activeTab === 'BESTIARY' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="codex-bestiary-panel">
            {Object.values(catalogs.myths).map((myth) => {
              const mythEnemyIds = [
                ...myth.basicEnemyIds,
                ...myth.eliteEnemyIds,
                myth.bossEnemyId,
              ];
              return (
                <section key={myth.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '0.92rem', color: '#cfd4d6', borderBottom: '1px solid rgba(207,212,214,0.14)', paddingBottom: 4 }}>
                    {myth.name} <span style={{ color: 'var(--muted-moss)', fontWeight: 400, fontSize: '0.76rem' }}>({myth.culture})</span>
                  </h3>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {mythEnemyIds.map((enemyId) => {
                      const enemy = catalogs.enemies[enemyId];
                      if (!enemy) return null;
                      const encountered = encounteredSet.has(enemy.id);
                      const defeated = defeatedSet.has(enemy.id);
                      return (
                        <article
                          key={enemy.id}
                          data-testid={`codex-enemy-${enemy.id}`}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 5,
                            background: 'rgba(12, 15, 18, 0.88)',
                            border: defeated
                              ? '1px solid rgba(158, 125, 74, 0.58)'
                              : encountered
                              ? '1px solid rgba(207, 212, 214, 0.25)'
                              : '1px solid rgba(207, 212, 214, 0.1)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            <img
                              src={enemy.spritePath}
                              alt={encountered ? enemy.name : 'Criatura desconhecida'}
                              loading="lazy"
                              decoding="async"
                              style={{
                                width: 42,
                                height: 42,
                                objectFit: 'contain',
                                flexShrink: 0,
                                filter: encountered
                                  ? 'none'
                                  : 'brightness(0) contrast(2) opacity(0.32)',
                              }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '0.84rem', color: encountered ? '#e4e7e8' : '#6c7377' }}>
                                {encountered ? enemy.name : '???'}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#9ea4a7' }}>
                                {CATEGORY_LABELS[enemy.category]}
                                {encountered ? ` · HP ${enemy.maxHp} · AGI ${enemy.agility}` : ''}
                              </span>
                            </div>
                          </div>

                          {encountered ? (
                            <>
                              <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.35 }}>
                                {enemy.loreText}
                              </p>
                              {defeated ? (
                                <div style={{ borderTop: '1px solid rgba(207,212,214,0.12)', paddingTop: 5 }} data-testid={`codex-intents-${enemy.id}`}>
                                  <div style={{ fontSize: '0.7rem', color: '#c2a069', fontWeight: 700, marginBottom: 3 }}>
                                    Ciclo de Intenções:
                                  </div>
                                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.71rem', color: '#cfd4d6', lineHeight: 1.35 }}>
                                    {enemy.intents.map((intent, idx) => (
                                      <li key={idx}>{formatIntentSummary(intent)}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : (
                                <div style={{ fontSize: '0.71rem', color: '#8f9699', fontStyle: 'italic' }} data-testid={`codex-intents-locked-${enemy.id}`}>
                                  Derrote 1× esta criatura para revelar seu ciclo de intenções.
                                </div>
                              )}
                            </>
                          ) : (
                            <div style={{ fontSize: '0.71rem', color: '#6c7377', fontStyle: 'italic' }}>
                              Enfrente esta criatura no Abismo para registrar seu rastro.
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {activeTab === 'ARCHIVE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="codex-archive-panel">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge">Cartas: {seenCardsSet.size}/{allCards.length}</span>
              <span className="badge">Relíquias Visuais: {seenRelicsSet.size}/{allRelicVisuals.length}</span>
              <span className="badge">Dádivas Divinas: {seenDivineSet.size}/{allDivineElements.length}</span>
            </div>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Cartas do Baralho ({seenCardsSet.size}/{allCards.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
                {allCards.map((card) => {
                  const seen = seenCardsSet.has(card.id);
                  return (
                    <div
                      key={card.id}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 4,
                        background: 'rgba(12, 15, 18, 0.85)',
                        border: seen
                          ? '1px solid rgba(207, 212, 214, 0.28)'
                          : '1px solid rgba(207, 212, 214, 0.1)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                        {seen ? `${card.name} (${card.costType === 'X' ? 'X' : card.cost})` : '???'}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: seen ? 'var(--text-bone)' : '#5d6366', marginTop: 2 }}>
                        {seen ? card.description : 'Carta ainda não descoberta.'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Relíquias ({seenRelicsSet.size}/{allRelicVisuals.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
                {allRelicVisuals.map((vis) => {
                  const seen = seenRelicsSet.has(vis.id);
                  return (
                    <div
                      key={vis.id}
                      style={{
                        display: 'flex',
                        gap: 8,
                        alignItems: 'center',
                        padding: '7px 10px',
                        borderRadius: 4,
                        background: 'rgba(12, 15, 18, 0.85)',
                        border: seen
                          ? '1px solid rgba(158, 125, 74, 0.35)'
                          : '1px solid rgba(207, 212, 214, 0.1)',
                      }}
                    >
                      <img
                        src={vis.iconPath}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: 28,
                          height: 28,
                          filter: seen ? 'none' : 'brightness(0) opacity(0.32)',
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                          {seen ? vis.name : '???'}
                        </div>
                        <div style={{ fontSize: '0.69rem', color: seen ? 'var(--text-bone)' : '#5d6366' }}>
                          {seen ? vis.loreText : 'Artefato desconhecido.'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Dádivas Divinas ({seenDivineSet.size}/{allDivineElements.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
                {allDivineElements.map((el) => {
                  const seen = seenDivineSet.has(el.id);
                  return (
                    <div
                      key={el.id}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 4,
                        background: 'rgba(12, 15, 18, 0.85)',
                        border: seen
                          ? '1px solid rgba(158, 125, 74, 0.4)'
                          : '1px solid rgba(207, 212, 214, 0.1)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                        {seen ? `${el.deityName} — ${el.elementName}` : '???'}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: seen ? 'var(--text-bone)' : '#5d6366', marginTop: 2 }}>
                        {seen ? el.description : 'Dádiva não revelada.'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'CHRONICLE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-chronicle-panel">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge">Vitórias Totais: {runHistory.victories}</span>
              <span className="badge">Derrotas: {runHistory.defeats}</span>
              <span className="badge">
                Mitos Vencidos: {runHistory.wonMythIds.length}/{allMyths.length}
              </span>
            </div>

            <div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-bone)', marginBottom: 8 }}>
                Progresso pelos Mitos
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                  gap: 8,
                }}
              >
                {allMyths.map((myth) => {
                  const won = runHistory.wonMythIds.includes(myth.id);
                  const bossSlain = runHistory.clearedMythIds.includes(myth.id);
                  return (
                    <div
                      key={myth.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'rgba(12, 15, 18, 0.86)',
                        border: won
                          ? '1px solid rgba(158, 125, 74, 0.7)'
                          : '1px solid rgba(207, 212, 214, 0.16)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                    >
                      <strong style={{ fontSize: '0.82rem', color: won ? '#e4e7e8' : '#898f92' }}>
                        {myth.name}
                      </strong>
                      <span style={{ fontSize: '0.72rem', color: won ? '#9e7d4a' : '#6c7377' }}>
                        {won ? 'Vitória Completa' : bossSlain ? 'Chefe Abatido' : 'Não Superado'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {runHistory.recentRuns.length > 0 && (
              <div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-bone)', marginBottom: 6 }}>
                  Jornadas Recentes
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {runHistory.recentRuns.slice(0, 8).map((entry, idx) => (
                    <div
                      key={`${entry.seed}-${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.78rem',
                        padding: '5px 8px',
                        background: 'rgba(8, 10, 12, 0.7)',
                        borderRadius: 3,
                        color: '#b2b8ba',
                      }}
                    >
                      <span>
                        {entry.victory ? 'Vitória' : 'Derrota'} • Seed {entry.seed}
                        {entry.challengePactIds.length > 0
                          ? ` • ${entry.challengePactIds.length} Pacto(s)`
                          : ''}
                      </span>
                      <span>
                        Mitos {entry.mythsCleared}/3 • {entry.battlesWon} batalhas
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
});

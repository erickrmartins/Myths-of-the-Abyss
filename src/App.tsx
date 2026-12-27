import { DeckModal } from './ui/components/DeckModal';
import { ErrorBoundary } from './ui/components/ErrorBoundary';
import { GlobalModals } from './ui/components/GlobalModals';
import { HudBar } from './ui/components/HudBar';
import { LimboAtmosphere } from './ui/components/LimboAtmosphere';
import { GameProvider, useGame } from './ui/context/GameContext';
import { CombatScreen } from './ui/screens/CombatScreen';
import { DivineChoiceScreen } from './ui/screens/DivineChoiceScreen';
import { EndRunScreen } from './ui/screens/EndRunScreen';
import { EventScreen } from './ui/screens/EventScreen';
import { MapScreen } from './ui/screens/MapScreen';
import { PreparationScreen } from './ui/screens/PreparationScreen';
import { RewardScreen } from './ui/screens/RewardScreen';
import { ShopScreen } from './ui/screens/ShopScreen';
import { StartScreen } from './ui/screens/StartScreen';

function ActiveScreenRouter() {
  const { state, pausedToStart } = useGame();

  if (pausedToStart) {
    return <StartScreen />;
  }

  switch (state.phase) {
    case 'START':
      return <StartScreen />;
    case 'MAP':
      return <MapScreen />;
    case 'COMBAT':
      return <CombatScreen />;
    case 'REWARD':
      return <RewardScreen />;
    case 'SHOP':
      return <ShopScreen />;
    case 'PREPARATION':
      return <PreparationScreen />;
    case 'DIVINE_CHOICE':
      return <DivineChoiceScreen />;
    case 'EVENT':
      return <EventScreen />;
    case 'VICTORY':
    case 'DEFEAT':
      return <EndRunScreen />;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <div className="app-shell">
          <HudBar />
          <ActiveScreenRouter />
          <DeckModal />
          <GlobalModals />
          <LimboAtmosphere />
        </div>
      </GameProvider>
    </ErrorBoundary>
  );
}

export default App;

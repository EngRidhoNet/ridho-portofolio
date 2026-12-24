import React, { Suspense, lazy, useState } from 'react';
import { SceneBoundary } from './components/three/SceneBoundary';
import { initialView, rememberView, townAvailable, type View } from './components/city/view';

const CityPage = lazy(() => import('./components/city/CityPage'));
const SimpleSite = lazy(() => import('./components/bento/SimpleSite'));

const App: React.FC = () => {
  const [view, setView] = useState<View>(initialView);

  const choose = (next: View) => {
    rememberView(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
    setView(next);
  };

  const simple = <SimpleSite onTown={townAvailable() ? () => choose('town') : undefined} />;

  return (
    <Suspense fallback={null}>
      {view === 'town' ? (
        <SceneBoundary fallback={simple}>
          <CityPage onSimple={() => choose('simple')} />
        </SceneBoundary>
      ) : (
        simple
      )}
    </Suspense>
  );
};

export default App;

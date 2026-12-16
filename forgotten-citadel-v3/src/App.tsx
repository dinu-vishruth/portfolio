import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useGame } from './game/store';
import { Interface } from './ui/Interface';
import { portfolio } from './portfolio/content';

const GameCanvas = lazy(() => import('./game/GameCanvas'));

function Failure({ message }: { message: string }) {
  useEffect(() => { useGame.setState({ sceneReady: true }); }, []);
  return <section className="failure" role="status"><p className="eyebrow">THE SCENERY COULDN’T LOAD</p><h2>My work is still here.</h2><p>{message}</p><button onClick={() => useGame.getState().openQuick()}>Quick portfolio</button><p><a href={`mailto:${portfolio.contact.email}`}>Contact Dinuvishruth</a></p></section>;
}

class GameBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state: { error: string | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  render() { return this.state.error ? <Failure message={this.state.error} /> : this.props.children; }
}

export default function App() {
  const level = useGame(s => s.level);
  const [failure, setFailure] = useState<string | null>(null);
  const onFailure = useCallback((message: string) => setFailure(message), []);
  return <div className="game">
    <div className="scene-layer">{failure ? <Failure message={failure} /> : <GameBoundary>
      <Suspense fallback={null}><GameCanvas key={level} onFailure={onFailure} /></Suspense>
    </GameBoundary>}</div>
    <Interface />
  </div>;
}

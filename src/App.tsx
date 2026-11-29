import { useCallback, useEffect, useState } from 'react';
import { CreateGameWizard } from './components/CreateGameWizard.tsx';
import { CreatorDashboard } from './components/CreatorDashboard.tsx';
import { HomePage } from './components/HomePage.tsx';
import { LeaderboardView } from './components/LeaderboardView.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PlayGameView } from './components/PlayGameView.tsx';
import { PlayLookupPage } from './components/PlayLookupPage.tsx';
import { ResultView } from './components/ResultView.tsx';

function getCurrentPath(): string {
  return window.location.pathname || '/';
}

export default function App() {
  const [path, setPath] = useState<string>(getCurrentPath);

  useEffect(() => {
    const onPopState = () => setPath(getCurrentPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const normalized = path.replace(/\/+$/, '') || '/';

  let content = <HomePage onNavigate={navigate} />;

  if (normalized === '/play') {
    content = <PlayLookupPage onNavigate={navigate} />;
  } else if (normalized === '/create') {
    content = <CreateGameWizard onNavigate={navigate} />;
  } else if (normalized.startsWith('/g/')) {
    const parts = normalized.split('/').filter(Boolean);
    const code = decodeURIComponent(parts[1] || '');
    if (parts[2] === 'leaderboard' && code) {
      content = <LeaderboardView code={code} onNavigate={navigate} />;
    } else if (code) {
      content = <PlayGameView code={code} onNavigate={navigate} />;
    }
  } else if (normalized.startsWith('/result/')) {
    const attemptId = decodeURIComponent(normalized.slice('/result/'.length));
    content = <ResultView attemptId={attemptId} onNavigate={navigate} />;
  } else if (normalized.startsWith('/manage/')) {
    const ownerToken = decodeURIComponent(normalized.slice('/manage/'.length));
    content = <CreatorDashboard ownerToken={ownerToken} onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-guessme-canvas text-[#1F1733]">
      <Navbar currentPath={normalized} onNavigate={navigate} />

      <main className="flex-1 min-w-0 w-full max-w-full">{content}</main>

      <footer className="border-t border-[rgba(109,74,255,0.1)] bg-white/75 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#584E73]">
          <p className="font-semibold text-[#1F1733]">
            GUESS ME! · Create. Share. Guess.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#1F1733] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('/play')}
              className="hover:text-[#1F1733] cursor-pointer"
            >
              Play a Game
            </button>
            <button
              type="button"
              onClick={() => navigate('/create')}
              className="hover:text-[#1F1733] cursor-pointer"
            >
              Create Game
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

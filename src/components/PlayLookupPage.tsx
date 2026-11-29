import { ArrowRight, Play, Search, Trophy } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { getThemePalette } from '../data/avatars.tsx';
import { extractGameCodeFromInput, fetchPublicGame, fetchRecentGames } from '../lib/api.ts';
import type { PublicGameSummary } from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface PlayLookupPageProps {
  onNavigate: (path: string) => void;
}

export function PlayLookupPage({ onNavigate }: PlayLookupPageProps) {
  const [input, setInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentGames, setRecentGames] = useState<PublicGameSummary[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);

  useEffect(() => {
    fetchRecentGames()
      .then(setRecentGames)
      .catch(() => setRecentGames([]))
      .finally(() => setLoadingGames(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = extractGameCodeFromInput(input);
    if (!code) {
      setError('Please enter a game code or paste a GUESS ME! link.');
      return;
    }

    setSearching(true);
    try {
      const game = await fetchPublicGame(code);
      onNavigate(`/g/${game.publicCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not find a game with that code.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-2xl mx-auto text-center mb-10">
        <p className="text-sm font-semibold text-[#EC4899] mb-2">Play a Game</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1F1733] mb-3 text-balance">
          Enter a game link or code
        </h1>
        <p className="text-[#584E73]">
          Paste the link your friend shared with you or type their short code (like{' '}
          <span className="font-mono-tabular text-[#1F1733] font-semibold">maya-quiz</span>).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto card-elevated rounded-3xl p-4 sm:p-8 mb-12 sm:mb-14">
        <label htmlFor="game-code-input" className="block text-sm font-semibold text-[#1F1733] mb-2">
          Game code or full share link
        </label>
        <div className="flex flex-col sm:flex-row gap-3 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#7E7399] absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="game-code-input"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. maya-quiz or https://.../g/maya-quiz"
              className="w-full min-w-0 pl-10 sm:pl-11 pr-4 py-3.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-sm sm:text-base text-[#1F1733] placeholder:text-[#968CB0] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[48px]"
          >
            <span>{searching ? 'Finding...' : 'Open Game'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-[#BE123C]">
            {error}
          </p>
        )}
      </form>

      {/* Public games directory */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F1733]">
            Or try a public game
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/create')}
            className="text-sm font-semibold text-[#6D4AFF] hover:underline cursor-pointer self-start sm:self-auto"
          >
            Create your own instead
          </button>
        </div>

        {loadingGames ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-elevated rounded-3xl p-6 h-44 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentGames.map((game) => {
              const palette = getThemePalette(game.themeColor);
              return (
                <div key={game.publicCode} className="card-elevated min-w-0 rounded-3xl p-5 flex flex-col justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 mb-3 min-w-0">
                      <AvatarBadge avatarId={game.creatorAvatar} size="sm" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display font-bold text-[#1F1733] leading-snug whitespace-normal wrap-anywhere">{game.title}</h3>
                        <p className="text-xs text-[#584E73] whitespace-normal wrap-anywhere mt-0.5">
                          by {game.creatorNickname} ·{' '}
                          <span className="font-mono-tabular">{game.publicCode}</span>
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#7E7399] font-mono-tabular mb-4">
                      {game.questionCount} questions · {game.totalAttempts} attempts
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/g/${game.publicCode}`)}
                      style={{ backgroundColor: palette.accent }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white rounded-xl hover:opacity-95 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/g/${game.publicCode}/leaderboard`)}
                      className="inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl cursor-pointer"
                      aria-label={`Leaderboard for ${game.title}`}
                    >
                      <Trophy className="w-4 h-4 text-[#6D4AFF]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

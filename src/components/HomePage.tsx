import { ArrowRight, Play, Plus, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { getThemePalette } from '../data/avatars.tsx';
import { fetchRecentGames, formatRelativeDate } from '../lib/api.ts';
import type { PublicGameSummary } from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [recentGames, setRecentGames] = useState<PublicGameSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroImageError, setHeroImageError] = useState(false);

  useEffect(() => {
    let active = true;
    fetchRecentGames()
      .then((games) => {
        if (active) setRecentGames(games);
      })
      .catch(() => {
        if (active) setRecentGames([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 min-w-0 flex flex-col justify-center"
          >
            <p className="text-sm font-semibold tracking-wide text-[#6D4AFF] mb-3">
              GUESS ME! · Create. Share. Guess.
            </p>
            <h1 className="font-display text-3xl min-[380px]:text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[#1F1733] leading-[1.08] text-balance wrap-anywhere mb-5">
              Create your game. Share it. See who knows you best!
            </h1>
            <p className="text-sm sm:text-lg text-[#584E73] leading-relaxed max-w-xl mb-7 sm:mb-8">
              Build a custom personality guessing game in two minutes with zero sign-up.
              Send your link to friends—anyone can jump in on their own time, test how well
              they know your habits and hot takes, and compete on one shared leaderboard.
            </p>

            {/* Two Main Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-7 sm:mb-8">
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-2xl shadow-md shadow-[#6D4AFF]/20 transition-all duration-150 cursor-pointer min-h-[48px] text-center"
              >
                <Plus className="w-5 h-5 shrink-0" />
                <span>CREATE YOUR OWN GAME</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/play')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3.5 text-sm sm:text-base font-semibold text-[#1F1733] bg-white hover:bg-[#FDF2F8] border border-[rgba(109,74,255,0.2)] rounded-2xl shadow-sm transition-all duration-150 cursor-pointer min-h-[48px] text-center"
              >
                <Play className="w-4 h-4 text-[#EC4899] fill-[#EC4899] shrink-0" />
                <span>PLAY A GAME</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#7E7399]">
              <span>No email or password</span>
              <span aria-hidden="true">·</span>
              <span>105+ ready-made questions</span>
              <span aria-hidden="true">·</span>
              <span>Play anytime at your own pace</span>
            </div>
          </motion.div>

          {/* Hero Artwork */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 min-w-0 flex"
          >
            <div className="w-full min-w-0 rounded-3xl overflow-hidden card-elevated p-3 bg-white flex flex-col">
              <div className="relative w-full aspect-[4/3] lg:flex-1 rounded-2xl overflow-hidden bg-gradient-to-br from-[#EDE9FE] via-[#FDF2F8] to-[#FFFFFF]">
                {!heroImageError ? (
                  <img
                    src="/src/assets/images/hero_guess_me_cards_1794644686077.jpg"
                    alt="Pastel personality quiz cards and lavender envelope arranged on a studio surface"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl font-display font-bold text-[#6D4AFF] mb-3">
                      ?
                    </div>
                    <p className="font-display font-bold text-lg text-[#1F1733]">GUESS ME!</p>
                    <p className="text-sm text-[#584E73]">Personality Deck & Shared Scoreboard</p>
                  </div>
                )}
              </div>
              <div className="pt-3 px-2 pb-1 flex items-center justify-between text-xs text-[#584E73]">
                <span>Pick questions · Set answers · Share link</span>
                <span className="font-mono-tabular font-semibold text-[#6D4AFF]">100% Free</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-[rgba(109,74,255,0.1)]">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1733] mb-2">
            How GUESS ME! works
          </h2>
          <p className="text-[#584E73]">
            Built for async fun—nobody has to be online at the same time or register an account.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="card-elevated rounded-3xl p-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#6D4AFF] mb-2">01. Create</p>
            <h3 className="font-display text-xl font-bold text-[#1F1733] mb-2">
              Build your question deck
            </h3>
            <p className="text-sm text-[#584E73] leading-relaxed">
              Pick a nickname and avatar, choose from 105+ curated questions or write your own,
              and lock in the answers that match you best.
            </p>
          </div>

          <div className="card-elevated rounded-3xl p-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#EC4899] mb-2">02. Share</p>
            <h3 className="font-display text-xl font-bold text-[#1F1733] mb-2">
              Send one link, keep one secret
            </h3>
            <p className="text-sm text-[#584E73] leading-relaxed">
              You get a public link to drop in group chats and a private management link so only
              you can edit questions or inspect every attempt.
            </p>
          </div>

          <div className="card-elevated rounded-3xl p-6">
            <p className="font-mono-tabular text-sm font-semibold text-[#6D4AFF] mb-2">03. Guess</p>
            <h3 className="font-display text-xl font-bold text-[#1F1733] mb-2">
              Climb the shared leaderboard
            </h3>
            <p className="text-sm text-[#584E73] leading-relaxed">
              Friends enter just a nickname, guess your answers anytime, get an instant funny
              scorecard, and see where they rank.
            </p>
          </div>
        </div>
      </section>

      {/* Recently Created Public Games */}
      <section id="recent-games" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1733] mb-2">
              Recently created public games
            </h2>
            <p className="text-[#584E73]">
              Jump into a live game right now or open its leaderboard to see top scores.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/play')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D4AFF] hover:text-[#5A38E6] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Enter a game code</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-elevated rounded-3xl p-6 h-56 animate-pulse bg-white/70" />
            ))}
          </div>
        ) : recentGames.length === 0 ? (
          <div className="card-elevated rounded-3xl p-10 text-center">
            <h3 className="font-display text-xl font-bold text-[#1F1733] mb-2">
              No public games yet
            </h3>
            <p className="text-[#584E73] mb-6">
              Be the very first to create a personality game and challenge your friends!
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/create')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl transition-colors cursor-pointer"
            >
              Create the First Game
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentGames.map((game) => {
              const palette = getThemePalette(game.themeColor);
              return (
                <article
                  key={game.publicCode}
                  className="card-elevated min-w-0 rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-3.5 mb-4 min-w-0">
                      <AvatarBadge avatarId={game.creatorAvatar} size="md" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-bold text-[#1F1733] leading-snug whitespace-normal wrap-anywhere">
                          {game.title}
                        </h3>
                        <p className="text-xs text-[#584E73] whitespace-normal wrap-anywhere mt-0.5">
                          by {game.creatorNickname} · {formatRelativeDate(game.createdAt)}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-[#584E73] leading-relaxed whitespace-normal wrap-anywhere mb-4">
                      {game.description || game.creatorBio || `Guess ${game.creatorNickname}'s answers across ${game.questionCount} questions.`}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#7E7399] pb-4 mb-4 border-b border-[rgba(109,74,255,0.08)] font-mono-tabular">
                      <span>{game.questionCount} questions</span>
                      <span aria-hidden="true">·</span>
                      <span>{game.totalAttempts} {game.totalAttempts === 1 ? 'play' : 'plays'}</span>
                      {game.highestScore !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1F1733] font-semibold">Best {game.highestScore}%</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/g/${game.publicCode}`)}
                      style={{ backgroundColor: palette.accent }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap min-h-[44px]"
                    >
                      <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/g/${game.publicCode}/leaderboard`)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                      title="View Leaderboard"
                    >
                      <Trophy className="w-4 h-4 text-[#6D4AFF] shrink-0" />
                      <span>Ranks</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

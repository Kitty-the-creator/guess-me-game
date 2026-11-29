import { ArrowLeft, Crown, Play, RefreshCw, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getThemePalette } from '../data/avatars.tsx';
import { fetchLeaderboard, formatDuration, formatRelativeDate } from '../lib/api.ts';
import type { LeaderboardResponse } from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface LeaderboardViewProps {
  code: string;
  onNavigate: (path: string) => void;
}

export function LeaderboardView({ code, onNavigate }: LeaderboardViewProps) {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetchLeaderboard(code);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Leaderboard not found.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [code]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <div className="card-elevated rounded-3xl p-10 h-64 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="card-elevated rounded-3xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#1F1733]">
            Leaderboard unavailable
          </h1>
          <p className="text-[#584E73]">{error || 'This game may have been deleted.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D4AFF] rounded-xl cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const { game, averageScore, entries } = data;
  const palette = getThemePalette(game.themeColor);
  const topEntry = entries[0] || null;
  const hasMultipleVersions = entries.some((e) => !e.isCurrentVersion);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-7 sm:py-14 space-y-6 sm:space-y-8 min-w-0">
      {/* Header Card */}
      <div
        className="w-full min-w-0 rounded-3xl p-4 sm:p-8 border"
        style={{ backgroundColor: palette.softBg, borderColor: palette.border }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 min-w-0">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <AvatarBadge avatarId={game.creatorAvatar} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#584E73] mb-0.5 wrap-anywhere">
                Shared Leaderboard · Created by {game.creatorNickname}
              </p>
              <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#1F1733] wrap-anywhere">
                {game.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#584E73] bg-white hover:bg-[#FBF9FF] border border-black/10 rounded-xl cursor-pointer min-h-[44px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {game.isActive && (
              <button
                type="button"
                onClick={() => onNavigate(`/g/${game.publicCode}`)}
                style={{ backgroundColor: palette.accent }}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl hover:opacity-95 cursor-pointer min-h-[44px]"
              >
                <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                <span>Play This Game</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 sm:mt-6">
          <div className="bg-white rounded-2xl p-4 border border-black/5 min-w-0">
            <p className="text-xs text-[#7E7399] mb-1">Highest-Scoring Player</p>
            {topEntry ? (
              <p className="font-display font-bold text-lg text-[#1F1733] flex items-center gap-2 min-w-0">
                <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span className="truncate">{topEntry.playerNickname}</span>
                <span className="font-mono-tabular text-sm text-[#6D4AFF] ml-auto shrink-0">
                  {topEntry.scorePercent}%
                </span>
              </p>
            ) : (
              <p className="text-sm font-semibold text-[#584E73]">No attempts yet</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-black/5 min-w-0">
            <p className="text-xs text-[#7E7399] mb-1">Total Attempts</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#1F1733]">
              {entries.length}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-black/5 min-w-0">
            <p className="text-xs text-[#7E7399] mb-1">Average Score</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#1F1733]">
              {averageScore !== null ? `${averageScore}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Leaderboard Rankings */}
      <div className="card-elevated rounded-3xl overflow-hidden min-w-0">
        <div className="px-4 sm:px-6 py-4 border-b border-[rgba(109,74,255,0.1)] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#6D4AFF] shrink-0" />
            <h2 className="font-display font-bold text-lg text-[#1F1733]">Player Rankings</h2>
          </div>
          <p className="text-xs text-[#7E7399]">
            Sorted by highest score · Ties ordered by fastest completion time
          </p>
        </div>

        {entries.length === 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-4">
            <p className="font-display text-lg font-bold text-[#1F1733]">
              No one has played yet!
            </p>
            <p className="text-sm text-[#584E73]">
              Be the first player to set the benchmark on {game.creatorNickname}&apos;s leaderboard.
            </p>
            {game.isActive && (
              <button
                type="button"
                onClick={() => onNavigate(`/g/${game.publicCode}`)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D4AFF] rounded-xl cursor-pointer min-h-[44px]"
              >
                Take the Quiz Now
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Rank Cards (zero horizontal scrolling) */}
            <div className="sm:hidden divide-y divide-[rgba(109,74,255,0.08)]">
              {entries.map((entry) => (
                <div key={entry.attemptId} className="p-4 flex items-start justify-between gap-3 min-w-0">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span className="font-mono-tabular font-bold text-sm text-[#6D4AFF] shrink-0 pt-0.5">
                      #{entry.rank}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-semibold text-sm text-[#1F1733] wrap-anywhere">
                        {entry.playerNickname}
                      </p>
                      <p className="text-xs text-[#7E7399] font-mono-tabular">
                        {entry.correctCount}/{entry.totalQuestions} correct · {formatDuration(entry.durationMs)} · {formatRelativeDate(entry.createdAt)}
                      </p>
                      {hasMultipleVersions && (
                        <p className="text-[11px] text-[#7E7399]">
                          {entry.isCurrentVersion
                            ? `Current (v${entry.questionVersion})`
                            : `Earlier (v${entry.questionVersion})`}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-base text-[#6D4AFF] shrink-0">
                    {entry.scorePercent}%
                  </span>
                </div>
              ))}
            </div>

            {/* Desktop Table (preserved) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(109,74,255,0.08)] text-xs font-semibold text-[#7E7399] bg-[#FBF9FF]">
                    <th className="py-3.5 px-5">Rank</th>
                    <th className="py-3.5 px-4">Player</th>
                    <th className="py-3.5 px-4 text-right">Score</th>
                    <th className="py-3.5 px-4 text-right">Correct</th>
                    <th className="py-3.5 px-4 text-right">Time</th>
                    {hasMultipleVersions && <th className="py-3.5 px-4">Edition</th>}
                    <th className="py-3.5 px-5 text-right">Played</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(109,74,255,0.08)] text-sm">
                  {entries.map((entry) => (
                    <tr key={entry.attemptId} className="hover:bg-[#FBF9FF] transition-colors">
                      <td className="py-3.5 px-5 font-mono-tabular font-bold text-[#1F1733]">
                        #{entry.rank}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#1F1733]">
                        {entry.playerNickname}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-[#6D4AFF]">
                        {entry.scorePercent}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-[#584E73]">
                        {entry.correctCount}/{entry.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-[#584E73]">
                        {formatDuration(entry.durationMs)}
                      </td>
                      {hasMultipleVersions && (
                        <td className="py-3.5 px-4 text-xs text-[#7E7399]">
                          {entry.isCurrentVersion
                            ? `Current (v${entry.questionVersion})`
                            : `Earlier (v${entry.questionVersion})`}
                        </td>
                      )}
                      <td className="py-3.5 px-5 text-right text-xs text-[#7E7399] whitespace-nowrap">
                        {formatRelativeDate(entry.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#584E73] hover:text-[#1F1733] cursor-pointer py-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to GUESS ME! Home</span>
        </button>
      </div>
    </div>
  );
}

import { Check, Copy, Plus, Share2, Trophy, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { getThemePalette } from '../data/avatars.tsx';
import { fetchAttemptResult, formatDuration } from '../lib/api.ts';
import { getScoreTierInfo, type AttemptResult } from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface ResultViewProps {
  attemptId: string;
  onNavigate: (path: string) => void;
}

export function ResultView({ attemptId, onNavigate }: ResultViewProps) {
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayScore, setDisplayScore] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAttemptResult(attemptId)
      .then((data) => {
        if (!active) return;
        setResult(data);
        setDisplayScore(0);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Result not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attemptId]);

  useEffect(() => {
    if (!result) return;
    const target = result.scorePercent;
    if (target === 0) {
      setDisplayScore(0);
      return;
    }
    let frame = 0;
    const totalFrames = 26;
    const timer = window.setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplayScore(Math.round(target * progress));
      if (frame >= totalFrames) {
        setDisplayScore(target);
        window.clearInterval(timer);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [result]);

  const handleShare = async () => {
    if (!result) return;
    const tier = getScoreTierInfo(result.scorePercent);
    const shareUrl = `${window.location.origin}/g/${result.gamePublicCode}`;
    const summary = `I scored ${result.scorePercent}% (${result.correctCount}/${result.totalQuestions}) on "${result.gameTitle}" by ${result.creatorNickname} — "${tier.title}" Try beating my score: ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="card-elevated rounded-3xl p-10 h-64 animate-pulse" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="card-elevated rounded-3xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#1F1733]">Result unavailable</h1>
          <p className="text-[#584E73]">{error || 'We could not find this result.'}</p>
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

  const tier = getScoreTierInfo(result.scorePercent);
  const palette = getThemePalette(result.themeColor);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Animated Score Reveal Card */}
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-3xl p-7 sm:p-10 text-center border shadow-sm relative overflow-hidden"
        style={{ backgroundColor: palette.softBg, borderColor: palette.border }}
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <AvatarBadge avatarId={result.creatorAvatar} size="sm" />
          <p className="text-sm text-[#584E73]">
            <strong className="text-[#1F1733]">{result.playerNickname}</strong> played{' '}
            <strong className="text-[#1F1733]">{result.creatorNickname}&apos;s</strong> game
          </p>
        </div>

        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="my-4"
        >
          <p
            className="font-display text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums"
            style={{ color: palette.accent }}
          >
            {displayScore}%
          </p>
        </motion.div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F1733] mb-2 text-balance">
          {tier.title}
        </h1>
        <p className="text-sm sm:text-base text-[#584E73] max-w-lg mx-auto mb-7">
          {tier.subtitle}
        </p>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white rounded-2xl p-4 border border-black/5 mb-7">
          <div>
            <p className="text-xs text-[#7E7399]">Total Score</p>
            <p className="font-mono-tabular text-lg font-bold text-[#1F1733]">
              {result.correctCount}/{result.totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7E7399]">Correct</p>
            <p className="font-mono-tabular text-lg font-bold text-[#059669]">
              {result.correctCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7E7399]">Incorrect</p>
            <p className="font-mono-tabular text-lg font-bold text-[#BE123C]">
              {result.incorrectCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7E7399]">Rank · Time</p>
            <p className="font-mono-tabular text-lg font-bold text-[#6D4AFF]">
              #{result.rank} · {formatDuration(result.durationMs)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleShare}
            style={{ backgroundColor: palette.accent }}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-xl hover:opacity-95 cursor-pointer"
          >
            {copiedShare ? <Copy className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedShare ? 'Result Copied!' : 'Share Your Result'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/g/${result.gamePublicCode}/leaderboard`)}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#1F1733] bg-white hover:bg-[#F6F3FF] border border-[rgba(109,74,255,0.2)] rounded-xl cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#6D4AFF]" />
            <span>View Shared Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/create')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#584E73] bg-white hover:bg-[#FDF2F8] border border-[rgba(236,72,153,0.2)] rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#EC4899]" />
            <span>Create Your Own</span>
          </button>
        </div>
      </motion.section>

      {/* Answer Key & Creator Explanations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F1733]">
            Question-by-question breakdown
          </h2>
          {result.questionVersion < result.currentGameVersion && (
            <span className="text-xs font-mono-tabular text-[#7E7399]">
              Played Edition v{result.questionVersion} (Current: v{result.currentGameVersion})
            </span>
          )}
        </div>

        <div className="space-y-3.5">
          {result.answers.map((ans, idx) => (
            <div key={idx} className="card-elevated rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-tabular text-[#7E7399] mb-1">
                    Question {idx + 1}
                  </p>
                  <h3 className="font-display font-bold text-[#1F1733] text-base sm:text-lg">
                    {ans.questionPrompt}
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    ans.isCorrect ? 'text-[#059669]' : 'text-[#BE123C]'
                  }`}
                >
                  {ans.isCorrect ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                  <span>{ans.isCorrect ? 'Correct' : 'Missed'}</span>
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
                <div
                  className={`p-3 rounded-xl border ${
                    ans.isCorrect
                      ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                      : 'bg-[#FFF1F2] border-[#FECDD3]'
                  }`}
                >
                  <p className="text-xs text-[#584E73] mb-0.5">Your guess</p>
                  <p className="font-semibold text-[#1F1733]">
                    {ans.options[ans.playerSelectedIndex]}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F4EFFF] border border-[rgba(109,74,255,0.2)]">
                  <p className="text-xs text-[#584E73] mb-0.5">
                    {result.creatorNickname}&apos;s actual answer
                  </p>
                  <p className="font-semibold text-[#1F1733]">
                    {ans.options[ans.creatorCorrectIndex]}
                  </p>
                </div>
              </div>

              {ans.explanation && (
                <p className="text-xs text-[#584E73] bg-[#FBF9FF] rounded-xl px-3.5 py-2.5 border border-[rgba(109,74,255,0.08)]">
                  <strong className="text-[#1F1733]">{result.creatorNickname}&apos;s note:</strong>{' '}
                  {ans.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

import {
  ArrowLeft,
  ArrowRight,
  Check,
  PauseCircle,
  Play,
  Send,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { getThemePalette } from '../data/avatars.tsx';
import { fetchPublicGame, startGameAttempt, submitGameAttempt } from '../lib/api.ts';
import type { PublicGameDetail, PublicQuestion } from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface PlayGameViewProps {
  code: string;
  onNavigate: (path: string) => void;
}

type PlayStage = 'LOADING' | 'ERROR' | 'INTRO' | 'PLAYING' | 'REVIEW';

export function PlayGameView({ code, onNavigate }: PlayGameViewProps) {
  const [stage, setStage] = useState<PlayStage>('LOADING');
  const [game, setGame] = useState<PublicGameDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [playerNickname, setPlayerNickname] = useState('');
  const [attemptToken, setAttemptToken] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number>(0);

  const [actionError, setActionError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setStage('LOADING');
    setLoadError(null);
    fetchPublicGame(code)
      .then((data) => {
        if (!active) return;
        setGame(data);
        setStage('INTRO');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Game not found.');
        setStage('ERROR');
      });

    return () => {
      active = false;
    };
  }, [code]);

  const handleStart = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const trimmed = playerNickname.trim();
    if (!trimmed) {
      setActionError('Please enter your nickname to begin.');
      return;
    }

    setStarting(true);
    try {
      const started = await startGameAttempt(code, trimmed);
      setAttemptToken(started.attemptToken);
      setQuestions(started.questions);
      setAnswers({});
      setCurrentIdx(0);
      setStartedAt(Date.now());
      setStage('PLAYING');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not start game.');
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (questionId: string, optIdx: number) => {
    setActionError(null);
    setAnswers((prev) => ({ ...prev, [questionId]: optIdx }));
  };

  const handleNext = () => {
    const activeQ = questions[currentIdx];
    if (!activeQ) return;
    if (answers[activeQ.id] === undefined) {
      setActionError('Choose an option before moving to the next question.');
      return;
    }
    setActionError(null);
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setStage('REVIEW');
    }
  };

  const handleFinalSubmit = async () => {
    if (!attemptToken || submitting) return;
    setActionError(null);
    setSubmitting(true);

    try {
      const durationMs = Math.max(1000, Date.now() - startedAt);
      const formattedAnswers = questions.map((q) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? 0,
      }));
      const outcome = await submitGameAttempt(code, {
        attemptToken,
        playerNickname: playerNickname.trim(),
        answers: formattedAnswers,
        durationMs,
      });
      onNavigate(`/result/${outcome.result.attemptId}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to submit answers.');
      setSubmitting(false);
    }
  };

  if (stage === 'LOADING') {
    return (
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-10 sm:py-16 min-w-0">
        <div className="card-elevated rounded-3xl p-6 sm:p-10 animate-pulse space-y-4">
          <div className="h-6 bg-[#EDE9FE] rounded-lg w-1/3" />
          <div className="h-10 bg-[#F4EFFF] rounded-xl w-3/4" />
          <div className="h-24 bg-[#FBF9FF] rounded-2xl w-full" />
        </div>
      </div>
    );
  }

  if (stage === 'ERROR' || !game) {
    return (
      <div className="w-full max-w-xl mx-auto px-3 sm:px-6 py-10 sm:py-16 text-center min-w-0">
        <div className="card-elevated rounded-3xl p-6 sm:p-10 space-y-5 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F1733]">
            Game unavailable
          </h1>
          <p className="text-[#584E73] wrap-anywhere">
            {loadError || 'This game link does not exist or may have been deleted by its creator.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/play')}
              className="w-full sm:w-auto px-5 py-3 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[44px]"
            >
              Try Another Code
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="w-full sm:w-auto px-5 py-3 text-sm font-semibold text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl cursor-pointer min-h-[44px]"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const palette = getThemePalette(game.themeColor);

  // INTRO SCREEN
  if (stage === 'INTRO') {
    return (
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-6 sm:py-14 min-w-0">
        <div
          className="w-full min-w-0 rounded-3xl p-4 sm:p-9 border shadow-sm"
          style={{ backgroundColor: palette.softBg, borderColor: palette.border }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 mb-5 sm:mb-6 min-w-0">
            <AvatarBadge avatarId={game.creatorAvatar} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#584E73] mb-0.5 wrap-anywhere">
                {game.creatorNickname} challenges you
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F1733] text-balance wrap-anywhere">
                {game.title}
              </h1>
            </div>
          </div>

          {(game.description || game.creatorBio) && (
            <div className="bg-white/85 rounded-2xl p-3.5 sm:p-4 mb-5 sm:mb-6 space-y-1.5 border border-black/5 min-w-0">
              {game.description && (
                <p className="text-sm text-[#1F1733] font-medium wrap-anywhere">{game.description}</p>
              )}
              {game.creatorBio && (
                <p className="text-xs text-[#584E73] wrap-anywhere">About {game.creatorNickname}: {game.creatorBio}</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular text-[#584E73] mb-5 sm:mb-6">
            <span>{game.questionCount} questions</span>
            <span aria-hidden="true">·</span>
            <span>{game.totalAttempts} {game.totalAttempts === 1 ? 'attempt' : 'attempts'}</span>
            {game.highestScore !== null && game.topPlayer && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#1F1733] wrap-anywhere">
                  Leader: {game.topPlayer} ({game.highestScore}%)
                </span>
              </>
            )}
          </div>

          {!game.isActive ? (
            <div className="bg-white rounded-2xl p-5 sm:p-6 text-center space-y-3 border border-black/5">
              <PauseCircle className="w-8 h-8 text-[#DB2777] mx-auto" />
              <h2 className="font-display text-lg font-bold text-[#1F1733]">
                This game is currently paused
              </h2>
              <p className="text-sm text-[#584E73]">
                {game.creatorNickname} temporarily paused new entries, but you can still check out
                the existing scoreboard.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(`/g/${game.publicCode}/leaderboard`)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#6D4AFF] rounded-xl cursor-pointer min-h-[44px]"
              >
                <Trophy className="w-4 h-4" />
                <span>View Leaderboard</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleStart} className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 min-w-0">
              <div className="min-w-0">
                <label htmlFor="player-nickname" className="block text-sm font-semibold text-[#1F1733] mb-2">
                  Enter your nickname to play
                </label>
                <input
                  id="player-nickname"
                  type="text"
                  maxLength={30}
                  value={playerNickname}
                  onChange={(e) => {
                    setPlayerNickname(e.target.value);
                    if (actionError) setActionError(null);
                  }}
                  placeholder="Your nickname (e.g. Jordan)"
                  className="w-full min-w-0 px-3.5 sm:px-4 py-3.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-base text-[#1F1733] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />
              </div>

              {actionError && (
                <p role="alert" className="text-sm font-medium text-[#BE123C]">
                  {actionError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="submit"
                  disabled={starting}
                  style={{ backgroundColor: palette.accent }}
                  className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 text-sm font-semibold text-white rounded-xl hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer min-h-[48px]"
                >
                  <Play className="w-4 h-4 fill-white shrink-0" />
                  <span>{starting ? 'Starting...' : 'Start Game'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`/g/${game.publicCode}/leaderboard`)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[48px]"
                >
                  <Trophy className="w-4 h-4 text-[#6D4AFF] shrink-0" />
                  <span>Leaderboard</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // PLAYING QUESTIONS ONE AT A TIME
  if (stage === 'PLAYING') {
    const activeQ = questions[currentIdx];
    const progressPercent = Math.round(((currentIdx + 1) / questions.length) * 100);
    const chosen = activeQ ? answers[activeQ.id] : undefined;

    return (
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-6 sm:py-12 min-w-0">
        {/* Progress Header */}
        <div className="mb-5 sm:mb-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#584E73] mb-2 min-w-0">
            <span className="min-w-0 wrap-anywhere">
              Playing <strong className="text-[#1F1733]">{game.title}</strong> as{' '}
              <strong className="text-[#1F1733]">{playerNickname}</strong>
            </span>
            <span className="font-mono-tabular font-semibold text-[#6D4AFF] shrink-0">
              {currentIdx + 1} / {questions.length}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[rgba(109,74,255,0.12)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: palette.accent,
              }}
            />
          </div>
        </div>

        {/* Question Card */}
        {activeQ && (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeQ.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full min-w-0 card-elevated rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#7E7399] mb-1.5 sm:mb-2">
                  Question {currentIdx + 1} · {activeQ.category}
                </p>
                <h2 className="font-display text-lg sm:text-2xl font-extrabold text-[#1F1733] leading-snug wrap-anywhere">
                  {activeQ.prompt}
                </h2>
              </div>

              <div className="space-y-2.5 sm:space-y-3 w-full min-w-0">
                {activeQ.options.map((opt, idx) => {
                  const isSelected = chosen === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(activeQ.id, idx)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: palette.softBg,
                              borderColor: palette.accent,
                            }
                          : undefined
                      }
                      className={`w-full min-w-0 text-left px-3 py-3 sm:px-4 sm:py-3.5 rounded-2xl border transition-all duration-150 flex items-start sm:items-center gap-2.5 sm:gap-3.5 cursor-pointer min-h-[48px] ${
                        isSelected
                          ? 'shadow-sm ring-1 ring-black/5'
                          : 'bg-[#FBF9FF] border-[rgba(109,74,255,0.12)] hover:bg-white hover:border-[rgba(109,74,255,0.3)]'
                      }`}
                    >
                      <span
                        style={
                          isSelected
                            ? { backgroundColor: palette.accent, color: '#FFFFFF' }
                            : undefined
                        }
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-colors ${
                          isSelected ? '' : 'bg-white text-[#584E73] border border-[rgba(109,74,255,0.16)]'
                        }`}
                      >
                        {isSelected ? <Check className="w-4 h-4" /> : String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1 min-w-0 text-sm sm:text-base font-medium text-[#1F1733] leading-snug wrap-anywhere text-left">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {actionError && (
                <p role="alert" className="text-sm font-medium text-[#BE123C]">
                  {actionError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => {
                    setActionError(null);
                    setCurrentIdx((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#584E73] bg-[#F6F3FF] hover:bg-[#EDE9FE] disabled:opacity-40 rounded-xl cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  style={{ backgroundColor: palette.accent }}
                  className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-semibold text-white rounded-xl hover:opacity-95 transition-opacity cursor-pointer min-h-[44px]"
                >
                  <span>{currentIdx === questions.length - 1 ? 'Review Answers' : 'Next'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    );
  }

  // REVIEW BEFORE FINAL SUBMISSION
  return (
    <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-6 sm:py-12 space-y-5 sm:space-y-6 min-w-0">
      <div className="card-elevated rounded-2xl sm:rounded-3xl p-4 sm:p-8 min-w-0">
        <p className="text-xs font-semibold text-[#6D4AFF] mb-1">Almost done!</p>
        <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#1F1733] mb-2 wrap-anywhere">
          Review your answers before submitting
        </h1>
        <p className="text-sm text-[#584E73]">
          Click any question below if you want to change your guess before locking in your score.
        </p>
      </div>

      <div className="space-y-3 w-full min-w-0">
        {questions.map((q, idx) => {
          const pickedIdx = answers[q.id];
          const pickedLabel = pickedIdx !== undefined ? q.options[pickedIdx] : 'Not answered';
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIdx(idx);
                setStage('PLAYING');
              }}
              className="w-full min-w-0 text-left card-elevated rounded-2xl p-4 sm:p-5 hover:border-[#6D4AFF] transition-colors cursor-pointer flex items-start sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs text-[#7E7399] wrap-anywhere leading-snug">
                  Q{idx + 1} · {q.prompt}
                </p>
                <p className="text-sm font-semibold text-[#1F1733] wrap-anywhere leading-snug">
                  Your pick: <span className="text-[#6D4AFF]">{pickedLabel}</span>
                </p>
              </div>
              <span className="text-xs font-semibold text-[#6D4AFF] shrink-0 pt-0.5 sm:pt-0">Edit</span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <p role="alert" className="text-sm font-medium text-[#BE123C]">
          {actionError}
        </p>
      )}

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            setCurrentIdx(questions.length - 1);
            setStage('PLAYING');
          }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#584E73] bg-white border border-[rgba(109,74,255,0.18)] rounded-xl cursor-pointer min-h-[48px]"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Questions</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={handleFinalSubmit}
          style={{ backgroundColor: palette.accent }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white rounded-xl hover:opacity-95 disabled:opacity-60 shadow-md cursor-pointer min-h-[48px]"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>{submitting ? 'Scoring...' : 'Submit Final Answers'}</span>
        </button>
      </div>
    </div>
  );
}

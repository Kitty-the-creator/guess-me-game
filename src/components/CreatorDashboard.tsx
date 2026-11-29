import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AVATAR_OPTIONS, getThemePalette, THEME_PALETTES } from '../data/avatars.tsx';
import { QUESTION_BANK } from '../data/questionBank.ts';
import {
  deleteCreatorGame,
  fetchCreatorDashboard,
  formatDuration,
  formatRelativeDate,
  toggleCreatorGameStatus,
  updateCreatorGame,
} from '../lib/api.ts';
import { AutoGrowTextarea } from './AutoGrowTextarea.tsx';
import type {
  CreatorDashboardData,
  CreatorDraftQuestion,
  ThemeColorId,
} from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface CreatorDashboardProps {
  ownerToken: string;
  onNavigate: (path: string) => void;
}

type DashboardTab = 'attempts' | 'questions' | 'settings';

export function CreatorDashboard({ ownerToken, onNavigate }: CreatorDashboardProps) {
  const [data, setData] = useState<CreatorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<DashboardTab>('attempts');

  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
  const [copiedPublic, setCopiedPublic] = useState(false);

  // Editable state
  const [creatorNickname, setCreatorNickname] = useState('');
  const [creatorAvatar, setCreatorAvatar] = useState('av-lavender-bunny');
  const [creatorBio, setCreatorBio] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [themeColor, setThemeColor] = useState<ThemeColorId>('lavender');
  const [questions, setQuestions] = useState<CreatorDraftQuestion[]>([]);

  const [showBankPicker, setShowBankPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const syncFormState = (d: CreatorDashboardData) => {
    setCreatorNickname(d.game.creatorNickname);
    setCreatorAvatar(d.game.creatorAvatar);
    setCreatorBio(d.game.creatorBio);
    setTitle(d.game.title);
    setDescription(d.game.description);
    setThemeColor(d.game.themeColor);
    setQuestions(
      d.questions.map((q) => ({
        id: q.id,
        category: (q.category as CreatorDraftQuestion['category']) || 'Custom',
        prompt: q.prompt,
        options: [...q.options],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      }))
    );
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCreatorDashboard(ownerToken)
      .then((d) => {
        if (!active) return;
        setData(d);
        syncFormState(d);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Invalid private management link.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerToken]);

  const handleCopyPublic = async () => {
    if (!data) return;
    const url = `${window.location.origin}/g/${data.game.publicCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPublic(true);
      setTimeout(() => setCopiedPublic(false), 2200);
    } catch {
      // Ignore
    }
  };

  const handleSaveChanges = async (includeQuestions: boolean) => {
    if (!data) return;
    setActionError(null);
    setSaveMessage(null);

    if (includeQuestions) {
      if (questions.length < 1) {
        setActionError('Your game must have at least 1 question.');
        return;
      }
      for (let i = 0; i < questions.length; i++) {
        if (questions[i].prompt.trim().length < 3) {
          setActionError(`Question ${i + 1} needs a prompt.`);
          return;
        }
        if (questions[i].correctIndex === null) {
          setActionError(`Please select the correct answer for Question ${i + 1}.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const updated = await updateCreatorGame(ownerToken, {
        creatorNickname: creatorNickname.trim(),
        creatorAvatar,
        creatorBio: creatorBio.trim(),
        title: title.trim(),
        description: description.trim(),
        themeColor,
        questions: (includeQuestions
          ? questions
          : data.questions.map((q) => ({
              category: q.category,
              prompt: q.prompt,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            }))
        ).map((q) => ({
          category: q.category,
          prompt: q.prompt.trim(),
          options: q.options.map((o) => o.trim()),
          correctIndex: q.correctIndex as number,
          explanation: (q.explanation || '').trim(),
        })),
      });
      setData(updated);
      syncFormState(updated);
      setSaveMessage('Changes saved! Previous attempt scores remain preserved.');
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!data) return;
    try {
      const updated = await toggleCreatorGameStatus(ownerToken, !data.game.isActive);
      setData(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update game status.');
    }
  };

  const handleDeleteGame = async () => {
    setDeleting(true);
    try {
      await deleteCreatorGame(ownerToken);
      onNavigate('/');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete game.');
      setDeleting(false);
    }
  };

  const addCustomQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        category: 'Custom',
        prompt: '',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: 0,
        explanation: '',
      },
    ]);
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
        <div className="card-elevated rounded-3xl p-10 h-64 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="card-elevated rounded-3xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#1F1733]">
            Management link invalid
          </h1>
          <p className="text-[#584E73]">
            {error || 'This private creator dashboard link does not exist or the game was deleted.'}
          </p>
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

  const { game, averageScore, attempts } = data;
  const palette = getThemePalette(game.themeColor);
  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/g/${game.publicCode}`;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-12 space-y-6 sm:space-y-8 min-w-0">
      {/* Header */}
      <div className="card-elevated rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 min-w-0">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <AvatarBadge avatarId={game.creatorAvatar} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#DB2777] mb-0.5 wrap-anywhere">
                Private Creator Dashboard · Never share this page URL
              </p>
              <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#1F1733] wrap-anywhere">
                {game.title}
              </h1>
              <p className="text-xs text-[#584E73] mt-0.5 wrap-anywhere">
                Code: <span className="font-mono-tabular font-semibold">{game.publicCode}</span> ·
                Edition v{game.questionVersion} ·{' '}
                <span className={game.isActive ? 'text-[#059669] font-semibold' : 'text-[#BE123C] font-semibold'}>
                  {game.isActive ? 'Active' : 'Paused'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyPublic}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[44px]"
            >
              {copiedPublic ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              <span>{copiedPublic ? 'Public Link Copied!' : 'Copy Public Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/g/${game.publicCode}`)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl cursor-pointer min-h-[44px]"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>View Game</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/g/${game.publicCode}/leaderboard`)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#1F1733] bg-[#F6F3FF] hover:bg-[#EDE9FE] rounded-xl cursor-pointer min-h-[44px]"
            >
              <Trophy className="w-4 h-4 text-[#6D4AFF] shrink-0" />
              <span>Leaderboard</span>
            </button>
          </div>
        </div>

        {/* Shareable link display */}
        <div className="bg-[#FBF9FF] rounded-2xl p-3.5 border border-[rgba(109,74,255,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs min-w-0">
          <span className="text-[#584E73] font-medium shrink-0">Public player URL:</span>
          <span className="font-mono-tabular text-[#1F1733] break-all">{publicUrl}</span>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl p-4 bg-[#F6F3FF]">
            <p className="text-xs text-[#584E73]">Total Plays</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#1F1733]">{attempts.length}</p>
          </div>
          <div className="rounded-2xl p-4 bg-[#FDF2F8]">
            <p className="text-xs text-[#584E73]">Average Score</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#1F1733]">
              {averageScore !== null ? `${averageScore}%` : '—'}
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-[#F6F3FF]">
            <p className="text-xs text-[#584E73]">Highest Score</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#6D4AFF]">
              {game.highestScore !== null ? `${game.highestScore}%` : '—'}
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-[#FDF2F8]">
            <p className="text-xs text-[#584E73]">Questions</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#1F1733]">
              {data.questions.length}
            </p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setTab('attempts')}
          className={`px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[44px] ${
            tab === 'attempts'
              ? 'bg-[#1F1733] text-white'
              : 'bg-white text-[#584E73] hover:text-[#1F1733] border border-[rgba(109,74,255,0.12)]'
          }`}
        >
          Player Attempts & Leaderboard ({attempts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('questions')}
          className={`px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[44px] ${
            tab === 'questions'
              ? 'bg-[#1F1733] text-white'
              : 'bg-white text-[#584E73] hover:text-[#1F1733] border border-[rgba(109,74,255,0.12)]'
          }`}
        >
          Edit Questions & Answers ({questions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[44px] ${
            tab === 'settings'
              ? 'bg-[#1F1733] text-white'
              : 'bg-white text-[#584E73] hover:text-[#1F1733] border border-[rgba(109,74,255,0.12)]'
          }`}
        >
          Game Settings & Controls
        </button>
      </div>

      {actionError && (
        <div role="alert" className="rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm font-medium text-[#BE123C] wrap-anywhere">
          {actionError}
        </div>
      )}
      {saveMessage && (
        <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-sm font-medium text-[#047857] wrap-anywhere">
          {saveMessage}
        </div>
      )}

      {/* TAB 1: ATTEMPTS & LEADERBOARD */}
      {tab === 'attempts' && (
        <div className="space-y-4 min-w-0">
          {attempts.length === 0 ? (
            <div className="card-elevated rounded-3xl p-8 sm:p-10 text-center space-y-3">
              <h2 className="font-display text-xl font-bold text-[#1F1733]">No attempts yet</h2>
              <p className="text-sm text-[#584E73]">
                Copy your public link above and send it to friends—every completed attempt will
                appear here immediately.
              </p>
            </div>
          ) : (
            attempts.map((attempt) => {
              const isOpen = expandedAttemptId === attempt.attemptId;
              return (
                <div key={attempt.attemptId} className="card-elevated rounded-2xl overflow-hidden min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAttemptId(isOpen ? null : attempt.attemptId)
                    }
                    className="w-full px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#FBF9FF] transition-colors cursor-pointer min-w-0"
                  >
                    <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <span className="font-mono-tabular font-bold text-sm text-[#6D4AFF] w-8 shrink-0">
                        #{attempt.rank}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-bold text-[#1F1733] wrap-anywhere">
                          {attempt.playerNickname}
                        </p>
                        <p className="text-xs text-[#7E7399] wrap-anywhere">
                          {formatRelativeDate(attempt.createdAt)} ·{' '}
                          {formatDuration(attempt.durationMs)} ·{' '}
                          {attempt.isCurrentVersion
                            ? `Current edition (v${attempt.questionVersion})`
                            : `Earlier edition (v${attempt.questionVersion} — historical score preserved)`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto shrink-0">
                      <div className="text-right">
                        <p className="font-mono-tabular text-lg font-bold text-[#1F1733]">
                          {attempt.scorePercent}%
                        </p>
                        <p className="font-mono-tabular text-xs text-[#584E73]">
                          {attempt.correctCount}/{attempt.totalQuestions} correct
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#584E73]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#584E73]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-[rgba(109,74,255,0.08)] bg-[#FBF9FF] space-y-2.5 min-w-0">
                      {attempt.answers.map((ans, idx) => (
                        <div
                          key={idx}
                          className="bg-white rounded-xl p-3.5 border border-[rgba(109,74,255,0.1)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs min-w-0"
                        >
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <p className="font-semibold text-[#1F1733] wrap-anywhere">
                              Q{idx + 1}. {ans.questionPrompt}
                            </p>
                            <p className="text-[#584E73] wrap-anywhere">
                              Picked:{' '}
                              <span className={ans.isCorrect ? 'text-[#059669] font-semibold' : 'text-[#BE123C] font-semibold'}>
                                {ans.options[ans.playerSelectedIndex]}
                              </span>
                              {!ans.isCorrect && (
                                <span className="text-[#584E73]">
                                  {' '}· Your answer: <strong>{ans.options[ans.creatorCorrectIndex]}</strong>
                                </span>
                              )}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                              ans.isCorrect ? 'text-[#059669]' : 'text-[#BE123C]'
                            }`}
                          >
                            {ans.isCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                            <span>{ans.isCorrect ? 'Correct' : 'Wrong'}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: EDIT QUESTIONS & ANSWERS */}
      {tab === 'questions' && (
        <div className="space-y-5 min-w-0">
          <div className="rounded-2xl p-4 bg-[#F4EFFF] border border-[rgba(109,74,255,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            <p className="text-xs text-[#1F1733] wrap-anywhere">
              Editing questions or answer keys increments your game edition (currently{' '}
              <strong className="font-mono-tabular">v{game.questionVersion}</strong>). Previous
              player attempts and scores are preserved cleanly and labeled with their original edition.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowBankPicker((v) => !v)}
                className="px-3.5 py-2 text-xs font-semibold text-[#6D4AFF] bg-white rounded-xl border border-[rgba(109,74,255,0.2)] cursor-pointer min-h-[40px]"
              >
                {showBankPicker ? 'Close Bank' : '+ From Question Bank'}
              </button>
              <button
                type="button"
                onClick={addCustomQuestion}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F1733] rounded-xl cursor-pointer min-h-[40px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom</span>
              </button>
            </div>
          </div>

          {showBankPicker && (
            <div className="card-elevated rounded-3xl p-4 sm:p-5 space-y-3 min-w-0 w-full max-w-full">
              <p className="text-sm font-bold text-[#1F1733]">Click any question to append to your game</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:max-h-80 sm:overflow-y-auto min-w-0 w-full max-w-full">
                {QUESTION_BANK.slice(0, 40).map((bq) => (
                  <button
                    key={bq.id}
                    type="button"
                    onClick={() => {
                      setQuestions((prev) => [
                        ...prev,
                        {
                          id: `${bq.id}-${Date.now()}`,
                          category: bq.category,
                          prompt: bq.prompt,
                          options: [...bq.options],
                          correctIndex: 0,
                          explanation: '',
                        },
                      ]);
                      setShowBankPicker(false);
                    }}
                    className="w-full max-w-full min-w-0 text-left whitespace-normal p-3.5 rounded-2xl bg-[#FBF9FF] hover:bg-[#F4EFFF] border border-[rgba(109,74,255,0.12)] text-xs sm:text-sm cursor-pointer flex flex-col items-stretch gap-1.5"
                  >
                    <p className="text-[11px] text-[#7E7399] text-left whitespace-normal wrap-anywhere">{bq.category}</p>
                    <p className="font-semibold text-[#1F1733] leading-snug text-left whitespace-normal wrap-anywhere">{bq.prompt}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {questions.map((q, qIdx) => (
            <div key={q.id} className="card-elevated rounded-3xl p-4 sm:p-7 space-y-5 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 min-w-0">
                <div className="flex-1 min-w-0 space-y-2.5">
                  <p className="text-xs sm:text-sm font-mono-tabular text-[#6D4AFF] font-semibold">
                    Question {qIdx + 1} · {q.category}
                  </p>
                  <AutoGrowTextarea
                    value={q.prompt}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, idx) =>
                          idx === qIdx ? { ...item, prompt: e.target.value } : item
                        )
                      )
                    }
                    className="w-full min-w-0 max-w-full px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.16)] font-display font-bold text-base sm:text-xl leading-snug text-[#1F1733] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => moveQuestion(qIdx, -1)}
                    className="p-2 rounded-lg text-[#584E73] hover:bg-[#F4EFFF] disabled:opacity-30 cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                    aria-label="Move question up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={qIdx === questions.length - 1}
                    onClick={() => moveQuestion(qIdx, 1)}
                    className="p-2 rounded-lg text-[#584E73] hover:bg-[#F4EFFF] disabled:opacity-30 cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                    aria-label="Move question down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={questions.length <= 1}
                    onClick={() =>
                      setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                    }
                    className="p-2 rounded-lg text-[#BE123C] hover:bg-[#FFF1F2] disabled:opacity-30 cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                    aria-label="Delete question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5 min-w-0 w-full max-w-full">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = q.correctIndex === optIdx;
                  return (
                    <div
                      key={optIdx}
                      className={`flex items-start gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-2xl min-w-0 w-full max-w-full min-h-[60px] transition-colors ${
                        isCorrect
                          ? 'bg-[#F4EFFF] border-2 border-[#6D4AFF] shadow-sm'
                          : 'bg-[#FBF9FF] border border-[rgba(109,74,255,0.14)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx ? { ...item, correctIndex: optIdx } : item
                            )
                          )
                        }
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer flex items-center justify-center transition-colors ${
                          isCorrect
                            ? 'bg-[#6D4AFF] text-white'
                            : 'bg-white text-[#584E73] border border-[rgba(109,74,255,0.2)] hover:border-[#6D4AFF]'
                        }`}
                        aria-label={`Mark option ${String.fromCharCode(65 + optIdx)} as correct answer`}
                      >
                        {isCorrect ? <Check className="w-4 h-4" /> : String.fromCharCode(65 + optIdx)}
                      </button>
                      <AutoGrowTextarea
                        value={opt}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, idx) => {
                              if (idx !== qIdx) return item;
                              const nextOpts = [...item.options];
                              nextOpts[optIdx] = e.target.value;
                              return { ...item, options: nextOpts };
                            })
                          )
                        }
                        className="flex-1 min-w-0 w-full max-w-full bg-transparent text-sm sm:text-base font-medium text-[#1F1733] leading-snug focus:outline-none py-1.5"
                      />
                    </div>
                  );
                })}
              </div>

              <AutoGrowTextarea
                value={q.explanation}
                onChange={(e) =>
                  setQuestions((prev) =>
                    prev.map((item, idx) =>
                      idx === qIdx ? { ...item, explanation: e.target.value } : item
                    )
                  )
                }
                placeholder="Optional note/explanation..."
                className="w-full min-w-0 max-w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.12)] text-xs sm:text-sm text-[#584E73] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
              />
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveChanges(true)}
              style={{ backgroundColor: palette.accent }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-md min-h-[48px]"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{saving ? 'Saving...' : 'Save Questions & Answers'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS & CONTROLS */}
      {tab === 'settings' && (
        <div className="space-y-5 sm:space-y-6 min-w-0">
          <div className="card-elevated rounded-3xl p-4 sm:p-8 space-y-5 min-w-0">
            <h2 className="font-display text-xl font-bold text-[#1F1733]">
              Edit game details
            </h2>

            <div className="grid sm:grid-cols-2 gap-4 min-w-0">
              <div className="min-w-0">
                <label className="block text-sm font-semibold text-[#1F1733] mb-1.5">
                  Creator nickname
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={creatorNickname}
                  onChange={(e) => setCreatorNickname(e.target.value)}
                  className="w-full min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-sm font-semibold text-[#1F1733] mb-1.5">
                  Game title
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-sm"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="block text-sm font-semibold text-[#1F1733] mb-1.5">
                Game description
              </label>
              <textarea
                rows={2}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-sm resize-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-sm font-semibold text-[#1F1733] mb-1.5">
                Creator bio
              </label>
              <input
                type="text"
                maxLength={200}
                value={creatorBio}
                onChange={(e) => setCreatorBio(e.target.value)}
                className="w-full min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-sm"
              />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1733] mb-2">Avatar</p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setCreatorAvatar(av.id)}
                    className={`p-1.5 rounded-xl border cursor-pointer ${
                      creatorAvatar === av.id
                        ? 'border-[#6D4AFF] bg-[#F4EFFF]'
                        : 'border-transparent bg-[#FBF9FF]'
                    }`}
                  >
                    <AvatarBadge avatarId={av.id} size="sm" />
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1733] mb-2">Theme colour</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(THEME_PALETTES) as ThemeColorId[]).map((tid) => {
                  const p = THEME_PALETTES[tid];
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setThemeColor(tid)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer min-h-[40px] ${
                        themeColor === tid
                          ? 'border-[#1F1733] bg-white'
                          : 'border-[rgba(109,74,255,0.15)] bg-[#FBF9FF]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-md shrink-0" style={{ backgroundColor: p.swatch }} />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveChanges(false)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[46px]"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>{saving ? 'Saving...' : 'Save Game Details'}</span>
              </button>
            </div>
          </div>

          {/* Pause / Delete Controls */}
          <div className="card-elevated rounded-3xl p-4 sm:p-8 space-y-5 min-w-0">
            <h2 className="font-display text-xl font-bold text-[#1F1733]">
              Visibility & deletion
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[rgba(109,74,255,0.1)] min-w-0">
              <div className="min-w-0">
                <p className="font-semibold text-[#1F1733]">
                  {game.isActive ? 'Pause new submissions' : 'Resume game'}
                </p>
                <p className="text-xs text-[#584E73] wrap-anywhere">
                  {game.isActive
                    ? 'Disable new players from starting this quiz while keeping the leaderboard visible.'
                    : 'Re-enable this game so friends can play and submit scores again.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleStatus}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-[rgba(109,74,255,0.2)] bg-[#FBF9FF] hover:bg-[#F4EFFF] text-[#1F1733] cursor-pointer shrink-0 min-h-[44px]"
              >
                {game.isActive ? (
                  <>
                    <PauseCircle className="w-4 h-4 text-[#DB2777] shrink-0" />
                    <span>Pause Game</span>
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4 text-[#059669] shrink-0" />
                    <span>Enable Game</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
              <div className="min-w-0">
                <p className="font-semibold text-[#BE123C]">Delete this game permanently</p>
                <p className="text-xs text-[#584E73] wrap-anywhere">
                  Removes the public game link, leaderboard, and all attempts immediately.
                </p>
              </div>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] rounded-xl cursor-pointer shrink-0 min-h-[44px]"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Delete Game</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs font-semibold text-[#584E73] bg-[#FBF9FF] rounded-xl cursor-pointer min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteGame}
                    className="flex-1 sm:flex-initial px-4 py-2.5 text-xs font-semibold text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-xl cursor-pointer min-h-[44px]"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

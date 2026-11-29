import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Eye,
  KeyRound,
  Plus,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AVATAR_OPTIONS, getThemePalette, THEME_PALETTES } from '../data/avatars.tsx';
import { QUESTION_BANK, QUESTION_CATEGORIES } from '../data/questionBank.ts';
import { createNewGame } from '../lib/api.ts';
import { AutoGrowTextarea } from './AutoGrowTextarea.tsx';
import type {
  BankQuestion,
  CreateGameResponse,
  CreatorDraftQuestion,
  QuestionCategory,
  ThemeColorId,
} from '../shared/types.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface CreateGameWizardProps {
  onNavigate: (path: string) => void;
}

const STEPS = [
  { num: 1, label: 'Profile' },
  { num: 2, label: 'Pick Questions' },
  { num: 3, label: 'Your Answers' },
  { num: 4, label: 'Customize & Preview' },
  { num: 5, label: 'Publish' },
];

export function CreateGameWizard({ onNavigate }: CreateGameWizardProps) {
  const [step, setStep] = useState(1);

  // Step 1: Profile
  const [creatorNickname, setCreatorNickname] = useState('');
  const [creatorAvatar, setCreatorAvatar] = useState(AVATAR_OPTIONS[0].id);
  const [creatorBio, setCreatorBio] = useState('');

  // Step 2 & 3: Questions & Answers
  const [selectedCategory, setSelectedCategory] = useState<QuestionCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [deck, setDeck] = useState<CreatorDraftQuestion[]>([]);

  // Custom question modal/inline builder
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [customOptions, setCustomOptions] = useState(['', '', '', '']);
  const [customCorrect, setCustomCorrect] = useState<number>(0);
  const [customExplanation, setCustomExplanation] = useState('');

  // Step 4: Customize
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [themeColor, setThemeColor] = useState<ThemeColorId>('lavender');
  const [targetCount, setTargetCount] = useState<number>(8);
  const [previewQuestionIdx, setPreviewQuestionIdx] = useState(0);

  // Step 5: Published result
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<CreateGameResponse | null>(null);
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [copiedOwner, setCopiedOwner] = useState(false);

  const filteredBank = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QUESTION_BANK.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  const deckIds = useMemo(() => new Set(deck.map((d) => d.id)), [deck]);

  const toggleBankQuestion = (q: BankQuestion) => {
    setError(null);
    if (deckIds.has(q.id)) {
      setDeck((prev) => prev.filter((item) => item.id !== q.id));
    } else {
      setDeck((prev) => [
        ...prev,
        {
          id: q.id,
          category: q.category,
          prompt: q.prompt,
          options: [...q.options],
          correctIndex: null,
          explanation: '',
          isCustom: false,
        },
      ]);
    }
  };

  const handleAutoPick = (count: number) => {
    setError(null);
    const chosen: CreatorDraftQuestion[] = [];
    const perCat = Math.max(1, Math.floor(count / QUESTION_CATEGORIES.length));
    const shuffledAll = [...QUESTION_BANK].sort(() => Math.random() - 0.5);

    for (const cat of QUESTION_CATEGORIES) {
      const catItems = shuffledAll.filter((q) => q.category === cat).slice(0, perCat);
      for (const item of catItems) {
        if (chosen.length < count) {
          chosen.push({
            id: item.id,
            category: item.category,
            prompt: item.prompt,
            options: [...item.options],
            correctIndex: null,
            explanation: '',
            isCustom: false,
          });
        }
      }
    }

    const usedIds = new Set(chosen.map((c) => c.id));
    for (const item of shuffledAll) {
      if (chosen.length >= count) break;
      if (!usedIds.has(item.id)) {
        chosen.push({
          id: item.id,
          category: item.category,
          prompt: item.prompt,
          options: [...item.options],
          correctIndex: null,
          explanation: '',
          isCustom: false,
        });
      }
    }

    setDeck(chosen);
    setTargetCount(chosen.length);
  };

  const handleAddCustomQuestion = () => {
    const cleanPrompt = customPrompt.trim();
    const cleanOpts = customOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanPrompt.length < 3) {
      setError('Custom question needs at least 3 characters.');
      return;
    }
    if (cleanOpts.length < 2) {
      setError('Custom question needs at least 2 answer options.');
      return;
    }
    const safeCorrect = customCorrect < cleanOpts.length ? customCorrect : 0;
    const newItem: CreatorDraftQuestion = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'Custom',
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: safeCorrect,
      explanation: customExplanation.trim(),
      isCustom: true,
    };

    setDeck((prev) => [...prev, newItem]);
    setCustomPrompt('');
    setCustomOptions(['', '', '', '']);
    setCustomCorrect(0);
    setCustomExplanation('');
    setShowCustomForm(false);
    setError(null);
  };

  const updateDeckItem = (index: number, patch: Partial<CreatorDraftQuestion>) => {
    setDeck((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const updateOptionText = (qIdx: number, optIdx: number, val: string) => {
    setDeck((prev) =>
      prev.map((item, idx) => {
        if (idx !== qIdx) return item;
        const nextOpts = [...item.options];
        nextOpts[optIdx] = val;
        return { ...item, options: nextOpts };
      })
    );
  };

  const addOptionToQuestion = (qIdx: number) => {
    setDeck((prev) =>
      prev.map((item, idx) => {
        if (idx !== qIdx || item.options.length >= 6) return item;
        return { ...item, options: [...item.options, `Option ${item.options.length + 1}`] };
      })
    );
  };

  const removeOptionFromQuestion = (qIdx: number, optIdx: number) => {
    setDeck((prev) =>
      prev.map((item, idx) => {
        if (idx !== qIdx || item.options.length <= 2) return item;
        const nextOpts = item.options.filter((_, i) => i !== optIdx);
        let nextCorrect = item.correctIndex;
        if (nextCorrect === optIdx) nextCorrect = null;
        else if (nextCorrect !== null && nextCorrect > optIdx) nextCorrect -= 1;
        return { ...item, options: nextOpts, correctIndex: nextCorrect };
      })
    );
  };

  const moveQuestion = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= deck.length) return;
    setDeck((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const removeQuestion = (idx: number) => {
    setDeck((prev) => prev.filter((_, i) => i !== idx));
  };

  const answeredCount = deck.filter((q) => q.correctIndex !== null).length;

  const goNext = () => {
    setError(null);
    if (step === 1) {
      if (creatorNickname.trim().length < 1) {
        setError('Please enter your nickname so friends know whose game this is.');
        return;
      }
      if (!title.trim()) {
        setTitle(`${creatorNickname.trim()}'s Guess Me Game`);
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (deck.length < 1) {
        setError('Pick at least 1 question (or click Surprise Me) to continue.');
        return;
      }
      setTargetCount(deck.length);
      setStep(3);
      return;
    }

    if (step === 3) {
      if (deck.length < 1) {
        setError('Your game needs at least 1 question.');
        return;
      }
      for (let i = 0; i < deck.length; i++) {
        const q = deck[i];
        if (q.prompt.trim().length < 3) {
          setError(`Question ${i + 1} needs a valid question prompt.`);
          return;
        }
        if (q.options.some((o) => o.trim().length === 0)) {
          setError(`Question ${i + 1} has an empty answer option.`);
          return;
        }
        if (q.correctIndex === null) {
          setError(`Please select your correct answer for Question ${i + 1}.`);
          return;
        }
      }
      setTargetCount(deck.length);
      setPreviewQuestionIdx(0);
      setStep(4);
      return;
    }
  };

  const handleTrimToCount = (desired: number) => {
    setTargetCount(desired);
    if (desired < deck.length) {
      setDeck((prev) => prev.slice(0, desired));
      setPreviewQuestionIdx(0);
    }
  };

  const handlePublish = async () => {
    setError(null);
    if (!title.trim() || title.trim().length < 2) {
      setError('Please enter a game title (at least 2 characters).');
      return;
    }
    if (deck.length < 1 || deck.some((q) => q.correctIndex === null)) {
      setError('Every question must have a selected correct answer.');
      return;
    }

    setPublishing(true);
    try {
      const response = await createNewGame({
        creatorNickname: creatorNickname.trim(),
        creatorAvatar,
        creatorBio: creatorBio.trim(),
        title: title.trim(),
        description: description.trim(),
        themeColor,
        questions: deck.map((q) => ({
          category: q.category,
          prompt: q.prompt.trim(),
          options: q.options.map((o) => o.trim()),
          correctIndex: q.correctIndex as number,
          explanation: q.explanation.trim(),
        })),
      });
      setPublished(response);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish your game.');
    } finally {
      setPublishing(false);
    }
  };

  const copyText = async (text: string, which: 'public' | 'owner') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'public') {
        setCopiedPublic(true);
        setTimeout(() => setCopiedPublic(false), 2200);
      } else {
        setCopiedOwner(true);
        setTimeout(() => setCopiedOwner(false), 2200);
      }
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const palette = getThemePalette(themeColor);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="w-full max-w-5xl mx-auto px-2.5 sm:px-6 py-6 sm:py-12 min-w-0">
      {/* Stepper Header */}
      <div className="mb-6 sm:mb-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mb-5 sm:mb-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#6D4AFF] mb-1">Create Your Own Game</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F1733] wrap-anywhere">
              {STEPS[step - 1].label}
            </h1>
          </div>
          {step < 5 && (
            <p className="text-sm text-[#584E73] font-mono-tabular shrink-0">
              Step {step} of 5
            </p>
          )}
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {STEPS.map((s) => {
            const active = s.num === step;
            const done = s.num < step;
            return (
              <div key={s.num} className="space-y-1.5 min-w-0">
                <div
                  className={`h-2 rounded-full transition-colors ${
                    done
                      ? 'bg-[#6D4AFF]'
                      : active
                      ? 'bg-[#EC4899]'
                      : 'bg-[rgba(109,74,255,0.14)]'
                  }`}
                />
                <p
                  className={`text-[11px] sm:text-xs truncate text-center sm:text-left ${
                    active ? 'font-semibold text-[#1F1733]' : 'text-[#7E7399]'
                  }`}
                >
                  <span>{s.num}</span>
                  <span className="hidden sm:inline">. {s.label}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm font-medium text-[#BE123C] wrap-anywhere"
        >
          {error}
        </div>
      )}

      {/* STEP 1: PROFILE */}
      {step === 1 && (
        <div className="card-elevated rounded-3xl p-4 sm:p-8 space-y-6 sm:space-y-8 min-w-0">
          <div className="grid md:grid-cols-12 gap-6 sm:gap-8 items-start min-w-0">
            <div className="md:col-span-7 space-y-5 min-w-0">
              <div>
                <label htmlFor="creator-nickname" className="block text-sm font-semibold text-[#1F1733] mb-2">
                  Your nickname <span className="text-[#EC4899]">*</span>
                </label>
                <input
                  id="creator-nickname"
                  type="text"
                  maxLength={30}
                  value={creatorNickname}
                  onChange={(e) => setCreatorNickname(e.target.value)}
                  placeholder="e.g. Maya, CaptainAlex, Dani"
                  className="w-full min-w-0 px-3.5 sm:px-4 py-3 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-base sm:text-sm text-[#1F1733] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />
                <p className="mt-1.5 text-xs text-[#7E7399]">
                  No account, email, or password needed. Just a name your friends recognize.
                </p>
              </div>

              <div>
                <label htmlFor="creator-bio" className="block text-sm font-semibold text-[#1F1733] mb-2">
                  Short introduction <span className="text-[#7E7399] font-normal">(optional)</span>
                </label>
                <textarea
                  id="creator-bio"
                  rows={3}
                  maxLength={200}
                  value={creatorBio}
                  onChange={(e) => setCreatorBio(e.target.value)}
                  placeholder="e.g. Iced coffee addict, terrible parallel parker, let's see if you actually listen to me."
                  className="w-full min-w-0 px-3.5 sm:px-4 py-3 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-base sm:text-sm text-[#1F1733] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF] resize-none"
                />
              </div>
            </div>

            <div className="md:col-span-5 min-w-0">
              <p className="text-sm font-semibold text-[#1F1733] mb-3">Choose your avatar</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5">
                {AVATAR_OPTIONS.map((av) => {
                  const selected = creatorAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setCreatorAvatar(av.id)}
                      className={`p-2 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer border min-w-0 ${
                        selected
                          ? 'bg-[#F4EFFF] border-[#6D4AFF] ring-2 ring-[#6D4AFF]/25'
                          : 'bg-[#FBF9FF] border-transparent hover:border-[rgba(109,74,255,0.2)]'
                      }`}
                    >
                      <AvatarBadge avatarId={av.id} size="md" />
                      <span className="text-[11px] font-medium text-[#584E73] truncate max-w-full">{av.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[rgba(109,74,255,0.1)] flex justify-end">
            <button
              type="button"
              onClick={goNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:py-3 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl transition-colors cursor-pointer min-h-[48px]"
            >
              <span>Next: Choose Questions</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: PICK QUESTIONS */}
      {step === 2 && (
        <div className="space-y-6 min-w-0 w-full max-w-full">
          <div className="card-elevated rounded-3xl p-3.5 sm:p-6 min-w-0 w-full max-w-full">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[rgba(109,74,255,0.1)] min-w-0">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1F1733]">
                  Browse {QUESTION_BANK.length} ready-made questions across 7 categories
                </p>
                <p className="text-xs text-[#584E73]">
                  Selected right now:{' '}
                  <span className="font-mono-tabular font-bold text-[#6D4AFF]">{deck.length}</span>{' '}
                  {deck.length === 1 ? 'question' : 'questions'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAutoPick(8)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#6D4AFF] bg-[#F4EFFF] hover:bg-[#EDE9FE] rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Shuffle className="w-3.5 h-3.5 shrink-0" />
                  <span>Surprise Me (8)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoPick(12)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#DB2777] bg-[#FDF2F8] hover:bg-[#FCE7F3] rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Shuffle className="w-3.5 h-3.5 shrink-0" />
                  <span>Surprise Me (12)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1F1733] hover:bg-[#332752] rounded-xl transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Write Custom Question</span>
                </button>
              </div>
            </div>

            {/* Custom Question Inline Builder */}
            {showCustomForm && (
              <div className="mt-5 p-4 sm:p-5 rounded-2xl bg-[#F6F3FF] border border-[rgba(109,74,255,0.18)] space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-[#1F1733]">Create your own question</h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="text-xs text-[#584E73] hover:text-[#1F1733] cursor-pointer py-1 px-2"
                  >
                    Cancel
                  </button>
                </div>
                <AutoGrowTextarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Ask anything about yourself (e.g., What is my secret karaoke song?)"
                  className="w-full min-w-0 max-w-full px-3.5 sm:px-4 py-2.5 rounded-xl bg-white border border-[rgba(109,74,255,0.2)] text-sm text-[#1F1733] leading-snug focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 min-w-0 w-full max-w-full">
                  {customOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 min-w-0 w-full max-w-full bg-white p-2.5 rounded-xl border border-[rgba(109,74,255,0.16)]">
                      <button
                        type="button"
                        onClick={() => setCustomCorrect(idx)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors flex items-center justify-center ${
                          customCorrect === idx
                            ? 'bg-[#6D4AFF] text-white'
                            : 'bg-[#FBF9FF] text-[#584E73] border border-[rgba(109,74,255,0.2)]'
                        }`}
                        title="Mark as your correct answer"
                      >
                        {String.fromCharCode(65 + idx)}
                      </button>
                      <AutoGrowTextarea
                        value={opt}
                        onChange={(e) => {
                          const next = [...customOptions];
                          next[idx] = e.target.value;
                          setCustomOptions(next);
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                        className="flex-1 min-w-0 w-full max-w-full bg-transparent py-1 text-sm text-[#1F1733] leading-snug focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <AutoGrowTextarea
                  value={customExplanation}
                  onChange={(e) => setCustomExplanation(e.target.value)}
                  placeholder="Optional funny note shown after friends guess"
                  className="w-full min-w-0 max-w-full px-3.5 sm:px-4 py-2.5 rounded-xl bg-white border border-[rgba(109,74,255,0.16)] text-xs sm:text-sm text-[#1F1733] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddCustomQuestion}
                    className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[40px]"
                  >
                    Add Question to Deck
                  </button>
                </div>
              </div>
            )}

            {/* Category Tabs + Search */}
            <div className="mt-5 space-y-3 min-w-0">
              <div className="relative min-w-0">
                <Search className="w-4 h-4 text-[#7E7399] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search questions (e.g. coffee, travel, party, alarm)..."
                  className="w-full min-w-0 pl-10 pr-4 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.16)] text-sm text-[#1F1733]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                    selectedCategory === 'All'
                      ? 'bg-[#1F1733] text-white'
                      : 'bg-[#F6F3FF] text-[#584E73] hover:text-[#1F1733]'
                  }`}
                >
                  All ({QUESTION_BANK.length})
                </button>
                {QUESTION_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                      selectedCategory === cat
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F6F3FF] text-[#584E73] hover:text-[#1F1733]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Question List */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 md:max-h-[540px] md:overflow-y-auto md:pr-1 w-full max-w-full min-w-0">
              {filteredBank.map((q) => {
                const isSelected = deckIds.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => toggleBankQuestion(q)}
                    className={`w-full max-w-full min-w-0 text-left whitespace-normal p-4 rounded-2xl border transition-all cursor-pointer flex flex-col items-stretch justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-[#F4EFFF] border-[#6D4AFF] shadow-sm'
                        : 'bg-white border-[rgba(109,74,255,0.12)] hover:border-[rgba(109,74,255,0.3)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 min-w-0 w-full max-w-full">
                      <div className="min-w-0 flex-1 text-left">
                        <p className="text-[11px] sm:text-xs font-medium text-[#7E7399] mb-1 text-left whitespace-normal wrap-anywhere">
                          {q.category}
                        </p>
                        <p className="text-sm sm:text-base font-semibold text-[#1F1733] leading-snug text-left whitespace-normal wrap-anywhere">
                          {q.prompt}
                        </p>
                      </div>
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-[#6D4AFF] text-white' : 'bg-[#F6F3FF] text-[#6D4AFF]'
                        }`}
                      >
                        {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#584E73] leading-relaxed text-left whitespace-normal wrap-anywhere w-full max-w-full min-w-0">
                      {q.options.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#584E73] bg-white hover:bg-[#F6F3FF] border border-[rgba(109,74,255,0.16)] rounded-xl cursor-pointer min-h-[48px]"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[48px]"
            >
              <span>Next: Select Your Answers ({deck.length})</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: CHOOSE CORRECT ANSWERS & REORDER */}
      {step === 3 && (
        <div className="space-y-6 min-w-0">
          <div className="card-elevated rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1F1733]">
                Pick the answer that describes you best
              </h2>
              <p className="text-xs text-[#584E73]">
                Answered{' '}
                <span className="font-mono-tabular font-bold text-[#6D4AFF]">
                  {answeredCount} / {deck.length}
                </span>{' '}
                questions · Edit wording, reorder, or add custom questions below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1F1733] hover:bg-[#332752] rounded-xl cursor-pointer whitespace-nowrap self-start sm:self-auto min-h-[40px]"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Custom Question</span>
            </button>
          </div>

          {showCustomForm && (
            <div className="card-elevated rounded-3xl p-4 sm:p-6 bg-[#F6F3FF] space-y-4 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-[#1F1733]">New Custom Question</h3>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="text-xs text-[#584E73] hover:text-[#1F1733] cursor-pointer py-1 px-2"
                >
                  Close
                </button>
              </div>
              <AutoGrowTextarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Type your custom question..."
                className="w-full min-w-0 max-w-full px-3.5 sm:px-4 py-2.5 rounded-xl bg-white border border-[rgba(109,74,255,0.2)] text-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 min-w-0 w-full max-w-full">
                {customOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 min-w-0 w-full max-w-full bg-white p-2.5 rounded-xl border border-[rgba(109,74,255,0.16)]">
                    <button
                      type="button"
                      onClick={() => setCustomCorrect(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold shrink-0 cursor-pointer flex items-center justify-center ${
                        customCorrect === idx
                          ? 'bg-[#6D4AFF] text-white'
                          : 'bg-[#FBF9FF] text-[#584E73] border border-[rgba(109,74,255,0.2)]'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </button>
                    <AutoGrowTextarea
                      value={opt}
                      onChange={(e) => {
                        const next = [...customOptions];
                        next[idx] = e.target.value;
                        setCustomOptions(next);
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 min-w-0 w-full max-w-full bg-transparent py-1 text-sm text-[#1F1733] leading-snug focus:outline-none"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddCustomQuestion}
                  className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[40px]"
                >
                  Add to Quiz
                </button>
              </div>
            </div>
          )}

          <div className="space-y-5 min-w-0 w-full max-w-full">
            {deck.map((q, qIdx) => (
              <div key={q.id} className="card-elevated rounded-3xl p-3.5 sm:p-7 space-y-5 min-w-0 w-full max-w-full">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 min-w-0">
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#7E7399]">
                      <span className="font-mono-tabular font-semibold text-[#6D4AFF]">
                        Q{qIdx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={q.correctIndex !== null ? 'text-[#059669] font-semibold' : 'text-[#DB2777] font-semibold'}>
                        {q.correctIndex !== null ? 'Answer locked' : 'Select your answer'}
                      </span>
                    </div>
                    <AutoGrowTextarea
                      rows={1}
                      value={q.prompt}
                      onChange={(e) => updateDeckItem(qIdx, { prompt: e.target.value })}
                      className="w-full min-w-0 max-w-full px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.16)] font-display font-bold text-[#1F1733] text-base sm:text-xl leading-snug focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                    />
                  </div>

                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, -1)}
                      disabled={qIdx === 0}
                      className="p-2 rounded-lg text-[#584E73] hover:bg-[#F4EFFF] disabled:opacity-30 cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                      aria-label="Move question up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, 1)}
                      disabled={qIdx === deck.length - 1}
                      className="p-2 rounded-lg text-[#584E73] hover:bg-[#F4EFFF] disabled:opacity-30 cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                      aria-label="Move question down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      className="p-2 rounded-lg text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
                      aria-label="Remove question"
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
                        className={`flex items-start gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-2xl transition-colors min-w-0 w-full max-w-full min-h-[60px] ${
                          isCorrect
                            ? 'bg-[#F4EFFF] border-2 border-[#6D4AFF] shadow-sm'
                            : 'bg-[#FBF9FF] border border-[rgba(109,74,255,0.14)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateDeckItem(qIdx, { correctIndex: optIdx })}
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer transition-colors flex items-center justify-center ${
                            isCorrect
                              ? 'bg-[#6D4AFF] text-white'
                              : 'bg-white text-[#584E73] border border-[rgba(109,74,255,0.2)] hover:border-[#6D4AFF]'
                          }`}
                          title="Set as your correct answer"
                          aria-label={`Mark option ${String.fromCharCode(65 + optIdx)} as correct answer`}
                        >
                          {isCorrect ? <Check className="w-4 h-4" /> : String.fromCharCode(65 + optIdx)}
                        </button>
                        <AutoGrowTextarea
                          value={opt}
                          onChange={(e) => updateOptionText(qIdx, optIdx, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                          aria-label={`Option ${String.fromCharCode(65 + optIdx)} text`}
                          className="flex-1 min-w-0 w-full max-w-full bg-transparent text-sm sm:text-base font-medium text-[#1F1733] leading-snug focus:outline-none py-1.5"
                        />
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOptionFromQuestion(qIdx, optIdx)}
                            className="w-8 h-9 rounded-lg flex items-center justify-center text-lg leading-none text-[#7E7399] hover:text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer shrink-0 transition-colors"
                            title="Remove option"
                            aria-label={`Remove option ${String.fromCharCode(65 + optIdx)}`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3 pt-1 min-w-0 w-full max-w-full">
                  <AutoGrowTextarea
                    value={q.explanation}
                    onChange={(e) => updateDeckItem(qIdx, { explanation: e.target.value })}
                    placeholder="Optional note/explanation shown to friends after they submit..."
                    aria-label="Optional note or explanation"
                    className="flex-1 min-w-0 w-full max-w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.12)] text-xs sm:text-sm text-[#584E73] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
                  />
                  {q.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => addOptionToQuestion(qIdx)}
                      className="text-xs sm:text-sm font-semibold text-[#6D4AFF] hover:underline cursor-pointer whitespace-nowrap self-end sm:self-center shrink-0 py-1.5"
                    >
                      + Add Option
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#584E73] bg-white hover:bg-[#F6F3FF] border border-[rgba(109,74,255,0.16)] rounded-xl cursor-pointer min-h-[48px]"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to Question Bank</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer min-h-[48px]"
            >
              <span>Next: Customize & Preview</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: CUSTOMIZE & PREVIEW */}
      {step === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start min-w-0">
          <div className="lg:col-span-6 w-full min-w-0 card-elevated rounded-3xl p-4 sm:p-6 space-y-5">
            <div className="min-w-0">
              <label htmlFor="game-title" className="block text-sm font-semibold text-[#1F1733] mb-2">
                Game title <span className="text-[#EC4899]">*</span>
              </label>
              <input
                id="game-title"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How Well Do You Know Maya?"
                className="w-full min-w-0 px-3.5 sm:px-4 py-3 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-base sm:text-sm text-[#1F1733]"
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="game-desc" className="block text-sm font-semibold text-[#1F1733] mb-2">
                Description <span className="text-[#7E7399] font-normal">(optional)</span>
              </label>
              <textarea
                id="game-desc"
                rows={3}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a playful challenge for your friends..."
                className="w-full min-w-0 px-3.5 sm:px-4 py-3 rounded-xl bg-[#FBF9FF] border border-[rgba(109,74,255,0.18)] text-base sm:text-sm text-[#1F1733] resize-none"
              />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1733] mb-2.5">Theme colour</p>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(Object.keys(THEME_PALETTES) as ThemeColorId[]).map((tid) => {
                  const p = THEME_PALETTES[tid];
                  const active = themeColor === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setThemeColor(tid)}
                      className={`min-w-0 flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer min-h-[44px] ${
                        active
                          ? 'bg-white border-[#1F1733] ring-2 ring-[#1F1733]/10'
                          : 'bg-[#FBF9FF] border-[rgba(109,74,255,0.14)] hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-lg shrink-0"
                        style={{ backgroundColor: p.swatch }}
                      />
                      <span className="text-xs font-semibold text-[#1F1733] truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-[#1F1733]">Number of questions</p>
                <span className="font-mono-tabular text-sm font-bold text-[#6D4AFF]">
                  {deck.length} questions
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[5, 8, 10, 12, 15].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={preset > deck.length}
                    onClick={() => handleTrimToCount(preset)}
                    className={`px-3 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[36px] ${
                      targetCount === preset && deck.length === preset
                        ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                        : 'bg-[#FBF9FF] text-[#1F1733] border-[rgba(109,74,255,0.18)]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#6D4AFF] hover:underline cursor-pointer min-h-[36px]"
                >
                  + Add more from bank
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(109,74,255,0.1)] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#584E73] bg-white border border-[rgba(109,74,255,0.16)] rounded-xl cursor-pointer min-h-[48px]"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-md min-h-[48px]"
                style={{ backgroundColor: palette.accent }}
              >
                <span>{publishing ? 'Publishing...' : 'Publish Game'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Live Player Preview Card */}
          <div className="lg:col-span-6 w-full min-w-0 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#584E73]">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#6D4AFF]" />
                <span>Live Player Preview</span>
              </span>
              <span className="font-mono-tabular">
                Question {previewQuestionIdx + 1} of {deck.length}
              </span>
            </div>

            <div
              className="rounded-3xl p-4 sm:p-7 border transition-colors min-w-0"
              style={{
                backgroundColor: palette.softBg,
                borderColor: palette.border,
              }}
            >
              <div className="flex items-center gap-3.5 mb-5 pb-5 border-b border-black/5 min-w-0">
                <AvatarBadge avatarId={creatorAvatar} size="md" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1F1733] wrap-anywhere">
                    {title || `${creatorNickname || 'Your'}'s Guess Me Game`}
                  </h3>
                  <p className="text-xs text-[#584E73] wrap-anywhere">
                    Created by {creatorNickname || 'You'} · {deck.length} questions
                  </p>
                </div>
              </div>

              {description && (
                <p className="text-sm text-[#584E73] mb-5 wrap-anywhere">{description}</p>
              )}

              {deck[previewQuestionIdx] && (
                <div className="space-y-4 min-w-0">
                  <div className="bg-white rounded-2xl p-5 sm:p-7 shadow-sm border border-black/5 space-y-2.5 min-h-[120px] flex flex-col justify-center min-w-0">
                    <p className="text-xs font-semibold text-[#7E7399]">
                      Question {previewQuestionIdx + 1} · {deck[previewQuestionIdx].category}
                    </p>
                    <p className="font-display text-lg sm:text-xl font-extrabold text-[#1F1733] leading-snug wrap-anywhere">
                      {deck[previewQuestionIdx].prompt}
                    </p>
                  </div>

                  <div className="space-y-2.5 min-w-0">
                    {deck[previewQuestionIdx].options.map((opt, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-3.5 rounded-2xl bg-white border border-[rgba(109,74,255,0.14)] text-sm sm:text-base font-medium text-[#1F1733] flex items-center gap-3 min-w-0 min-h-[54px] shadow-xs"
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#F6F3FF] border border-[rgba(109,74,255,0.18)] font-mono-tabular text-xs font-bold text-[#584E73] flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1 min-w-0 wrap-anywhere leading-snug">{opt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  disabled={previewQuestionIdx === 0}
                  onClick={() => setPreviewQuestionIdx((i) => Math.max(0, i - 1))}
                  className="text-xs font-semibold text-[#584E73] hover:text-[#1F1733] disabled:opacity-40 cursor-pointer py-1.5 px-2"
                >
                  ← Prev card
                </button>
                <button
                  type="button"
                  disabled={previewQuestionIdx >= deck.length - 1}
                  onClick={() => setPreviewQuestionIdx((i) => Math.min(deck.length - 1, i + 1))}
                  className="text-xs font-semibold text-[#584E73] hover:text-[#1F1733] disabled:opacity-40 cursor-pointer py-1.5 px-2"
                >
                  Next card →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: PUBLISHED LINKS */}
      {step === 5 && published && (
        <div className="max-w-3xl mx-auto space-y-6 min-w-0">
          <div className="card-elevated rounded-3xl p-5 sm:p-9 text-center min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto mb-4">
              <Check className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F1733] mb-2">
              Your game is live!
            </h2>
            <p className="text-sm sm:text-base text-[#584E73] max-w-lg mx-auto">
              Share your public game link with friends anytime. Keep your private management link
              saved somewhere safe—it is the only key to edit questions and see creator insights.
            </p>
          </div>

          {/* Public Link Card */}
          <div className="card-elevated rounded-3xl p-4 sm:p-7 space-y-4 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#1F1733]">
                  1. Public Game Link (Share with Friends)
                </h3>
                <p className="text-xs text-[#584E73]">
                  Game Code:{' '}
                  <span className="font-mono-tabular font-bold text-[#6D4AFF]">
                    {published.publicCode}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(published.publicPath)}
                className="text-xs font-semibold text-[#6D4AFF] hover:underline cursor-pointer self-start sm:self-auto"
              >
                Open Public Game →
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
              <input
                type="text"
                readOnly
                value={`${origin}${published.publicPath}`}
                className="w-full min-w-0 sm:flex-1 px-3.5 sm:px-4 py-3 rounded-xl bg-[#F6F3FF] border border-[rgba(109,74,255,0.18)] font-mono-tabular text-xs sm:text-sm text-[#1F1733]"
              />
              <button
                type="button"
                onClick={() => copyText(`${origin}${published.publicPath}`, 'public')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#6D4AFF] hover:bg-[#5A38E6] rounded-xl cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                {copiedPublic ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                <span>{copiedPublic ? 'Copied!' : 'Copy Public Link'}</span>
              </button>
            </div>
          </div>

          {/* Private Owner Link Card */}
          <div className="rounded-3xl p-4 sm:p-7 bg-[#FDF2F8] border border-[rgba(236,72,153,0.25)] space-y-4 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white text-[#DB2777] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#1F1733]">
                  2. Private Owner / Management Link (Keep Secret!)
                </h3>
                <p className="text-xs text-[#584E73]">
                  Never post this link publicly. Bookmark it now to edit questions, view all
                  player answers, pause, or delete your game.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
              <input
                type="text"
                readOnly
                value={`${origin}${published.managePath}`}
                className="w-full min-w-0 sm:flex-1 px-3.5 sm:px-4 py-3 rounded-xl bg-white border border-[rgba(236,72,153,0.25)] font-mono-tabular text-xs sm:text-sm text-[#1F1733]"
              />
              <button
                type="button"
                onClick={() => copyText(`${origin}${published.managePath}`, 'owner')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1F1733] hover:bg-[#332752] rounded-xl cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                {copiedOwner ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                <span>{copiedOwner ? 'Copied!' : 'Copy Owner Link'}</span>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate(published.managePath)}
                className="px-4 py-2.5 text-xs font-semibold text-[#1F1733] bg-white hover:bg-[#F6F3FF] border border-[rgba(109,74,255,0.2)] rounded-xl cursor-pointer min-h-[40px]"
              >
                Open Creator Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`${published.publicPath}/leaderboard`)}
                className="px-4 py-2.5 text-xs font-semibold text-[#584E73] hover:text-[#1F1733] cursor-pointer min-h-[40px]"
              >
                View Shared Leaderboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

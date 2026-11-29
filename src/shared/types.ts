export type ThemeColorId = 'lavender' | 'pink' | 'mint' | 'peach' | 'sky';

export type QuestionCategory =
  | 'Personality'
  | 'Likes & Dislikes'
  | 'Daily Habits'
  | 'Friendship'
  | 'Funny Situations'
  | 'Reactions & Behaviour'
  | 'Would You Rather';

export interface BankQuestion {
  id: string;
  category: QuestionCategory;
  prompt: string;
  options: string[];
}

export interface CreatorDraftQuestion {
  id: string;
  category: QuestionCategory | 'Custom';
  prompt: string;
  options: string[];
  correctIndex: number | null;
  explanation: string;
  isCustom?: boolean;
}

export interface PublicQuestion {
  id: string;
  sortOrder: number;
  category: string;
  prompt: string;
  options: string[];
}

export interface CreatorQuestion extends PublicQuestion {
  correctIndex: number;
  explanation: string;
}

export interface PublicGameSummary {
  publicCode: string;
  creatorNickname: string;
  creatorAvatar: string;
  creatorBio: string;
  title: string;
  description: string;
  themeColor: ThemeColorId;
  questionCount: number;
  questionVersion: number;
  isActive: boolean;
  totalAttempts: number;
  highestScore: number | null;
  topPlayer: string | null;
  createdAt: string;
}

export interface PublicGameDetail extends PublicGameSummary {
  questions: PublicQuestion[];
}

export interface StartAttemptResponse {
  attemptToken: string;
  questionVersion: number;
  questions: PublicQuestion[];
}

export interface AttemptAnswerDetail {
  questionOrder: number;
  questionPrompt: string;
  options: string[];
  playerSelectedIndex: number;
  creatorCorrectIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface AttemptResult {
  attemptId: string;
  gamePublicCode: string;
  gameTitle: string;
  creatorNickname: string;
  creatorAvatar: string;
  themeColor: ThemeColorId;
  playerNickname: string;
  questionVersion: number;
  currentGameVersion: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  scorePercent: number;
  durationMs: number;
  createdAt: string;
  rank: number;
  totalPlayers: number;
  answers: AttemptAnswerDetail[];
}

export interface LeaderboardEntry {
  attemptId: string;
  rank: number;
  playerNickname: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  durationMs: number;
  questionVersion: number;
  isCurrentVersion: boolean;
  createdAt: string;
}

export interface LeaderboardResponse {
  game: PublicGameSummary;
  averageScore: number | null;
  entries: LeaderboardEntry[];
}

export interface CreatorAttemptRecord extends LeaderboardEntry {
  answers: AttemptAnswerDetail[];
}

export interface CreatorDashboardData {
  game: PublicGameSummary;
  ownerToken: string;
  averageScore: number | null;
  questions: CreatorQuestion[];
  attempts: CreatorAttemptRecord[];
}

export interface CreateGamePayload {
  creatorNickname: string;
  creatorAvatar: string;
  creatorBio: string;
  title: string;
  description: string;
  themeColor: ThemeColorId;
  questions: Array<{
    category: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export interface CreateGameResponse {
  publicCode: string;
  ownerToken: string;
  publicPath: string;
  managePath: string;
}

export function getScoreTierInfo(scorePercent: number): {
  title: string;
  subtitle: string;
  tone: 'gold' | 'violet' | 'pink' | 'slate';
} {
  if (scorePercent >= 90) {
    return {
      title: 'You Know Me Better Than Myself!',
      subtitle: 'Telepathy unlocked. Are you secretly reading my mind?',
      tone: 'gold',
    };
  }
  if (scorePercent >= 70) {
    return {
      title: "You're Pretty Close!",
      subtitle: 'Certified inner-circle material. Only missed a tiny detail or two.',
      tone: 'violet',
    };
  }
  if (scorePercent >= 40) {
    return {
      title: 'You Know Some Things!',
      subtitle: 'Not bad! We definitely hang out, though a few plot twists caught you off guard.',
      tone: 'pink',
    };
  }
  return {
    title: 'Do We Even Know Each Other? 😂',
    subtitle: 'Bold guesses, chaotic vibes. Time to schedule a catch-up chat immediately.',
    tone: 'slate',
  };
}

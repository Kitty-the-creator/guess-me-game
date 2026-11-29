import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AttemptAnswerDetail,
  AttemptResult,
  CreateGamePayload,
  CreatorAttemptRecord,
  CreatorDashboardData,
  CreatorQuestion,
  LeaderboardEntry,
  LeaderboardResponse,
  PublicGameDetail,
  PublicGameSummary,
  PublicQuestion,
  StartAttemptResponse,
  ThemeColorId,
} from '../shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'guessme.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    public_code TEXT UNIQUE NOT NULL,
    owner_token TEXT UNIQUE NOT NULL,
    creator_nickname TEXT NOT NULL,
    creator_avatar TEXT NOT NULL,
    creator_bio TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT 'lavender',
    question_version INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    category TEXT NOT NULL,
    prompt TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_index INTEGER NOT NULL,
    explanation TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS pending_attempts (
    attempt_token TEXT PRIMARY KEY,
    game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    question_version INTEGER NOT NULL,
    player_nickname TEXT NOT NULL,
    questions_snapshot_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    completed_attempt_id TEXT
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    attempt_token TEXT UNIQUE NOT NULL,
    player_nickname TEXT NOT NULL,
    question_version INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    correct_count INTEGER NOT NULL,
    score_percent INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attempt_answers (
    id TEXT PRIMARY KEY,
    attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_order INTEGER NOT NULL,
    question_prompt TEXT NOT NULL,
    options_json TEXT NOT NULL,
    player_selected_index INTEGER NOT NULL,
    creator_correct_index INTEGER NOT NULL,
    is_correct INTEGER NOT NULL,
    explanation TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_games_public_code ON games(public_code);
  CREATE INDEX IF NOT EXISTS idx_games_owner_token ON games(owner_token);
  CREATE INDEX IF NOT EXISTS idx_questions_game_id ON questions(game_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_attempts_game_id ON attempts(game_id, score_percent DESC, duration_ms ASC);
  CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt_id ON attempt_answers(attempt_id, question_order);
`);

interface GameRow {
  id: string;
  public_code: string;
  owner_token: string;
  creator_nickname: string;
  creator_avatar: string;
  creator_bio: string;
  title: string;
  description: string;
  theme_color: string;
  question_version: number;
  is_active: number;
  is_deleted: number;
  created_at: string;
  updated_at: string;
}

interface QuestionRow {
  id: string;
  game_id: string;
  sort_order: number;
  category: string;
  prompt: string;
  options_json: string;
  correct_index: number;
  explanation: string;
}

interface AttemptRow {
  id: string;
  game_id: string;
  attempt_token: string;
  player_nickname: string;
  question_version: number;
  total_questions: number;
  correct_count: number;
  score_percent: number;
  duration_ms: number;
  created_at: string;
}

interface AttemptAnswerRow {
  id: string;
  attempt_id: string;
  question_order: number;
  question_prompt: string;
  options_json: string;
  player_selected_index: number;
  creator_correct_index: number;
  is_correct: number;
  explanation: string;
}

function slugifyNickname(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 8);
  return cleaned || 'quiz';
}

function generatePublicCode(nickname: string): string {
  const prefix = slugifyNickname(nickname);
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let attempt = 0; attempt < 12; attempt++) {
    let suffix = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `${prefix}-${suffix}`;
    const existing = db.prepare('SELECT id FROM games WHERE public_code = ?').get(candidate);
    if (!existing) return candidate;
  }
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function generateOwnerToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

function toThemeColor(val: string): ThemeColorId {
  if (val === 'lavender' || val === 'pink' || val === 'mint' || val === 'peach' || val === 'sky') {
    return val;
  }
  return 'lavender';
}

function buildGameSummary(game: GameRow): PublicGameSummary {
  const qCountRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM questions WHERE game_id = ?')
    .get(game.id) as { cnt: number };

  const statsRow = db
    .prepare(
      `SELECT COUNT(*) AS total_attempts,
              MAX(score_percent) AS highest_score
       FROM attempts
       WHERE game_id = ?`
    )
    .get(game.id) as { total_attempts: number; highest_score: number | null };

  const topRow = db
    .prepare(
      `SELECT player_nickname
       FROM attempts
       WHERE game_id = ?
       ORDER BY score_percent DESC, correct_count DESC, duration_ms ASC, created_at ASC
       LIMIT 1`
    )
    .get(game.id) as { player_nickname: string } | undefined;

  return {
    publicCode: game.public_code,
    creatorNickname: game.creator_nickname,
    creatorAvatar: game.creator_avatar,
    creatorBio: game.creator_bio,
    title: game.title,
    description: game.description,
    themeColor: toThemeColor(game.theme_color),
    questionCount: qCountRow.cnt,
    questionVersion: game.question_version,
    isActive: game.is_active === 1,
    totalAttempts: statsRow.total_attempts,
    highestScore: statsRow.highest_score,
    topPlayer: topRow ? topRow.player_nickname : null,
    createdAt: game.created_at,
  };
}

function buildRankedEntries(gameId: string, currentVersion: number): LeaderboardEntry[] {
  const rows = db
    .prepare(
      `SELECT *
       FROM attempts
       WHERE game_id = ?
       ORDER BY score_percent DESC, correct_count DESC, duration_ms ASC, created_at ASC`
    )
    .all(gameId) as AttemptRow[];

  let currentRank = 1;
  return rows.map((row, idx) => {
    if (idx > 0) {
      const prev = rows[idx - 1];
      if (prev.score_percent !== row.score_percent || prev.correct_count !== row.correct_count) {
        currentRank = idx + 1;
      }
    }
    return {
      attemptId: row.id,
      rank: currentRank,
      playerNickname: row.player_nickname,
      scorePercent: row.score_percent,
      correctCount: row.correct_count,
      totalQuestions: row.total_questions,
      durationMs: row.duration_ms,
      questionVersion: row.question_version,
      isCurrentVersion: row.question_version === currentVersion,
      createdAt: row.created_at,
    };
  });
}

export function listRecentPublicGames(limit = 12): PublicGameSummary[] {
  const games = db
    .prepare(
      `SELECT g.*
       FROM games g
       WHERE g.is_deleted = 0 AND g.is_active = 1
       ORDER BY g.created_at DESC
       LIMIT ?`
    )
    .all(limit) as GameRow[];

  return games.map(buildGameSummary);
}

export function createGame(payload: CreateGamePayload): {
  publicCode: string;
  ownerToken: string;
} {
  const now = new Date().toISOString();
  const gameId = crypto.randomUUID();
  const publicCode = generatePublicCode(payload.creatorNickname);
  const ownerToken = generateOwnerToken();

  const insertGame = db.prepare(`
    INSERT INTO games (
      id, public_code, owner_token, creator_nickname, creator_avatar,
      creator_bio, title, description, theme_color, question_version,
      is_active, is_deleted, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?, ?)
  `);

  const insertQuestion = db.prepare(`
    INSERT INTO questions (
      id, game_id, sort_order, category, prompt, options_json, correct_index, explanation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    insertGame.run(
      gameId,
      publicCode,
      ownerToken,
      payload.creatorNickname.trim(),
      payload.creatorAvatar,
      payload.creatorBio.trim(),
      payload.title.trim(),
      payload.description.trim(),
      toThemeColor(payload.themeColor),
      now,
      now
    );

    payload.questions.forEach((q, idx) => {
      insertQuestion.run(
        crypto.randomUUID(),
        gameId,
        idx,
        q.category.trim() || 'Custom',
        q.prompt.trim(),
        JSON.stringify(q.options.map((opt) => opt.trim())),
        q.correctIndex,
        (q.explanation || '').trim()
      );
    });
  });

  tx();
  return { publicCode, ownerToken };
}

export function getPublicGameByCode(rawCode: string): PublicGameDetail | null {
  const code = rawCode.trim().toLowerCase();
  const game = db
    .prepare('SELECT * FROM games WHERE LOWER(public_code) = ? AND is_deleted = 0')
    .get(code) as GameRow | undefined;

  if (!game) return null;

  const qRows = db
    .prepare('SELECT id, sort_order, category, prompt, options_json FROM questions WHERE game_id = ? ORDER BY sort_order ASC')
    .all(game.id) as Array<{
      id: string;
      sort_order: number;
      category: string;
      prompt: string;
      options_json: string;
    }>;

  const questions: PublicQuestion[] = qRows.map((q) => ({
    id: q.id,
    sortOrder: q.sort_order,
    category: q.category,
    prompt: q.prompt,
    options: JSON.parse(q.options_json) as string[],
  }));

  return {
    ...buildGameSummary(game),
    questions,
  };
}

export function startAttempt(
  rawCode: string,
  playerNickname: string
): StartAttemptResponse | { error: string; status: number } {
  const code = rawCode.trim().toLowerCase();
  const game = db
    .prepare('SELECT * FROM games WHERE LOWER(public_code) = ? AND is_deleted = 0')
    .get(code) as GameRow | undefined;

  if (!game) {
    return { error: 'This game does not exist or has been deleted.', status: 404 };
  }
  if (game.is_active !== 1) {
    return { error: 'This game is currently paused by its creator.', status: 403 };
  }

  const qRows = db
    .prepare('SELECT * FROM questions WHERE game_id = ? ORDER BY sort_order ASC')
    .all(game.id) as QuestionRow[];

  if (qRows.length === 0) {
    return { error: 'This game has no questions yet.', status: 400 };
  }

  const attemptToken = crypto.randomBytes(20).toString('base64url');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO pending_attempts (
      attempt_token, game_id, question_version, player_nickname, questions_snapshot_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    attemptToken,
    game.id,
    game.question_version,
    playerNickname.trim(),
    JSON.stringify(qRows),
    now
  );

  const publicQuestions: PublicQuestion[] = qRows.map((q) => ({
    id: q.id,
    sortOrder: q.sort_order,
    category: q.category,
    prompt: q.prompt,
    options: JSON.parse(q.options_json) as string[],
  }));

  return {
    attemptToken,
    questionVersion: game.question_version,
    questions: publicQuestions,
  };
}

export function submitAttempt(
  rawCode: string,
  payload: {
    attemptToken: string;
    playerNickname: string;
    answers: Array<{ questionId: string; selectedIndex: number }>;
    durationMs?: number;
  }
): { result: AttemptResult; duplicate: boolean } | { error: string; status: number } {
  const code = rawCode.trim().toLowerCase();
  const game = db
    .prepare('SELECT * FROM games WHERE LOWER(public_code) = ? AND is_deleted = 0')
    .get(code) as GameRow | undefined;

  if (!game) {
    return { error: 'Game not found.', status: 404 };
  }

  const pending = db
    .prepare('SELECT * FROM pending_attempts WHERE attempt_token = ? AND game_id = ?')
    .get(payload.attemptToken, game.id) as
    | {
        attempt_token: string;
        game_id: string;
        question_version: number;
        player_nickname: string;
        questions_snapshot_json: string;
        created_at: string;
        completed_attempt_id: string | null;
      }
    | undefined;

  if (!pending) {
    return { error: 'Invalid or expired game attempt session.', status: 400 };
  }

  if (pending.completed_attempt_id) {
    const existingResult = getAttemptResultById(pending.completed_attempt_id);
    if (existingResult) {
      return { result: existingResult, duplicate: true };
    }
    return { error: 'This attempt was already submitted.', status: 409 };
  }

  if (game.is_active !== 1) {
    return { error: 'This game was paused before submission.', status: 403 };
  }

  const snapshotQuestions = JSON.parse(pending.questions_snapshot_json) as QuestionRow[];
  const answerMap = new Map<string, number>();
  for (const ans of payload.answers) {
    answerMap.set(ans.questionId, ans.selectedIndex);
  }

  if (answerMap.size < snapshotQuestions.length) {
    return { error: 'Please answer all questions before submitting.', status: 400 };
  }

  let correctCount = 0;
  const gradedRows: Array<{
    order: number;
    prompt: string;
    optionsJson: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: number;
    explanation: string;
  }> = [];

  for (let i = 0; i < snapshotQuestions.length; i++) {
    const q = snapshotQuestions[i];
    const opts = JSON.parse(q.options_json) as string[];
    const selectedIndex = answerMap.get(q.id);
    if (selectedIndex === undefined || selectedIndex < 0 || selectedIndex >= opts.length) {
      return { error: `Invalid answer choice for question ${i + 1}.`, status: 400 };
    }
    const isCorrect = selectedIndex === q.correct_index ? 1 : 0;
    if (isCorrect) correctCount++;

    gradedRows.push({
      order: i,
      prompt: q.prompt,
      optionsJson: q.options_json,
      selectedIndex,
      correctIndex: q.correct_index,
      isCorrect,
      explanation: q.explanation || '',
    });
  }

  const totalQuestions = snapshotQuestions.length;
  const scorePercent = Math.round((correctCount / totalQuestions) * 100);
  const now = new Date().toISOString();
  const attemptId = crypto.randomUUID();
  const safeDuration = Math.max(1000, Math.min(86400000, Math.round(payload.durationMs || 0)));
  const nickname = (payload.playerNickname || pending.player_nickname).trim().slice(0, 30);

  const tx = db.transaction(() => {
    const updated = db
      .prepare(
        `UPDATE pending_attempts
         SET completed_attempt_id = ?
         WHERE attempt_token = ? AND completed_attempt_id IS NULL`
      )
      .run(attemptId, payload.attemptToken);

    if (updated.changes === 0) {
      throw new Error('DUPLICATE_SUBMISSION');
    }

    db.prepare(`
      INSERT INTO attempts (
        id, game_id, attempt_token, player_nickname, question_version,
        total_questions, correct_count, score_percent, duration_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      attemptId,
      game.id,
      payload.attemptToken,
      nickname,
      pending.question_version,
      totalQuestions,
      correctCount,
      scorePercent,
      safeDuration,
      now
    );

    const insertAns = db.prepare(`
      INSERT INTO attempt_answers (
        id, attempt_id, question_order, question_prompt, options_json,
        player_selected_index, creator_correct_index, is_correct, explanation
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const row of gradedRows) {
      insertAns.run(
        crypto.randomUUID(),
        attemptId,
        row.order,
        row.prompt,
        row.optionsJson,
        row.selectedIndex,
        row.correctIndex,
        row.isCorrect,
        row.explanation
      );
    }
  });

  try {
    tx();
  } catch (err) {
    if (err instanceof Error && err.message === 'DUPLICATE_SUBMISSION') {
      const latest = db
        .prepare('SELECT completed_attempt_id FROM pending_attempts WHERE attempt_token = ?')
        .get(payload.attemptToken) as { completed_attempt_id: string | null } | undefined;
      if (latest?.completed_attempt_id) {
        const res = getAttemptResultById(latest.completed_attempt_id);
        if (res) return { result: res, duplicate: true };
      }
      return { error: 'Duplicate submission prevented.', status: 409 };
    }
    throw err;
  }

  const result = getAttemptResultById(attemptId);
  if (!result) {
    return { error: 'Failed to load saved result.', status: 500 };
  }
  return { result, duplicate: false };
}

export function getAttemptResultById(attemptId: string): AttemptResult | null {
  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId) as AttemptRow | undefined;
  if (!attempt) return null;

  const game = db
    .prepare('SELECT * FROM games WHERE id = ? AND is_deleted = 0')
    .get(attempt.game_id) as GameRow | undefined;
  if (!game) return null;

  const ansRows = db
    .prepare('SELECT * FROM attempt_answers WHERE attempt_id = ? ORDER BY question_order ASC')
    .all(attempt.id) as AttemptAnswerRow[];

  const ranked = buildRankedEntries(game.id, game.question_version);
  const rankEntry = ranked.find((entry) => entry.attemptId === attempt.id);

  const answers: AttemptAnswerDetail[] = ansRows.map((a) => ({
    questionOrder: a.question_order,
    questionPrompt: a.question_prompt,
    options: JSON.parse(a.options_json) as string[],
    playerSelectedIndex: a.player_selected_index,
    creatorCorrectIndex: a.creator_correct_index,
    isCorrect: a.is_correct === 1,
    explanation: a.explanation,
  }));

  return {
    attemptId: attempt.id,
    gamePublicCode: game.public_code,
    gameTitle: game.title,
    creatorNickname: game.creator_nickname,
    creatorAvatar: game.creator_avatar,
    themeColor: toThemeColor(game.theme_color),
    playerNickname: attempt.player_nickname,
    questionVersion: attempt.question_version,
    currentGameVersion: game.question_version,
    totalQuestions: attempt.total_questions,
    correctCount: attempt.correct_count,
    incorrectCount: attempt.total_questions - attempt.correct_count,
    scorePercent: attempt.score_percent,
    durationMs: attempt.duration_ms,
    createdAt: attempt.created_at,
    rank: rankEntry ? rankEntry.rank : 1,
    totalPlayers: ranked.length,
    answers,
  };
}

export function getLeaderboardByCode(rawCode: string): LeaderboardResponse | null {
  const code = rawCode.trim().toLowerCase();
  const game = db
    .prepare('SELECT * FROM games WHERE LOWER(public_code) = ? AND is_deleted = 0')
    .get(code) as GameRow | undefined;

  if (!game) return null;

  const entries = buildRankedEntries(game.id, game.question_version);
  const avgRow = db
    .prepare('SELECT AVG(score_percent) AS avg_score FROM attempts WHERE game_id = ?')
    .get(game.id) as { avg_score: number | null };

  return {
    game: buildGameSummary(game),
    averageScore: avgRow.avg_score !== null ? Math.round(avgRow.avg_score) : null,
    entries,
  };
}

export function getCreatorDashboard(ownerToken: string): CreatorDashboardData | null {
  const game = db
    .prepare('SELECT * FROM games WHERE owner_token = ? AND is_deleted = 0')
    .get(ownerToken.trim()) as GameRow | undefined;

  if (!game) return null;

  const qRows = db
    .prepare('SELECT * FROM questions WHERE game_id = ? ORDER BY sort_order ASC')
    .all(game.id) as QuestionRow[];

  const questions: CreatorQuestion[] = qRows.map((q) => ({
    id: q.id,
    sortOrder: q.sort_order,
    category: q.category,
    prompt: q.prompt,
    options: JSON.parse(q.options_json) as string[],
    correctIndex: q.correct_index,
    explanation: q.explanation,
  }));

  const ranked = buildRankedEntries(game.id, game.question_version);
  const allAnswers = db
    .prepare(
      `SELECT aa.*
       FROM attempt_answers aa
       JOIN attempts a ON a.id = aa.attempt_id
       WHERE a.game_id = ?
       ORDER BY aa.question_order ASC`
    )
    .all(game.id) as AttemptAnswerRow[];

  const answerMap = new Map<string, AttemptAnswerDetail[]>();
  for (const row of allAnswers) {
    const list = answerMap.get(row.attempt_id) || [];
    list.push({
      questionOrder: row.question_order,
      questionPrompt: row.question_prompt,
      options: JSON.parse(row.options_json) as string[],
      playerSelectedIndex: row.player_selected_index,
      creatorCorrectIndex: row.creator_correct_index,
      isCorrect: row.is_correct === 1,
      explanation: row.explanation,
    });
    answerMap.set(row.attempt_id, list);
  }

  const attempts: CreatorAttemptRecord[] = ranked.map((entry) => ({
    ...entry,
    answers: answerMap.get(entry.attemptId) || [],
  }));

  const avgRow = db
    .prepare('SELECT AVG(score_percent) AS avg_score FROM attempts WHERE game_id = ?')
    .get(game.id) as { avg_score: number | null };

  return {
    game: buildGameSummary(game),
    ownerToken: game.owner_token,
    averageScore: avgRow.avg_score !== null ? Math.round(avgRow.avg_score) : null,
    questions,
    attempts,
  };
}

export function updateGameByOwnerToken(
  ownerToken: string,
  payload: {
    creatorNickname: string;
    creatorAvatar: string;
    creatorBio: string;
    title: string;
    description: string;
    themeColor: ThemeColorId;
    questions?: Array<{
      category: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }>;
  }
): CreatorDashboardData | null {
  const game = db
    .prepare('SELECT * FROM games WHERE owner_token = ? AND is_deleted = 0')
    .get(ownerToken.trim()) as GameRow | undefined;

  if (!game) return null;

  const existingQuestions = db
    .prepare('SELECT * FROM questions WHERE game_id = ? ORDER BY sort_order ASC')
    .all(game.id) as QuestionRow[];

  let shouldBumpVersion = false;
  if (payload.questions) {
    if (payload.questions.length !== existingQuestions.length) {
      shouldBumpVersion = true;
    } else {
      for (let i = 0; i < payload.questions.length; i++) {
        const nextQ = payload.questions[i];
        const prevQ = existingQuestions[i];
        const prevOpts = JSON.parse(prevQ.options_json) as string[];
        if (
          nextQ.prompt.trim() !== prevQ.prompt ||
          nextQ.correctIndex !== prevQ.correct_index ||
          nextQ.options.length !== prevOpts.length ||
          nextQ.options.some((opt, idx) => opt.trim() !== prevOpts[idx])
        ) {
          shouldBumpVersion = true;
          break;
        }
      }
    }
  }

  const nextVersion = shouldBumpVersion ? game.question_version + 1 : game.question_version;
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE games
      SET creator_nickname = ?,
          creator_avatar = ?,
          creator_bio = ?,
          title = ?,
          description = ?,
          theme_color = ?,
          question_version = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      payload.creatorNickname.trim(),
      payload.creatorAvatar,
      payload.creatorBio.trim(),
      payload.title.trim(),
      payload.description.trim(),
      toThemeColor(payload.themeColor),
      nextVersion,
      now,
      game.id
    );

    if (payload.questions) {
      db.prepare('DELETE FROM questions WHERE game_id = ?').run(game.id);
      const insertQ = db.prepare(`
        INSERT INTO questions (
          id, game_id, sort_order, category, prompt, options_json, correct_index, explanation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      payload.questions.forEach((q, idx) => {
        insertQ.run(
          crypto.randomUUID(),
          game.id,
          idx,
          q.category.trim() || 'Custom',
          q.prompt.trim(),
          JSON.stringify(q.options.map((opt) => opt.trim())),
          q.correctIndex,
          (q.explanation || '').trim()
        );
      });
    }
  });

  tx();
  return getCreatorDashboard(ownerToken);
}

export function setGameActiveStatus(ownerToken: string, isActive: boolean): boolean {
  const res = db
    .prepare('UPDATE games SET is_active = ?, updated_at = ? WHERE owner_token = ? AND is_deleted = 0')
    .run(isActive ? 1 : 0, new Date().toISOString(), ownerToken.trim());
  return res.changes > 0;
}

export function deleteGameByOwnerToken(ownerToken: string): boolean {
  const res = db
    .prepare('UPDATE games SET is_deleted = 1, is_active = 0, updated_at = ? WHERE owner_token = ? AND is_deleted = 0')
    .run(new Date().toISOString(), ownerToken.trim());
  return res.changes > 0;
}

function seedSampleGamesIfEmpty(): void {
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM games').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const sample1 = createGame({
    creatorNickname: 'Maya',
    creatorAvatar: 'av-lavender-bunny',
    creatorBio: 'Iced oat latte devotee, board game menace, and midnight baker.',
    title: "Maya's Inner Circle Check",
    description: 'Think you actually listen when I ramble at brunch? Prove it in 6 quick questions.',
    themeColor: 'lavender',
    questions: [
      {
        category: 'Likes & Dislikes',
        prompt: 'Which beverage keeps me alive?',
        options: [
          'Iced coffee, even in freezing weather',
          'Hot specialty latte or cappuccino',
          'Matcha, boba, or flavored iced tea',
          'Sparkling water or plain cold water',
        ],
        correctIndex: 0,
        explanation: 'Iced coffee in January is non-negotiable.',
      },
      {
        category: 'Personality',
        prompt: 'How competitive am I during casual board games?',
        options: [
          'I play strictly to win and remember betrayals for years',
          'I pretend I don’t care while secretly calculating every move',
          'I’m just here for the snacks and chaos',
          'I’ll accidentally help the other team just to make it dramatic',
        ],
        correctIndex: 1,
        explanation: 'Calm face on the outside, ruthless Catan spreadsheet in my head.',
      },
      {
        category: 'Daily Habits',
        prompt: 'How many browser tabs or phone apps do I usually have open?',
        options: [
          'Under 5—tidy and closed daily',
          '15 to 30 tabs—organized chaos',
          '50+ tabs and I refuse to close any because "I need that later"',
          'I clear everything obsessively every hour',
        ],
        correctIndex: 2,
        explanation: 'My browser tabs are basically a museum of my thoughts.',
      },
      {
        category: 'Funny Situations',
        prompt: 'Waiter says "Enjoy your meal!" and I automatically reply "You too!" How do I recover?',
        options: [
          'Double down: "Actually, grab a fork, join me"',
          'Pretend I didn’t say it and stare intently at the menu',
          'Laugh nervously and apologize to the air',
          'Leave town and never return to that restaurant',
        ],
        correctIndex: 2,
        explanation: 'Every single time without fail.',
      },
      {
        category: 'Friendship',
        prompt: 'During a group road trip, what is my permanent seat and job?',
        options: [
          'Driver—I trust nobody else’s braking',
          'Passenger princess controlling music and snacks',
          'Backseat photographer and commentary host',
          'Napping peacefully within 12 minutes of departure',
        ],
        correctIndex: 1,
        explanation: 'Queueing playlists and handing out sour gummies is a sacred duty.',
      },
      {
        category: 'Would You Rather',
        prompt: 'Which lifestyle trade-off would I rather pick?',
        options: [
          'Live in a sleek penthouse in the heart of a mega-city',
          'Live in a cozy cottage by a quiet lake or ocean',
          'Live in a camper van touring scenic national parks',
          'Live in a historic European town full of bakeries',
        ],
        correctIndex: 3,
        explanation: 'Fresh croissants every morning—say less.',
      },
    ],
  });

  // Override public_code for predictable friendly demo slug while keeping random owner token
  db.prepare('UPDATE games SET public_code = ? WHERE public_code = ?').run('maya-quiz', sample1.publicCode);

  const sample2 = createGame({
    creatorNickname: 'Leo',
    creatorAvatar: 'av-mint-beats',
    creatorBio: 'Overthinking movie endings and collecting vintage sneakers.',
    title: 'How Well Do You Know Leo?',
    description: 'Only true friends know my shower soundtrack and toxic packing habits.',
    themeColor: 'pink',
    questions: [
      {
        category: 'Daily Habits',
        prompt: 'What is my morning alarm strategy?',
        options: [
          'Wake up right on the very first alarm',
          'Seven alarms spaced 4 minutes apart',
          'Snooze twice, then panic-sprint out the door',
          'Wake up naturally before my alarm even rings',
        ],
        correctIndex: 1,
        explanation: '6:56, 7:00, 7:04, 7:08... you know the drill.',
      },
      {
        category: 'Reactions & Behaviour',
        prompt: 'When I spot a cute dog walking toward me on the street, what happens?',
        options: [
          'Instant high-pitched baby voice and asking to pet',
          'Audible gasp and nudging whoever is walking with me',
          'Subtle beaming smile while respecting the dog’s personal space',
          'Mentally greeting the dog before even noticing the human',
        ],
        correctIndex: 3,
        explanation: 'I know every dog’s name in my neighborhood, zero humans.',
      },
      {
        category: 'Funny Situations',
        prompt: 'My toxic trait when packing for a 3-day trip is...',
        options: [
          'Packing 14 pairs of underwear and 5 outfits for imaginary emergencies',
          'Packing 12 minutes before leaving and forgetting socks',
          'Bringing three hardcover books I will read 4 pages of',
          'Actually packing light and feeling smug about it',
        ],
        correctIndex: 0,
        explanation: 'What if I spill pasta twice a day for three straight days?',
      },
      {
        category: 'Personality',
        prompt: 'What kind of decision-maker am I?',
        options: [
          'Spreadsheets, pros-and-cons lists, and three days of research',
          'Pure gut instinct in under five seconds',
          'Ask five friends for advice, then ignore all of them',
          'Delay until fate or a deadline decides for me',
        ],
        correctIndex: 2,
        explanation: 'I just need to hear everyone’s opinion so I can confirm my chaos.',
      },
      {
        category: 'Likes & Dislikes',
        prompt: 'What is my absolute go-to comfort food after a rough day?',
        options: [
          'Loaded cheesy pasta or mac & cheese',
          'Spicy ramen or noodles with extra toppings',
          'Crispy fries and a thick milkshake or burger',
          'Ice cream straight from the tub',
        ],
        correctIndex: 1,
        explanation: 'Extra chili oil and soft-boiled egg fixes everything.',
      },
    ],
  });

  db.prepare('UPDATE games SET public_code = ? WHERE public_code = ?').run('leo-vibes', sample2.publicCode);

  // Add realistic sample attempts to Maya's game
  const mayaGame = getPublicGameByCode('maya-quiz');
  if (mayaGame) {
    const friends = [
      { name: 'Chloe', picks: [0, 1, 2, 2, 1, 3], duration: 38200 },
      { name: 'Samir', picks: [0, 1, 2, 0, 1, 3], duration: 44100 },
      { name: 'Tessa', picks: [1, 1, 2, 2, 0, 1], duration: 51900 },
    ];
    for (const friend of friends) {
      const started = startAttempt('maya-quiz', friend.name);
      if ('attemptToken' in started) {
        submitAttempt('maya-quiz', {
          attemptToken: started.attemptToken,
          playerNickname: friend.name,
          durationMs: friend.duration,
          answers: started.questions.map((q, idx) => ({
            questionId: q.id,
            selectedIndex: friend.picks[idx],
          })),
        });
      }
    }
  }
}

seedSampleGamesIfEmpty();

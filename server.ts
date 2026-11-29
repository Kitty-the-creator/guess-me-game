import express from 'express';
import path from 'node:path';
import {
  createGame,
  deleteGameByOwnerToken,
  getAttemptResultById,
  getCreatorDashboard,
  getLeaderboardByCode,
  getPublicGameByCode,
  listRecentPublicGames,
  setGameActiveStatus,
  startAttempt,
  submitAttempt,
  updateGameByOwnerToken,
} from './src/server/db.ts';
import type { CreateGamePayload, ThemeColorId } from './src/shared/types.ts';

const PORT = Number(process.env.PORT || 3000);

function validateQuestionsInput(questions: unknown): string | null {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 50) {
    return 'Please include between 1 and 50 questions.';
  }
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as Record<string, unknown>;
    if (!q || typeof q.prompt !== 'string' || q.prompt.trim().length < 3) {
      return `Question ${i + 1} needs a prompt.`;
    }
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) {
      return `Question ${i + 1} must have 2 to 6 answer options.`;
    }
    for (const opt of q.options) {
      if (typeof opt !== 'string' || opt.trim().length === 0) {
        return `Question ${i + 1} has an empty answer option.`;
      }
    }
    if (
      typeof q.correctIndex !== 'number' ||
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex >= q.options.length
    ) {
      return `Question ${i + 1} is missing a selected correct answer.`;
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // List recent active public games
  app.get('/api/games', (_req, res) => {
    const games = listRecentPublicGames(12);
    res.json({ games });
  });

  // Create a new game
  app.post('/api/games', (req, res) => {
    const body = req.body as Partial<CreateGamePayload>;
    if (!body.creatorNickname || typeof body.creatorNickname !== 'string' || body.creatorNickname.trim().length < 1) {
      res.status(400).json({ error: 'Creator nickname is required.' });
      return;
    }
    if (!body.title || typeof body.title !== 'string' || body.title.trim().length < 2) {
      res.status(400).json({ error: 'Game title must be at least 2 characters.' });
      return;
    }

    const qError = validateQuestionsInput(body.questions);
    if (qError) {
      res.status(400).json({ error: qError });
      return;
    }

    const created = createGame({
      creatorNickname: body.creatorNickname.slice(0, 30),
      creatorAvatar: typeof body.creatorAvatar === 'string' ? body.creatorAvatar : 'av-lavender-bunny',
      creatorBio: typeof body.creatorBio === 'string' ? body.creatorBio.slice(0, 200) : '',
      title: body.title.slice(0, 80),
      description: typeof body.description === 'string' ? body.description.slice(0, 280) : '',
      themeColor: (body.themeColor as ThemeColorId) || 'lavender',
      questions: body.questions!,
    });

    res.status(201).json({
      publicCode: created.publicCode,
      ownerToken: created.ownerToken,
      publicPath: `/g/${created.publicCode}`,
      managePath: `/manage/${created.ownerToken}`,
    });
  });

  // Get public game info (never includes correct_index or ownerToken)
  app.get('/api/games/:code', (req, res) => {
    const game = getPublicGameByCode(req.params.code);
    if (!game) {
      res.status(404).json({ error: 'Game not found or deleted.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ game });
  });

  // Start a player attempt (returns single-use attemptToken and sanitized questions)
  app.post('/api/games/:code/start', (req, res) => {
    const body = req.body as { playerNickname?: string };
    if (!body.playerNickname || typeof body.playerNickname !== 'string' || body.playerNickname.trim().length < 1) {
      res.status(400).json({ error: 'Please enter a nickname to start.' });
      return;
    }

    const started = startAttempt(req.params.code, body.playerNickname.slice(0, 30));
    if ('error' in started) {
      res.status(started.status).json({ error: started.error });
      return;
    }
    res.json(started);
  });

  // Submit answers for an attempt (graded strictly on server)
  app.post('/api/games/:code/submit', (req, res) => {
    const body = req.body as {
      attemptToken?: string;
      playerNickname?: string;
      answers?: Array<{ questionId: string; selectedIndex: number }>;
      durationMs?: number;
    };

    if (!body.attemptToken || typeof body.attemptToken !== 'string') {
      res.status(400).json({ error: 'Missing attempt session token.' });
      return;
    }
    if (!Array.isArray(body.answers)) {
      res.status(400).json({ error: 'Answers payload is invalid.' });
      return;
    }

    const outcome = submitAttempt(req.params.code, {
      attemptToken: body.attemptToken,
      playerNickname: typeof body.playerNickname === 'string' ? body.playerNickname : 'Player',
      answers: body.answers,
      durationMs: typeof body.durationMs === 'number' ? body.durationMs : 0,
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  // Get shared public leaderboard
  app.get('/api/games/:code/leaderboard', (req, res) => {
    const leaderboard = getLeaderboardByCode(req.params.code);
    if (!leaderboard) {
      res.status(404).json({ error: 'Game not found or deleted.', code: 'NOT_FOUND' });
      return;
    }
    res.json(leaderboard);
  });

  // Get a completed attempt result by attemptId
  app.get('/api/attempts/:attemptId', (req, res) => {
    const result = getAttemptResultById(req.params.attemptId);
    if (!result) {
      res.status(404).json({ error: 'Result not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ result });
  });

  // Creator private dashboard (requires valid ownerToken)
  app.get('/api/manage/:ownerToken', (req, res) => {
    const dashboard = getCreatorDashboard(req.params.ownerToken);
    if (!dashboard) {
      res.status(404).json({ error: 'Private management link not found or expired.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ dashboard });
  });

  // Creator update game info & questions
  app.put('/api/manage/:ownerToken', (req, res) => {
    const body = req.body as Partial<CreateGamePayload>;
    if (!body.creatorNickname || typeof body.creatorNickname !== 'string' || body.creatorNickname.trim().length < 1) {
      res.status(400).json({ error: 'Creator nickname is required.' });
      return;
    }
    if (!body.title || typeof body.title !== 'string' || body.title.trim().length < 2) {
      res.status(400).json({ error: 'Game title must be at least 2 characters.' });
      return;
    }

    if (body.questions !== undefined) {
      const qError = validateQuestionsInput(body.questions);
      if (qError) {
        res.status(400).json({ error: qError });
        return;
      }
    }

    const updated = updateGameByOwnerToken(req.params.ownerToken, {
      creatorNickname: body.creatorNickname.slice(0, 30),
      creatorAvatar: typeof body.creatorAvatar === 'string' ? body.creatorAvatar : 'av-lavender-bunny',
      creatorBio: typeof body.creatorBio === 'string' ? body.creatorBio.slice(0, 200) : '',
      title: body.title.slice(0, 80),
      description: typeof body.description === 'string' ? body.description.slice(0, 280) : '',
      themeColor: (body.themeColor as ThemeColorId) || 'lavender',
      questions: body.questions,
    });

    if (!updated) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }

    res.json({ dashboard: updated });
  });

  // Creator toggle pause/enable
  app.patch('/api/manage/:ownerToken/status', (req, res) => {
    const body = req.body as { isActive?: boolean };
    if (typeof body.isActive !== 'boolean') {
      res.status(400).json({ error: 'isActive boolean is required.' });
      return;
    }
    const ok = setGameActiveStatus(req.params.ownerToken, body.isActive);
    if (!ok) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    const dashboard = getCreatorDashboard(req.params.ownerToken);
    res.json({ dashboard });
  });

  // Creator delete game
  app.delete('/api/manage/:ownerToken', (req, res) => {
    const ok = deleteGameByOwnerToken(req.params.ownerToken);
    if (!ok) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Frontend middleware / static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GUESS ME! server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GUESS ME! server:', err);
  process.exit(1);
});

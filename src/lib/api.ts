import type {
  AttemptResult,
  CreateGamePayload,
  CreateGameResponse,
  CreatorDashboardData,
  LeaderboardResponse,
  PublicGameDetail,
  PublicGameSummary,
  StartAttemptResponse,
} from '../shared/types.ts';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchRecentGames(): Promise<PublicGameSummary[]> {
  const data = await requestJson<{ games: PublicGameSummary[] }>('/api/games');
  return data.games;
}

export async function fetchPublicGame(code: string): Promise<PublicGameDetail> {
  const data = await requestJson<{ game: PublicGameDetail }>(`/api/games/${encodeURIComponent(code)}`);
  return data.game;
}

export async function createNewGame(payload: CreateGamePayload): Promise<CreateGameResponse> {
  return requestJson<CreateGameResponse>('/api/games', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function startGameAttempt(code: string, playerNickname: string): Promise<StartAttemptResponse> {
  return requestJson<StartAttemptResponse>(`/api/games/${encodeURIComponent(code)}/start`, {
    method: 'POST',
    body: JSON.stringify({ playerNickname }),
  });
}

export async function submitGameAttempt(
  code: string,
  payload: {
    attemptToken: string;
    playerNickname: string;
    answers: Array<{ questionId: string; selectedIndex: number }>;
    durationMs: number;
  }
): Promise<{ result: AttemptResult; duplicate: boolean }> {
  return requestJson<{ result: AttemptResult; duplicate: boolean }>(
    `/api/games/${encodeURIComponent(code)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchAttemptResult(attemptId: string): Promise<AttemptResult> {
  const data = await requestJson<{ result: AttemptResult }>(`/api/attempts/${encodeURIComponent(attemptId)}`);
  return data.result;
}

export async function fetchLeaderboard(code: string): Promise<LeaderboardResponse> {
  return requestJson<LeaderboardResponse>(`/api/games/${encodeURIComponent(code)}/leaderboard`);
}

export async function fetchCreatorDashboard(ownerToken: string): Promise<CreatorDashboardData> {
  const data = await requestJson<{ dashboard: CreatorDashboardData }>(
    `/api/manage/${encodeURIComponent(ownerToken)}`
  );
  return data.dashboard;
}

export async function updateCreatorGame(
  ownerToken: string,
  payload: CreateGamePayload
): Promise<CreatorDashboardData> {
  const data = await requestJson<{ dashboard: CreatorDashboardData }>(
    `/api/manage/${encodeURIComponent(ownerToken)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.dashboard;
}

export async function toggleCreatorGameStatus(
  ownerToken: string,
  isActive: boolean
): Promise<CreatorDashboardData> {
  const data = await requestJson<{ dashboard: CreatorDashboardData }>(
    `/api/manage/${encodeURIComponent(ownerToken)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }
  );
  return data.dashboard;
}

export async function deleteCreatorGame(ownerToken: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(`/api/manage/${encodeURIComponent(ownerToken)}`, {
    method: 'DELETE',
  });
}

export function extractGameCodeFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('http://') || trimmed.includes('https://')) {
      const parsed = new URL(trimmed);
      const parts = parsed.pathname.split('/').filter(Boolean);
      const gIndex = parts.indexOf('g');
      if (gIndex !== -1 && parts[gIndex + 1]) {
        return parts[gIndex + 1];
      }
      return parts[parts.length - 1] || '';
    }
  } catch {
    // Fall back to path splitting
  }
  const cleanPath = trimmed.replace(/^\/+|\/+$/g, '');
  if (cleanPath.startsWith('g/')) {
    return cleanPath.split('/')[1] || '';
  }
  return cleanPath;
}

export function formatDuration(ms: number): string {
  if (!ms || ms < 1000) return '1s';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function formatRelativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

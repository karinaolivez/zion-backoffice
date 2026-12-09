import {
  ChurchArea,
  CreateProjectRequestData,
  CreateTechBoardCardData,
  ModerateProjectRequestData,
  ProjectRequest,
  ProjectRequestSummary,
  TechBoardCard,
  TechBoardCardEvent,
  UpdateTechBoardCardData,
} from '@/types/project-requests';

/** Cliente das API Routes. A sessão de cada acesso é um cookie httpOnly. */

export type AccessRole = 'lider' | 'moderacao' | 'kanban';

export class UnauthorizedError extends Error {}
/** Mantido com o nome antigo para o Kanban */
export const TechBoardUnauthorizedError = UnauthorizedError;

export class ProjectRequestError extends Error {
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit, fallback = 'Erro na requisição'): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) throw new UnauthorizedError(body.error || 'Não autenticado');
  if (!response.ok) throw new ProjectRequestError(body.error || fallback, body.fields);
  return body.data as T;
}

export const sessionService = {
  async check(role: AccessRole): Promise<boolean> {
    try {
      await apiFetch(`/session/${role}`);
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedError) return false;
      throw error;
    }
  },
  login: (role: AccessRole, password: string) =>
    apiFetch<void>(`/session/${role}`, { method: 'POST', body: JSON.stringify({ password }) }),
  logout: (role: AccessRole) => apiFetch<void>(`/session/${role}`, { method: 'DELETE' }),
};

export const projectRequestsService = {
  getAreas: () => apiFetch<ChurchArea[]>('/church-areas', undefined, 'Erro ao carregar as áreas'),

  create: (data: CreateProjectRequestData) =>
    apiFetch<{ id: string }>(
      '/project-requests',
      { method: 'POST', body: JSON.stringify(data) },
      'Erro ao enviar a solicitação'
    ),

  list: (status?: string) =>
    apiFetch<{ requests: ProjectRequestSummary[]; areas: ChurchArea[] }>(
      `/project-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      undefined,
      'Erro ao carregar as solicitações'
    ),

  /** Abre a solicitação (na primeira vez marca como "em análise" em nome de `by`) */
  open: (id: string, by: string) =>
    apiFetch<ProjectRequest>(
      `/project-requests/${id}?by=${encodeURIComponent(by)}`,
      undefined,
      'Erro ao abrir a solicitação'
    ),

  async moderate(id: string, data: ModerateProjectRequestData & { actor: string }) {
    const request = await apiFetch<ProjectRequest>(
      `/project-requests/${id}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'Erro ao atualizar a solicitação'
    );
    return { request, warning: undefined as string | undefined };
  },
};

export const techBoardService = {
  checkSession: () => sessionService.check('kanban'),
  login: (password: string) => sessionService.login('kanban', password),
  logout: () => sessionService.logout('kanban'),

  getCards: () => apiFetch<TechBoardCard[]>('/tech-board/cards'),
  createCard: (data: CreateTechBoardCardData) =>
    apiFetch<TechBoardCard>('/tech-board/cards', { method: 'POST', body: JSON.stringify(data) }),
  updateCard: (id: string, data: UpdateTechBoardCardData) =>
    apiFetch<TechBoardCard>(`/tech-board/cards/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteCard: (id: string) => apiFetch<void>(`/tech-board/cards/${id}`, { method: 'DELETE' }),
  getEvents: (id: string) => apiFetch<TechBoardCardEvent[]>(`/tech-board/cards/${id}/events`),
  addComment: (id: string, author: string, body: string) =>
    apiFetch<TechBoardCardEvent>(`/tech-board/cards/${id}/events`, {
      method: 'POST',
      body: JSON.stringify({ author, body }),
    }),
};

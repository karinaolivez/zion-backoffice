/**
 * Versão de demonstração do cliente da API: tudo fica no navegador (localStorage),
 * sem servidor e sem banco. Mesmas regras das API Routes (status, histórico, card no Backlog).
 */
import {
  ChurchArea,
  CreateProjectRequestData,
  CreateTechBoardCardData,
  ModerateProjectRequestData,
  ProjectRequest,
  ProjectRequestStatus,
  ProjectRequestSummary,
  PROJECT_REQUEST_LIMITS,
  TechBoardCard,
  TechBoardCardEvent,
  TechBoardEventType,
  UpdateTechBoardCardData,
} from '@/types/project-requests';

export type AccessRole = 'lider' | 'moderacao' | 'kanban';
export class UnauthorizedError extends Error {}
export const TechBoardUnauthorizedError = UnauthorizedError;
export class ProjectRequestError extends Error {
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

const KEY = 'zion-projetos-demo-v1';
const AREA_NAMES = [
  'Mídia / Multimídia', 'Louvor', 'Kids', 'Jovens', 'Recepção', 'Intercessão', 'Comunicação',
  'Células / Grupos', 'Ação Social', 'Secretaria', 'Financeiro', 'Cozinha / Cantina', 'Pastoral', 'Tecnologia',
];

interface DB {
  areas: ChurchArea[];
  requests: ProjectRequest[];
  cards: TechBoardCard[];
  events: TechBoardCardEvent[];
  sessions: Record<string, boolean>;
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const DAY = 86400000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3600000).toISOString();
const dateKey = (offsetDays: number) => {
  const d = new Date(Date.now() + offsetDays * DAY);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function seed(): DB {
  const areas: ChurchArea[] = AREA_NAMES.map((name) => ({ id: uid(), name, slug: slug(name) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  const area = (name: string) => areas.find((a) => a.name === name)!;
  const req = (p: Omit<Partial<ProjectRequest>, 'area'> & { area: string; title: string; description: string; requester_name: string; requester_whatsapp: string; created_at: string }): ProjectRequest => {
    const { area: areaName, ...rest } = p;
    return {
      id: uid(),
      area_id: area(areaName).id,
      status: ProjectRequestStatus.NOVA,
      updated_at: p.created_at,
      requester_email: null,
      ...rest,
    } as ProjectRequest;
  };
  const requests = [
    req({ area: 'Mídia / Multimídia', title: 'Automação do pedido de almoço', requester_name: 'Ana Souza', requester_whatsapp: '11987654321', requester_email: 'ana@exemplo.com', created_at: ago(3), status: ProjectRequestStatus.EM_ANALISE, viewed_at: ago(2), viewed_by_name: 'Karina',
      description: 'Hoje o pedido de almoço dos voluntários é feito por um grupo de WhatsApp e alguém consolida tudo numa planilha no domingo de manhã.\n\nQueremos um formulário simples onde cada voluntário marca se vai almoçar, e a cozinha recebe o total automaticamente.\n\nImpacta cerca de 120 voluntários por culto e 4 pessoas da cozinha.' }),
    req({ area: 'Mídia / Multimídia', title: 'Escala de voluntários da mídia', requester_name: 'Bruno Lima', requester_whatsapp: '11976543210', created_at: ago(7), status: ProjectRequestStatus.EM_ANALISE, viewed_at: ago(6), viewed_by_name: 'Karina',
      description: 'A escala da mídia é montada à mão todo mês numa planilha e enviada em print no grupo. Muita gente perde a escala ou troca sem avisar. Queremos ver a escala no celular e pedir troca.' }),
    req({ area: 'Kids', title: 'Check-in das crianças com QR code', requester_name: 'Carla Dias', requester_whatsapp: '11912345678', requester_email: 'carla@exemplo.com', created_at: ago(1),
      description: 'Hoje o check-in das crianças é feito em papel e demora muito na entrada do culto. Queremos um QR code por família e a etiqueta com o nome da criança impressa na hora. São cerca de 80 crianças por culto.' }),
  ];
  const cards: TechBoardCard[] = [];
  const events: TechBoardCardEvent[] = [];
  const card = (c: Partial<TechBoardCard> & { title: string; column_key: TechBoardCard['column_key'] }, hist: [TechBoardEventType, string, Partial<TechBoardCardEvent>][] = []) => {
    const id = uid();
    cards.push({ id, position: (cards.length + 1) * 1000, created_at: ago(10), updated_at: ago(1), ...c } as TechBoardCard);
    hist.forEach(([type, when, extra]) => events.push({ id: uid(), card_id: id, event_type: type, created_at: when, ...extra } as TechBoardCardEvent));
  };
  card({ title: 'Automação do pedido de almoço', area_name: 'Cozinha / Cantina', requester_name: 'Marcos', requester_whatsapp: '11955554444', column_key: 'BACKLOG', due_date: dateKey(10), request_id: uid(),
    description: 'Formulário para os voluntários marcarem o almoço e total automático para a cozinha.' },
    [['CREATED', ago(4), { author_name: 'Karina', to_value: 'BACKLOG', body: 'Aprovado na moderação de projetos' }]]);
  card({ title: 'Migrar site para novo domínio', area_name: 'Comunicação', assignee: 'Lucas', column_key: 'A_FAZER', due_date: dateKey(-5) },
    [['CREATED', ago(12), { author_name: 'Lucas', to_value: 'A_FAZER' }], ['COMMENT', ago(6), { author_name: 'Lucas', body: 'Aguardando o acesso ao registro do domínio.' }]]);
  card({ title: 'Check-in das crianças com QR code', area_name: 'Kids', requester_name: 'Carla Dias', requester_whatsapp: '11912345678', assignee: 'Karina', column_key: 'EM_ANDAMENTO', due_date: dateKey(-2), started_at: ago(3), request_id: uid(),
    description: 'Hoje o check-in das crianças é feito em papel e demora muito na entrada do culto.' },
    [['CREATED', ago(9), { author_name: 'Karina', to_value: 'BACKLOG', body: 'Aprovado na moderação de projetos' }],
     ['DUE_DATE', ago(8), { author_name: 'Karina', to_value: dateKey(-2) }],
     ['ASSIGNED', ago(6), { author_name: 'Karina', to_value: 'Karina' }],
     ['MOVED', ago(6), { author_name: 'Karina', from_value: 'BACKLOG', to_value: 'A_FAZER' }],
     ['MOVED', ago(3), { author_name: 'Karina', from_value: 'A_FAZER', to_value: 'EM_ANDAMENTO' }],
     ['COMMENT', ago(2), { author_name: 'Karina', body: 'Falei com a Carla, ela quer imprimir etiqueta com o nome da criança.' }]]);
  card({ title: 'Formulário de voluntários da recepção', area_name: 'Recepção', assignee: 'Pedro', column_key: 'EM_ANDAMENTO', due_date: dateKey(0), started_at: ago(2) },
    [['CREATED', ago(5), { author_name: 'Pedro', to_value: 'EM_ANDAMENTO' }]]);
  card({ title: 'Escala de voluntários da mídia', area_name: 'Mídia / Multimídia', requester_name: 'Bruno Lima', requester_whatsapp: '11976543210', assignee: 'Pedro', column_key: 'EM_REVISAO', due_date: dateKey(2), request_id: uid() },
    [['CREATED', ago(14), { author_name: 'Karina', to_value: 'BACKLOG', body: 'Aprovado na moderação de projetos' }], ['COMMENT', ago(3), { author_name: 'Pedro', body: 'Pronto para revisão.' }], ['COMMENT', ago(1), { author_name: 'Karina', body: 'Vou testar no domingo.' }]]);
  card({ title: 'Backup das fotos do culto', area_name: 'Mídia / Multimídia', assignee: 'Pedro', column_key: 'CONCLUIDO', completed_at: ago(2) },
    [['CREATED', ago(20), { author_name: 'Pedro', to_value: 'A_FAZER' }], ['MOVED', ago(2), { author_name: 'Pedro', from_value: 'EM_REVISAO', to_value: 'CONCLUIDO' }]]);
  return { areas, requests, cards, events, sessions: { lider: true } };
}

let memory: DB | null = null;
function load(): DB {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memory = JSON.parse(raw) as DB;
  } catch {
    // sem storage: fica só na memória
  }
  if (!memory) {
    memory = seed();
    persist();
  }
  return memory;
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // sem storage
  }
}
export function resetDemo() {
  memory = seed();
  persist();
}

const wait = <T,>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), 150));
const needs = (role: AccessRole) => {
  if (!load().sessions[role]) throw new UnauthorizedError('Não autenticado');
};
const now = () => new Date().toISOString();
const onlyDigits = (v: string) => (v || '').replace(/\D/g, '');

export const sessionService = {
  async check(role: AccessRole) {
    return wait(!!load().sessions[role]);
  },
  async login(role: AccessRole, password: string) {
    if (!password) throw new ProjectRequestError('Digite a senha');
    load().sessions[role] = true;
    persist();
    return wait(undefined as void);
  },
  async logout(role: AccessRole) {
    if (role !== 'lider') load().sessions[role] = false;
    persist();
    return wait(undefined as void);
  },
};

const detail = (r: ProjectRequest): ProjectRequest => {
  const area = load().areas.find((a) => a.id === r.area_id) || null;
  return { ...r, area };
};

export const projectRequestsService = {
  async getAreas() {
    return wait(load().areas);
  },
  async create(data: CreateProjectRequestData) {
    const L = PROJECT_REQUEST_LIMITS;
    const fields: Record<string, string> = {};
    const whatsapp = onlyDigits(data.whatsapp);
    if ((data.name || '').trim().length < 3) fields.name = 'Informe seu nome';
    if (!load().areas.some((a) => a.id === data.area_id)) fields.area_id = 'Selecione a área';
    if (data.title.length < L.titleMin || data.title.length > L.titleMax) fields.title = `O título deve ter entre ${L.titleMin} e ${L.titleMax} caracteres`;
    if (data.description.length < L.descriptionMin) fields.description = `A descrição deve ter pelo menos ${L.descriptionMin} caracteres`;
    if (whatsapp.length < L.whatsappMinDigits || whatsapp.length > L.whatsappMaxDigits) fields.whatsapp = 'Informe um WhatsApp válido com DDD';
    if (Object.keys(fields).length) throw new ProjectRequestError('Dados inválidos', fields);
    const r: ProjectRequest = {
      id: uid(), area_id: data.area_id, requester_name: data.name.trim(), requester_email: data.email || null,
      requester_whatsapp: whatsapp, title: data.title, description: data.description,
      status: ProjectRequestStatus.NOVA, created_at: now(), updated_at: now(),
    };
    load().requests.unshift(r);
    persist();
    return wait({ id: r.id });
  },
  async list(status?: string) {
    needs('moderacao');
    const db = load();
    let list = db.requests;
    if (status === 'OPEN') list = list.filter((r) => r.status === 'NOVA' || r.status === 'EM_ANALISE');
    else if (status) list = list.filter((r) => r.status === status);
    const requests: ProjectRequestSummary[] = list
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ id, area_id, title, status: s, requester_name, created_at, viewed_at }) => ({ id, area_id, title, status: s, requester_name, created_at, viewed_at }));
    return wait({ requests, areas: db.areas });
  },
  async open(id: string, by: string) {
    needs('moderacao');
    const r = load().requests.find((x) => x.id === id);
    if (!r) throw new ProjectRequestError('Solicitação não encontrada');
    if (!r.viewed_at) {
      r.viewed_at = now();
      r.viewed_by_name = by || 'Moderação';
    }
    if (r.status === ProjectRequestStatus.NOVA) r.status = ProjectRequestStatus.EM_ANALISE;
    persist();
    return wait(detail(r));
  },
  async moderate(id: string, data: ModerateProjectRequestData & { actor: string }) {
    needs('moderacao');
    const db = load();
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new ProjectRequestError('Solicitação não encontrada');
    Object.assign(r, { status: data.status, moderator_notes: data.moderator_notes || null, decided_at: now(), decided_by_name: data.actor || 'Moderação', updated_at: now() });
    if (data.status === ProjectRequestStatus.APROVADA && !db.cards.some((c) => c.request_id === id)) {
      const cardId = uid();
      db.cards.push({
        id: cardId, request_id: id, title: r.title, description: r.description,
        area_name: db.areas.find((a) => a.id === r.area_id)?.name || null,
        requester_name: r.requester_name, requester_whatsapp: r.requester_whatsapp,
        column_key: 'BACKLOG', position: Date.now(), created_at: now(), updated_at: now(),
      });
      db.events.push({ id: uid(), card_id: cardId, event_type: 'CREATED', author_name: data.actor, to_value: 'BACKLOG', body: 'Aprovado na moderação de projetos', created_at: now() });
    }
    persist();
    return { request: await wait(detail(r)), warning: undefined as string | undefined };
  },
};

const addEvent = (e: Omit<TechBoardCardEvent, 'id' | 'created_at'>) =>
  load().events.push({ id: uid(), created_at: now(), ...e });

export const techBoardService = {
  checkSession: () => sessionService.check('kanban'),
  login: (password: string) => sessionService.login('kanban', password),
  logout: () => sessionService.logout('kanban'),

  async getCards() {
    needs('kanban');
    const db = load();
    return wait(
      db.cards
        .map((c) => ({ ...c, comment_count: db.events.filter((e) => e.card_id === c.id && e.event_type === 'COMMENT').length }))
        .sort((a, b) => a.position - b.position)
    );
  },
  async createCard(data: CreateTechBoardCardData) {
    needs('kanban');
    if ((data.title || '').trim().length < 3) throw new ProjectRequestError('Informe um título');
    const column = data.column_key || 'BACKLOG';
    const card: TechBoardCard = {
      id: uid(), title: data.title.trim(), description: data.description || null, area_name: data.area_name || null,
      assignee: data.assignee || null, due_date: data.due_date || null, column_key: column, position: Date.now(),
      started_at: column === 'EM_ANDAMENTO' ? now() : null, completed_at: column === 'CONCLUIDO' ? now() : null,
      created_at: now(), updated_at: now(),
    };
    load().cards.push(card);
    addEvent({ card_id: card.id, event_type: 'CREATED', author_name: data.actor || null, to_value: column });
    persist();
    return wait({ ...card, comment_count: 0 });
  },
  async updateCard(id: string, data: UpdateTechBoardCardData) {
    needs('kanban');
    const c = load().cards.find((x) => x.id === id);
    if (!c) throw new ProjectRequestError('Card não encontrado');
    const before = { ...c };
    const { actor, ...changes } = data;
    const clean = (v: unknown) => (typeof v === 'string' ? v.trim() || null : v);
    for (const [k, v] of Object.entries(changes)) {
      if (v !== undefined) (c as unknown as Record<string, unknown>)[k] = k === 'position' ? v : clean(v);
    }
    if (c.column_key !== before.column_key) {
      if (c.column_key === 'EM_ANDAMENTO' && !c.started_at) c.started_at = now();
      if (c.column_key === 'CONCLUIDO') c.completed_at = now();
      else if (before.column_key === 'CONCLUIDO') c.completed_at = null;
      addEvent({ card_id: id, event_type: 'MOVED', author_name: actor || null, from_value: before.column_key, to_value: c.column_key });
    }
    if ((c.assignee || null) !== (before.assignee || null)) {
      addEvent({ card_id: id, event_type: 'ASSIGNED', author_name: actor || null, from_value: before.assignee || null, to_value: c.assignee || null });
    }
    if ((c.due_date || null) !== (before.due_date || null)) {
      addEvent({ card_id: id, event_type: 'DUE_DATE', author_name: actor || null, from_value: before.due_date || null, to_value: c.due_date || null });
    }
    if ((['title', 'description', 'area_name'] as const).some((f) => (c[f] || null) !== (before[f] || null))) {
      addEvent({ card_id: id, event_type: 'EDITED', author_name: actor || null });
    }
    c.updated_at = now();
    persist();
    return wait(c);
  },
  async deleteCard(id: string) {
    needs('kanban');
    const db = load();
    db.cards = db.cards.filter((c) => c.id !== id);
    db.events = db.events.filter((e) => e.card_id !== id);
    persist();
    return wait(undefined as void);
  },
  async getEvents(id: string) {
    needs('kanban');
    return wait(load().events.filter((e) => e.card_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)));
  },
  async addComment(id: string, author: string, body: string) {
    needs('kanban');
    const e: TechBoardCardEvent = { id: uid(), card_id: id, event_type: 'COMMENT', author_name: author, body, created_at: now() };
    load().events.push(e);
    persist();
    return wait(e);
  },
};

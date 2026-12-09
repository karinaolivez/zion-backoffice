-- Versão web independente do módulo de Solicitação de Projetos
-- Mesmo modelo do módulo do backoffice, sem dependência das tabelas de usuários/permissões.
-- Pode ser rodado quantas vezes quiser (idempotente). O app também roda este arquivo sozinho
-- na primeira requisição.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS church_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO church_areas (name, slug) VALUES
('Mídia / Multimídia', 'midia-multimidia'),
('Louvor', 'louvor'),
('Kids', 'kids'),
('Jovens', 'jovens'),
('Recepção', 'recepcao'),
('Intercessão', 'intercessao'),
('Comunicação', 'comunicacao'),
('Células / Grupos', 'celulas-grupos'),
('Ação Social', 'acao-social'),
('Secretaria', 'secretaria'),
('Financeiro', 'financeiro'),
('Cozinha / Cantina', 'cozinha-cantina'),
('Pastoral', 'pastoral'),
('Tecnologia', 'tecnologia')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS project_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_id UUID NOT NULL REFERENCES church_areas(id),
    requester_name VARCHAR(255) NOT NULL,
    requester_email VARCHAR(255),
    requester_whatsapp VARCHAR(30) NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'NOVA'
        CHECK (status IN ('NOVA', 'EM_ANALISE', 'APROVADA', 'RECUSADA')),
    viewed_at TIMESTAMPTZ,
    viewed_by_name VARCHAR(255),
    moderator_notes TEXT,
    decided_at TIMESTAMPTZ,
    decided_by_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_requests_area_id ON project_requests(area_id);
CREATE INDEX IF NOT EXISTS idx_project_requests_status ON project_requests(status);
CREATE INDEX IF NOT EXISTS idx_project_requests_created_at ON project_requests(created_at DESC);

CREATE TABLE IF NOT EXISTS tech_board_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID UNIQUE REFERENCES project_requests(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    area_name VARCHAR(255),
    requester_name VARCHAR(255),
    requester_whatsapp VARCHAR(30),
    assignee VARCHAR(255),
    column_key VARCHAR(20) NOT NULL DEFAULT 'BACKLOG'
        CHECK (column_key IN ('BACKLOG', 'A_FAZER', 'EM_ANDAMENTO', 'EM_REVISAO', 'CONCLUIDO')),
    position DOUBLE PRECISION NOT NULL DEFAULT 0,
    due_date DATE,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tech_board_cards_column ON tech_board_cards(column_key, position);
CREATE INDEX IF NOT EXISTS idx_tech_board_cards_due_date ON tech_board_cards(due_date);

CREATE TABLE IF NOT EXISTS tech_board_card_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID NOT NULL REFERENCES tech_board_cards(id) ON DELETE CASCADE,
    event_type VARCHAR(20) NOT NULL
        CHECK (event_type IN ('CREATED', 'MOVED', 'ASSIGNED', 'DUE_DATE', 'EDITED', 'COMMENT')),
    author_name VARCHAR(255),
    from_value VARCHAR(255),
    to_value VARCHAR(255),
    body TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tech_board_card_events_card ON tech_board_card_events(card_id, created_at);

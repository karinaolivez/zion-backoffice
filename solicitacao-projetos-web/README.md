# Solicitação de Projetos · versão web

Versão independente do módulo de solicitação de projetos do backoffice Zion, para acessar por um link
normal, sem login Zion e sem depender do app. Mesmo visual e mesmo fluxo:

```
Líder (formulário)  ──►  Moderação (líder de tecnologia + head)  ──►  Kanban do time de tecnologia
   /solicitar                 /moderacao                               /kanban
```

| Página | Quem usa | Acesso |
| --- | --- | --- |
| `/` | todos | página inicial com os três atalhos |
| `/solicitar` | líderes de área, heads e pastores | aberto para quem tem o link (ou `SENHA_LIDERES`, se definida) |
| `/moderacao` | líder de tecnologia e o head dele | nome + `SENHA_MODERACAO` |
| `/kanban` | time de tecnologia | `SENHA_KANBAN` |

O que muda em relação ao módulo do backoffice:

- Sem login Zion: os papéis viram senhas compartilhadas (sessão de 30 dias; trocar a senha desloga todo mundo).
- No formulário, nome, e-mail e WhatsApp são digitados pelo líder e ficam salvos no navegador dele.
- Na moderação, o nome digitado na entrada aparece em "Visto por" e "Decidido por".
- Banco Postgres próprio (`DATABASE_URL`). As tabelas são criadas sozinhas na primeira requisição
  (`db/schema.sql`, com a mesma lista inicial de áreas).

Todo o resto é igual: áreas abrem e fecham na moderação, abrir marca "Em análise", aprovar cria o card no
Backlog, Kanban com arrastar e soltar, "Pegar pra mim", prazos com selo "Em atraso", histórico e comentários.

## Rodar local

```bash
cp .env.example .env.local   # preencha DATABASE_URL e as senhas
npm install
npm run dev                  # http://localhost:3000
```

## Publicar (Render + Supabase, plano gratuito)

1. Supabase: crie um projeto e copie a connection string do **Session pooler** (porta 5432).
2. Render: **New > Blueprint**, aponte para este repositório (o `render.yaml` está nesta pasta; ou crie um
   Web Service com Root Directory `solicitacao-projetos-web`, build `npm ci && npm run build`, start `npm start`).
3. Preencha `DATABASE_URL`, `SENHA_MODERACAO`, `SENHA_KANBAN` (e `SENHA_LIDERES`, se quiser).

No plano gratuito do Render o serviço "dorme" depois de 15 minutos sem acesso; o primeiro acesso depois
disso leva cerca de 1 minuto.

## Áreas da igreja

Edite direto no banco (tabela `church_areas`): insira linhas novas ou mude `is_active` para `false`.

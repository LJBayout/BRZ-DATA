# BRAZ – Brazilian regulations API

MongoDB + Express API for the LexML URNs dataset (`lexml_urns.json`). Data is streamed into MongoDB and exposed via REST.

## Quick start

**Um único app:** API + UI em **http://localhost:3000**. Não há mais serviço na porta 8000. Se tiver um container antigo (ex.: braz-dashboard), pare com `docker stop braz-dashboard` ou `docker compose down --remove-orphans`.

1. **Subir os containers (Mongo + API com UI)**

   ```bash
   docker compose up -d
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Import data** (streams JSON → mongoimport; no Node inserts, so it’s fast)

   ```bash
   npm run import:sample   # first 50k records
   npm run import          # full lexml_urns.json (streamed into MongoDB)
   ```

4. **Run the API**

   ```bash
   npm start
   ```

5. **App (UI + API)**

   Um único app em **http://localhost:3000/** — API Express + interface React (lista, mapeamento URN, estatísticas, documento, rastreio).

   - Estatísticas (total, por autoridade, por tipo URN)
   - Filtros: Autoridade e Tipo (Legislação / Jurisprudência)
   - Tabela com ID, tipo mapeado pela URN, título, URN
   - Ao clicar em um ID: painel de **rastreio** (referências na ementa, “citado por”, “este doc cita”)

6. **API**

   - List: `GET /regulations?page=1&limit=20&authority=Federal&kind=legislacao`
   - Stats: `GET /regulations/stats` (inclui `byKind`)
   - Detalhe: `GET /regulations/:id`
   - **Rastreio:** `GET /regulations/:id/trace` (documento + cites + citedBy + referências)
   - Health: `GET /health`

## Environment

Copy `.env.example` to `.env` and set:

- `PORT` – API port (default 3000)
- `MONGODB_URI` – MongoDB connection (default `mongodb://localhost:27017/braz`)

## Mapeamento URN e rastreio

- **Map URNs** (classifica legislação vs jurisprudência e extrai referências da ementa):
  ```bash
  npm run map-urns        # urnKind, urnDocType, referencias
  npm run map-urns-trace # + resolve “Lei nº X” e popula Trace (citado por / cita)
  ```
- Com isso, o dashboard passa a mostrar contagens por tipo e o painel de rastreio com “citado por” / “este doc cita” resolvidos.

## Data model

Cada documento: `id`, `urn`, `title`, `authority`, `type`, `status`, `ementa`. Opcionais (preenchidos por `map-urns`): `urnKind`, `urnDocType`, `referencias`. Collection **Trace**: vínculos sourceId → targetId (cita/altera/revoga).

## Frontend de referência (lexml-rag-viz)

O projeto **lexml-rag-viz** (React 19, TypeScript, Vite, Tailwind, shadcn/ui, Recharts) é a referência de UI: Dashboard, Live Monitor, Corpus Analytics, Semantic Search, RAG Pipeline. No BRAZ:

- **`client/public/corpus-data.json`** — metadados do corpus LexML (totais oficiais, tipos, autoridades, décadas). Servido em `/corpus-data.json` no build. Pode ser usado na UI para gráficos de corpus (ex.: Estatísticas) além dos dados em tempo real de `GET /regulations/stats`.
- Para reutilizar o frontend completo do lexml-rag-viz seria preciso adaptar as chamadas de API (lexml-rag-viz usa `/api/dashboard`, `/api/rag/status`, etc.; BRAZ usa `/regulations`, `/regulations/stats`).

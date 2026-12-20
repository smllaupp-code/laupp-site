-- Mini CRM de links curtos (laupp.com.br/w/<codigo>). Banco D1 "laupp-links", binding LINKS.
-- Aplicar: wrangler d1 execute laupp-links --remote --file scripts/d1_links_schema.sql (feito por scripts/links_preparar.mjs).
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL UNIQUE,
  parceira TEXT NOT NULL,
  lead TEXT NOT NULL,
  opcao INTEGER NOT NULL,
  destino TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  UNIQUE (parceira, lead, opcao)
);
CREATE TABLE IF NOT EXISTS cliques (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL,
  ts TEXT NOT NULL,
  ip TEXT,
  navegador TEXT,
  aparelho TEXT,
  cidade TEXT,
  operadora TEXT,
  robo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS cliques_link ON cliques (link_id, ts);
CREATE INDEX IF NOT EXISTS cliques_ts ON cliques (ts);

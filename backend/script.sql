CREATE TABLE IF NOT EXISTS public.pescador (
  id_pescador SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  telefone VARCHAR(20),
  endereco VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS public.local_pesca (
  id_local SERIAL PRIMARY KEY,
  nome_area VARCHAR(255) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  situacao VARCHAR(100),
  descricao TEXT
);

CREATE TABLE IF NOT EXISTS public.equipamento (
  id_equipamento SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  tipo VARCHAR(100),
  descricao TEXT
);

ALTER TABLE public.pescador DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.local_pesca DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipamento DISABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

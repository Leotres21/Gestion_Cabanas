-- ==========================================
-- NatureCRM Pro — Tabla clients (Base de Clientes)
-- Ejecutar en Supabase SQL Editor
-- ==========================================

CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  lastname TEXT,
  phone TEXT,
  email TEXT,
  city TEXT,
  id_number TEXT,
  tags TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar Row Level Security
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Política de acceso abierto
CREATE POLICY "Allow full access to clients" ON clients 
  FOR ALL USING (true) WITH CHECK (true);

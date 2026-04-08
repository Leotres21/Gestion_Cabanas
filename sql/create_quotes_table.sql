-- ==========================================
-- NatureCRM Pro — Tabla quotes (Cotizaciones/Leads)
-- Ejecutar en Supabase SQL Editor
-- ==========================================

CREATE TABLE IF NOT EXISTS quotes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_phone TEXT,
  client_email TEXT,
  source_channel TEXT DEFAULT 'WhatsApp',
  check_in_desired DATE,
  check_out_desired DATE,
  guests INTEGER DEFAULT 2,
  cabin_interest TEXT,
  budget NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'Nueva',
  next_followup DATE,
  advisor TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar Row Level Security (requerido por Supabase)
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;

-- Política de acceso abierto (para uso con anon key)
CREATE POLICY "Allow full access to quotes" ON quotes 
  FOR ALL USING (true) WITH CHECK (true);

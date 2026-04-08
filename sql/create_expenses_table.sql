-- ==========================================
-- NatureCRM Pro — Tabla expenses (Gastos Operativos)
-- Ejecutar en Supabase SQL Editor
-- ==========================================

CREATE TABLE IF NOT EXISTS expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  concept TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  category TEXT DEFAULT 'Operativo',
  expense_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar Row Level Security
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Política de acceso abierto
CREATE POLICY "Allow full access to expenses" ON expenses 
  FOR ALL USING (true) WITH CHECK (true);

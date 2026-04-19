-- ============================================================
-- SISTEMA DE RENDIMIENTO IT - MeruQ
-- Script SQL para Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- ─── 1. TABLAS ─────────────────────────────────────────────

-- Tabla de perfiles (extiende auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de empresas
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de departamentos
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de casos
CREATE TABLE IF NOT EXISTS public.cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id),
  department_id UUID NOT NULL REFERENCES public.departments(id),
  requester_name TEXT NOT NULL,
  description TEXT NOT NULL,
  assigned_to UUID NOT NULL REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'Solicitud' CHECK (status IN ('Solicitud', 'En Ejecución', 'Culminada')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de subtareas
CREATE TABLE IF NOT EXISTS public.subtasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 2. TRIGGER updated_at ──────────────────────────────────

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_cases_updated_at ON public.cases;
CREATE TRIGGER set_cases_updated_at
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── 3. TRIGGER AUTO-CREATE PROFILE ─────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'member')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── 4. ROW LEVEL SECURITY ──────────────────────────────────

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;

-- Profiles: cualquier autenticado puede leer, solo actualizar el propio
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Companies y Departments: solo lectura para autenticados
DROP POLICY IF EXISTS "companies_select" ON public.companies;
CREATE POLICY "companies_select" ON public.companies
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "departments_select" ON public.departments;
CREATE POLICY "departments_select" ON public.departments
  FOR SELECT TO authenticated USING (true);

-- Cases: CRUD para autenticados
DROP POLICY IF EXISTS "cases_select" ON public.cases;
CREATE POLICY "cases_select" ON public.cases
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "cases_insert" ON public.cases;
CREATE POLICY "cases_insert" ON public.cases
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "cases_update" ON public.cases;
CREATE POLICY "cases_update" ON public.cases
  FOR UPDATE TO authenticated USING (true);

-- Subtasks: CRUD para autenticados
DROP POLICY IF EXISTS "subtasks_select" ON public.subtasks;
CREATE POLICY "subtasks_select" ON public.subtasks
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "subtasks_insert" ON public.subtasks;
CREATE POLICY "subtasks_insert" ON public.subtasks
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "subtasks_update" ON public.subtasks;
CREATE POLICY "subtasks_update" ON public.subtasks
  FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "subtasks_delete" ON public.subtasks;
CREATE POLICY "subtasks_delete" ON public.subtasks
  FOR DELETE TO authenticated USING (true);

-- ─── 5. DATOS SEED ──────────────────────────────────────────

-- EMPRESAS
INSERT INTO public.companies (name) VALUES
  ('Venepac'),
  ('IMB'),
  ('QFI')
ON CONFLICT (name) DO NOTHING;

-- DEPARTAMENTOS VENEPAC
INSERT INTO public.departments (name, company_id)
SELECT dept.name, c.id
FROM (VALUES
  ('Departamento de IT'),
  ('Departamento de Marketing'),
  ('Departamento de RMA'),
  ('Departamento de Ventas'),
  ('Departamento de Servicios Financieros'),
  ('Departamento de Administración'),
  ('Departamento de Recursos Humanos'),
  ('Departamento de Compras'),
  ('Departamento de Almacén'),
  ('Departamento de Logística')
) AS dept(name)
CROSS JOIN (SELECT id FROM public.companies WHERE name = 'Venepac') AS c
WHERE NOT EXISTS (
  SELECT 1 FROM public.departments d WHERE d.name = dept.name AND d.company_id = c.id
);

-- DEPARTAMENTOS IMB
INSERT INTO public.departments (name, company_id)
SELECT dept.name, c.id
FROM (VALUES
  ('Departamento de Ventas'),
  ('Departamento de Administración'),
  ('Departamento de Servicios Financieros'),
  ('Departamento de Alistamiento y Logística'),
  ('Departamento de Post Ventas')
) AS dept(name)
CROSS JOIN (SELECT id FROM public.companies WHERE name = 'IMB') AS c
WHERE NOT EXISTS (
  SELECT 1 FROM public.departments d WHERE d.name = dept.name AND d.company_id = c.id
);

-- DEPARTAMENTOS QFI
INSERT INTO public.departments (name, company_id)
SELECT dept.name, c.id
FROM (VALUES
  ('Departamento de Ventas'),
  ('Departamento de Administración'),
  ('Departamento de Servicios Financieros'),
  ('Departamento de Alistamiento y Logística'),
  ('Departamento de Post Ventas')
) AS dept(name)
CROSS JOIN (SELECT id FROM public.companies WHERE name = 'QFI') AS c
WHERE NOT EXISTS (
  SELECT 1 FROM public.departments d WHERE d.name = dept.name AND d.company_id = c.id
);

-- ─── FIN DEL SCRIPT ─────────────────────────────────────────
-- Verificar resultados:
-- SELECT * FROM public.companies;
-- SELECT * FROM public.departments ORDER BY company_id, name;
-- SELECT count(*) FROM public.profiles;

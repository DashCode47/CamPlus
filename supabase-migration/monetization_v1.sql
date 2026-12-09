-- =====================================================
-- CamPlus — Monetización v1
-- Destacados, arriendos, banners de patrocinadores, empleos y métricas.
-- Idempotente: se puede ejecutar más de una vez.
-- Ver MONETIZACION_ROADMAP.md
-- =====================================================

-- -----------------------------------------------------
-- 1. Establecimientos destacados (negocios que pagan)
-- -----------------------------------------------------
ALTER TABLE public.establishments
  ADD COLUMN IF NOT EXISTS "isFeatured"    BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "featuredUntil" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "sponsorTier"   TEXT CHECK ("sponsorTier" IN ('BASIC', 'PREMIUM'));

CREATE INDEX IF NOT EXISTS establishments_featured_idx
  ON public.establishments ("isFeatured", "featuredUntil");

-- -----------------------------------------------------
-- 2. Marketplace: destacados + categoría Arriendos
-- -----------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS "isFeatured"    BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "featuredUntil" TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS products_featured_idx
  ON public.products ("isFeatured", "featuredUntil");

-- products.category es TEXT: la categoría HOUSING (Arriendos) no requiere cambios de esquema.

-- -----------------------------------------------------
-- 3. Eventos destacados y venta de entradas (fase 3)
-- -----------------------------------------------------
-- events usa snake_case en español; el precio ya existe en la columna "precio".
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS ticket_url  TEXT;

-- -----------------------------------------------------
-- 4. Banners de patrocinadores
-- -----------------------------------------------------
ALTER TABLE public.banner
  ADD COLUMN IF NOT EXISTS "sponsorName" TEXT,
  ADD COLUMN IF NOT EXISTS "linkUrl"     TEXT,
  ADD COLUMN IF NOT EXISTS "startsAt"    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "endsAt"      TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "priority"    INTEGER NOT NULL DEFAULT 0;

-- -----------------------------------------------------
-- 5. Premium estudiantil (preparado para fase 3)
-- -----------------------------------------------------
-- profiles usa snake_case.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_premium    BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS premium_until TIMESTAMPTZ;

-- -----------------------------------------------------
-- 6. Bolsa de empleo y prácticas
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_postings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  company       TEXT NOT NULL,
  company_logo  TEXT,
  description   TEXT NOT NULL,
  job_type      TEXT NOT NULL DEFAULT 'INTERNSHIP'
                CHECK (job_type IN ('INTERNSHIP', 'PART_TIME', 'FULL_TIME', 'FREELANCE')),
  modality      TEXT NOT NULL DEFAULT 'ONSITE'
                CHECK (modality IN ('ONSITE', 'REMOTE', 'HYBRID')),
  location      TEXT,
  salary        TEXT,
  careers       TEXT[] NOT NULL DEFAULT '{}',
  apply_url     TEXT,
  contact_email TEXT,
  is_featured   BOOLEAN NOT NULL DEFAULT FALSE,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at    TIMESTAMPTZ DEFAULT (now() + INTERVAL '30 days'),
  created_by    UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS job_postings_active_idx
  ON public.job_postings (is_active, expires_at);

ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;

-- Los estudiantes autenticados ven las ofertas activas y vigentes.
-- Las ofertas se cargan desde el panel de Supabase (las pagan las empresas).
DROP POLICY IF EXISTS job_postings_select_active ON public.job_postings;
CREATE POLICY job_postings_select_active ON public.job_postings
  FOR SELECT TO authenticated
  USING (is_active AND (expires_at IS NULL OR expires_at > now()));

-- -----------------------------------------------------
-- 7. Métricas (impresiones, clics y contactos) para vender anuncios
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.engagement_events (
  id          BIGSERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL
              CHECK (entity_type IN ('BANNER', 'ESTABLISHMENT', 'PROMOTION', 'PRODUCT', 'JOB', 'EVENT')),
  entity_id   TEXT NOT NULL,
  event_type  TEXT NOT NULL
              CHECK (event_type IN ('IMPRESSION', 'CLICK', 'CONTACT')),
  user_id     UUID DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS engagement_events_entity_idx
  ON public.engagement_events (entity_type, entity_id, created_at);

ALTER TABLE public.engagement_events ENABLE ROW LEVEL SECURITY;

-- Los usuarios solo pueden INSERTAR sus propios eventos; nadie los lee desde la app.
DROP POLICY IF EXISTS engagement_events_insert_own ON public.engagement_events;
CREATE POLICY engagement_events_insert_own ON public.engagement_events
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- Resumen de 30 días por anuncio (solo admin / service_role)
CREATE OR REPLACE VIEW public.engagement_summary_30d
WITH (security_invoker = true) AS
SELECT
  entity_type,
  entity_id,
  COUNT(*) FILTER (WHERE event_type = 'IMPRESSION') AS impressions,
  COUNT(*) FILTER (WHERE event_type = 'CLICK')      AS clicks,
  COUNT(*) FILTER (WHERE event_type = 'CONTACT')    AS contacts,
  COUNT(DISTINCT user_id)                           AS unique_users,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE event_type = 'CLICK')
    / NULLIF(COUNT(*) FILTER (WHERE event_type = 'IMPRESSION'), 0), 2
  ) AS ctr_percent
FROM public.engagement_events
WHERE created_at > now() - INTERVAL '30 days'
GROUP BY entity_type, entity_id;

REVOKE ALL ON public.engagement_summary_30d FROM anon, authenticated;

-- -----------------------------------------------------
-- 8. Datos de ejemplo (opcional — borrar en producción)
-- -----------------------------------------------------
-- INSERT INTO public.job_postings (title, company, description, job_type, modality, location, salary, careers, apply_url, is_featured)
-- VALUES
--   ('Pasante de Desarrollo Web', 'Empresa Demo', 'Apoyo en desarrollo de aplicaciones web con React y Node.', 'INTERNSHIP', 'HYBRID', 'Sangolquí', '$450/mes', ARRAY['Software', 'TI'], 'https://example.com/postular', true),
--   ('Asistente de Topografía (medio tiempo)', 'Constructora Demo', 'Levantamientos topográficos en obras del Valle de los Chillos.', 'PART_TIME', 'ONSITE', 'San Rafael', 'A convenir', ARRAY['Civil'], NULL, false);

-- -----------------------------------------------------
-- 9. Fix: banner usa "updatedAt" (camelCase); el trigger genérico escribía updated_at y rompía todo UPDATE.
-- -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_camel_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW."updatedAt" = now();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS update_banner_updated_at ON public.banner;
CREATE TRIGGER update_banner_updated_at BEFORE UPDATE ON public.banner
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_camel_column();

-- -----------------------------------------------------
-- 10. Fix: unificar categorías de products con los códigos de la app (+ HOUSING y SERVICES)
-- -----------------------------------------------------
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS "Product_category_check";
UPDATE public.products SET category = CASE category
  WHEN 'TECNOLOGIA' THEN 'TECHNOLOGY'
  WHEN 'LIBROS'     THEN 'BOOKS'
  WHEN 'SERVICIOS'  THEN 'SERVICES'
  WHEN 'COMIDA'     THEN 'OTHER'
  WHEN 'OTROS'      THEN 'OTHER'
  ELSE category END;
ALTER TABLE public.products ADD CONSTRAINT "Product_category_check"
  CHECK (category IN ('BOOKS', 'UNIFORMS', 'TECHNOLOGY', 'HOME', 'HOUSING', 'SERVICES', 'OTHER'));

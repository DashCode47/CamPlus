-- =====================================================
-- CamPlus — Retención v1: horario de clases ("Mi día")
-- Cada estudiante gestiona su propio horario (privado, RLS por dueño).
-- =====================================================
CREATE TABLE IF NOT EXISTS public.class_schedule (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject     text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 80),
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 1 AND 7), -- ISO: 1 = lunes … 7 = domingo
  start_time  time NOT NULL,
  end_time    time NOT NULL,
  classroom   text CHECK (char_length(classroom) <= 40),
  teacher     text CHECK (char_length(teacher) <= 60),
  color       text CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT class_schedule_time_order CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS class_schedule_user_day_idx
  ON public.class_schedule (user_id, day_of_week, start_time);

ALTER TABLE public.class_schedule ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS class_schedule_owner_all ON public.class_schedule;
CREATE POLICY class_schedule_owner_all ON public.class_schedule
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at_snake()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS class_schedule_set_updated_at ON public.class_schedule;
CREATE TRIGGER class_schedule_set_updated_at BEFORE UPDATE ON public.class_schedule
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_snake();

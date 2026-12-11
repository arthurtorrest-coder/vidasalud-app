-- =========================================================
-- Tabla: mensajes_equipo
-- Mensajería interna admin <-> médico para coordinación operativa
-- (pacientes esperando, reasignaciones, avisos urgentes).
-- Un hilo por médico: medico_id = profiles.id del médico.
-- (src/screens/Admin/AdminMensajes.jsx,
--  src/screens/Doctor/MensajesEquipo.jsx,
--  src/screens/Doctor/TarjetaMensajesEquipo.jsx)
-- Corre este script en el SQL Editor de Supabase
-- =========================================================

CREATE TABLE IF NOT EXISTS public.mensajes_equipo (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id    UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  remitente_id UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  de_admin     BOOLEAN     NOT NULL,
  contenido    TEXT        NOT NULL CHECK (char_length(contenido) BETWEEN 1 AND 2000),
  urgente      BOOLEAN     NOT NULL DEFAULT FALSE,
  leido        BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_me_medico_fecha ON public.mensajes_equipo(medico_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_me_no_leidos    ON public.mensajes_equipo(medico_id, de_admin) WHERE leido = FALSE;

-- ── Solo se puede cambiar "leido" después de enviado ──────────────
REVOKE UPDATE ON public.mensajes_equipo FROM authenticated;
GRANT  UPDATE (leido) ON public.mensajes_equipo TO authenticated;

-- ── RLS ────────────────────────────────────────────────────────
ALTER TABLE public.mensajes_equipo ENABLE ROW LEVEL SECURITY;

-- Médico: ve solo su hilo, escribe solo como él mismo (nunca como admin),
-- y solo puede marcar como leídos los mensajes que le envió el admin.
DROP POLICY IF EXISTS "me_medico_select" ON public.mensajes_equipo;
CREATE POLICY "me_medico_select" ON public.mensajes_equipo
  FOR SELECT USING (auth.uid() = medico_id);

DROP POLICY IF EXISTS "me_medico_insert" ON public.mensajes_equipo;
CREATE POLICY "me_medico_insert" ON public.mensajes_equipo
  FOR INSERT WITH CHECK (
    auth.uid() = medico_id
    AND auth.uid() = remitente_id
    AND de_admin = FALSE
  );

DROP POLICY IF EXISTS "me_medico_update_leido" ON public.mensajes_equipo;
CREATE POLICY "me_medico_update_leido" ON public.mensajes_equipo
  FOR UPDATE USING (auth.uid() = medico_id AND de_admin = TRUE)
  WITH CHECK (auth.uid() = medico_id AND de_admin = TRUE);

-- Admin: acceso total (ver todos los hilos, escribir, marcar leídos).
DROP POLICY IF EXISTS "me_admin_all" ON public.mensajes_equipo;
CREATE POLICY "me_admin_all" ON public.mensajes_equipo
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── Realtime ────────────────────────────────────────────────────────
-- Mensajes en vivo, badge de no leídos y aviso urgente al médico.
ALTER PUBLICATION supabase_realtime ADD TABLE public.mensajes_equipo;

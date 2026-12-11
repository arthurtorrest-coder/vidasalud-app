import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { C } from '../../lib/tokens'
import HiloMensajes from '../../components/HiloMensajes'

const ATAJOS = [
  { etiqueta: 'Paciente esperando',  texto: 'Tienes un paciente esperando en tu sala. Por favor conéctate ahora a la videollamada.', urgente: true },
  { etiqueta: 'Confirmar cita',      texto: '¿Puedes confirmar si atenderás tu cita de hoy?', urgente: false },
  { etiqueta: 'Llámame',             texto: 'Por favor comunícate conmigo cuando puedas.', urgente: false },
  { etiqueta: 'Reasignar cita',      texto: 'Necesitamos reasignar una de tus citas. Responde si no puedes atenderla.', urgente: true },
]

function fmtCorto(iso) {
  const d = new Date(iso)
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  const dia = d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  return dia === hoy
    ? d.toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short' })
}

function iniciales(m) {
  return `${m.nombres?.[0] ?? ''}${m.apellidos?.[0] ?? ''}`.toUpperCase() || '?'
}

export default function AdminMensajes() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { user } = useAuthStore()

  const [medicos,   setMedicos]   = useState([])
  const [mensajes,  setMensajes]  = useState([])
  const [loading,   setLoading]   = useState(true)
  const [enviando,  setEnviando]  = useState(false)
  const [busqueda,  setBusqueda]  = useState('')

  const sel = params.get('medico')

  const cargar = useCallback(async () => {
    const [medRes, msgRes] = await Promise.all([
      supabase
        .from('doctors')
        .select('id, profile_id, nombres, apellidos, especialidad, activo')
        .eq('aprobado', true)
        .not('profile_id', 'is', null),
      supabase
        .from('mensajes_equipo')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000),
    ])
    if (medRes.error) toast.error('No se pudo cargar la lista de médicos')
    if (msgRes.error) toast.error('No se pudieron cargar los mensajes. ¿Corriste la migración?')
    setMedicos(medRes.data ?? [])
    setMensajes((msgRes.data ?? []).slice().reverse())
    setLoading(false)
  }, [])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    const channel = supabase
      .channel('admin-mensajes-equipo')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes_equipo' }, ({ new: m }) => {
        setMensajes(prev => prev.some(x => x.id === m.id) ? prev : [...prev, m])
        if (!m.de_admin) toast('💬 Nuevo mensaje de un médico', { duration: 4000 })
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mensajes_equipo' }, ({ new: m }) => {
        setMensajes(prev => prev.map(x => x.id === m.id ? { ...x, ...m } : x))
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const resumen = useMemo(() => {
    const mapa = new Map()
    for (const m of mensajes) {
      const r = mapa.get(m.medico_id) ?? { ultimo: null, noLeidos: 0 }
      r.ultimo = m
      if (!m.de_admin && !m.leido) r.noLeidos += 1
      mapa.set(m.medico_id, r)
    }
    return mapa
  }, [mensajes])

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return medicos
      .filter(d => !q || `${d.nombres} ${d.apellidos} ${d.especialidad ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const ra = resumen.get(a.profile_id), rb = resumen.get(b.profile_id)
        if ((rb?.noLeidos ?? 0) !== (ra?.noLeidos ?? 0)) return (rb?.noLeidos ?? 0) - (ra?.noLeidos ?? 0)
        const ta = ra?.ultimo?.created_at ?? '', tb = rb?.ultimo?.created_at ?? ''
        if (ta !== tb) return tb.localeCompare(ta)
        return `${a.nombres} ${a.apellidos}`.localeCompare(`${b.nombres} ${b.apellidos}`)
      })
  }, [medicos, resumen, busqueda])

  const medicoSel = medicos.find(d => d.profile_id === sel) ?? null
  const hilo = useMemo(() => mensajes.filter(m => m.medico_id === sel), [mensajes, sel])
  const sinLeer = resumen.get(sel)?.noLeidos ?? 0

  useEffect(() => {
    if (!sel || sinLeer === 0) return
    supabase
      .from('mensajes_equipo')
      .update({ leido: true })
      .eq('medico_id', sel).eq('de_admin', false).eq('leido', false)
      .then(({ error }) => {
        if (!error) setMensajes(prev => prev.map(m =>
          m.medico_id === sel && !m.de_admin ? { ...m, leido: true } : m))
      })
  }, [sel, sinLeer])

  async function enviar({ contenido, urgente }) {
    if (!sel || !user?.id) return false
    setEnviando(true)
    const { data, error } = await supabase
      .from('mensajes_equipo')
      .insert({ medico_id: sel, remitente_id: user.id, de_admin: true, contenido, urgente })
      .select()
      .single()
    setEnviando(false)
    if (error) { toast.error('No se pudo enviar el mensaje'); return false }
    setMensajes(prev => prev.some(x => x.id === data.id) ? prev : [...prev, data])
    return true
  }

  return (
    <div style={{
      height: '100dvh', display: 'flex', flexDirection: 'column',
      background: C.gray100, fontFamily: 'inherit',
    }}>
      <style>{`
        .me-wrap { flex: 1; min-height: 0; display: flex; }
        .me-list { flex: 1; display: flex; flex-direction: column; min-height: 0; background: ${C.white}; }
        .me-thread { flex: 1; display: none; flex-direction: column; min-height: 0; }
        .me-wrap.has-sel .me-list { display: none; }
        .me-wrap.has-sel .me-thread { display: flex; }
        .me-volver { display: inline-flex; }
        @media (min-width: 820px) {
          .me-list, .me-wrap.has-sel .me-list { display: flex; flex: 0 0 340px; border-right: 1px solid ${C.gray200}; }
          .me-thread, .me-wrap.has-sel .me-thread { display: flex; }
          .me-volver { display: none; }
        }
      `}</style>
      <Toaster position="top-center" />

      <div style={{
        background: C.green800, color: C.white, padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
      }}>
        <button
          onClick={() => navigate('/admin/panel')}
          style={{ background: 'none', border: 'none', color: C.white, fontSize: 20, cursor: 'pointer', padding: 0 }}
          aria-label="Volver al panel"
        >←</button>
        <div style={{ fontSize: 16, fontWeight: 800 }}>💬 Mensajes con médicos</div>
      </div>

      <div className={`me-wrap ${sel ? 'has-sel' : ''}`}>
        <div className="me-list">
          <div style={{ padding: 12, borderBottom: `1px solid ${C.gray200}` }}>
            <input
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Buscar médico o especialidad…"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 10,
                border: `1.5px solid ${C.gray200}`, fontSize: 13, fontFamily: 'inherit', outline: 'none',
              }}
            />
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {loading && <div style={{ padding: 20, color: C.gray400, fontSize: 13 }}>Cargando…</div>}
            {!loading && lista.length === 0 && (
              <div style={{ padding: 20, color: C.gray400, fontSize: 13 }}>No hay médicos para mostrar.</div>
            )}
            {lista.map(d => {
              const r = resumen.get(d.profile_id)
              const activo = d.profile_id === sel
              return (
                <div
                  key={d.id}
                  onClick={() => setParams({ medico: d.profile_id })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px',
                    cursor: 'pointer', borderBottom: `1px solid ${C.gray100}`,
                    background: activo ? C.green50 : C.white,
                  }}
                >
                  <div style={{
                    width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                    background: C.green100, color: C.green800, fontWeight: 800, fontSize: 14,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{iniciales(d)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.gray900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {d.nombres} {d.apellidos}
                    </div>
                    <div style={{ fontSize: 12, color: C.gray500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r?.ultimo
                        ? `${r.ultimo.de_admin ? 'Tú: ' : ''}${r.ultimo.contenido}`
                        : d.especialidad ?? 'Sin mensajes'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                    {r?.ultimo && <span style={{ fontSize: 11, color: C.gray400 }}>{fmtCorto(r.ultimo.created_at)}</span>}
                    {r?.noLeidos > 0 && (
                      <span style={{
                        background: C.red600, color: C.white, fontSize: 11, fontWeight: 800,
                        minWidth: 20, height: 20, borderRadius: 10, padding: '0 5px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>{r.noLeidos}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="me-thread">
          {!medicoSel ? (
            <div style={{ margin: 'auto', color: C.gray400, fontSize: 14, padding: 24, textAlign: 'center' }}>
              Elige un médico para ver o iniciar la conversación.
            </div>
          ) : (
            <>
              <div style={{
                background: C.white, borderBottom: `1px solid ${C.gray200}`,
                padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
              }}>
                <button
                  className="me-volver"
                  onClick={() => setParams({})}
                  style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', padding: 0, color: C.gray700 }}
                  aria-label="Volver a la lista"
                >←</button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: C.gray900 }}>
                    {medicoSel.nombres} {medicoSel.apellidos}
                  </div>
                  <div style={{ fontSize: 12, color: C.gray500 }}>{medicoSel.especialidad}</div>
                </div>
              </div>
              <HiloMensajes
                mensajes={hilo}
                soyAdmin
                onEnviar={enviar}
                enviando={enviando}
                atajos={ATAJOS}
                permitirUrgente
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

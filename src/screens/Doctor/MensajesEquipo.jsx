import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { C } from '../../lib/tokens'
import HiloMensajes from '../../components/HiloMensajes'

const ATAJOS = [
  { etiqueta: 'Me conecto ahora',   texto: 'Recibido. Me conecto ahora a la videollamada.' },
  { etiqueta: 'Unos minutos',       texto: 'Recibido. Me conecto en unos minutos.' },
  { etiqueta: 'No puedo atender',   texto: 'No podré atender esta cita. Por favor reasignarla a otro médico.' },
  { etiqueta: 'Problema técnico',   texto: 'Tengo un problema técnico para conectarme. Estoy intentando resolverlo.' },
]

export default function MensajesEquipo() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [mensajes, setMensajes] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(async () => {
    if (!user?.id) return
    const { data, error } = await supabase
      .from('mensajes_equipo')
      .select('*')
      .eq('medico_id', user.id)
      .order('created_at', { ascending: true })
      .limit(500)
    if (error) toast.error('No se pudieron cargar los mensajes')
    setMensajes(data ?? [])
    setLoading(false)
  }, [user?.id])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`mensajes-equipo-hilo-${user.id}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes_equipo', filter: `medico_id=eq.${user.id}` },
        ({ new: m }) => setMensajes(prev => prev.some(x => x.id === m.id) ? prev : [...prev, m]))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'mensajes_equipo', filter: `medico_id=eq.${user.id}` },
        ({ new: m }) => setMensajes(prev => prev.map(x => x.id === m.id ? { ...x, ...m } : x)))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id])

  const sinLeer = useMemo(() => mensajes.filter(m => m.de_admin && !m.leido).length, [mensajes])

  useEffect(() => {
    if (!user?.id || sinLeer === 0) return
    supabase
      .from('mensajes_equipo')
      .update({ leido: true })
      .eq('medico_id', user.id).eq('de_admin', true).eq('leido', false)
      .then(({ error }) => {
        if (!error) setMensajes(prev => prev.map(m => m.de_admin ? { ...m, leido: true } : m))
      })
  }, [user?.id, sinLeer])

  async function enviar({ contenido }) {
    if (!user?.id) return false
    setEnviando(true)
    const { data, error } = await supabase
      .from('mensajes_equipo')
      .insert({ medico_id: user.id, remitente_id: user.id, de_admin: false, contenido, urgente: false })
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
      maxWidth: 560, margin: '0 auto', background: C.white, fontFamily: 'inherit',
    }}>
      <Toaster position="top-center" />
      <div style={{
        background: C.green800, color: C.white, padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
      }}>
        <button
          onClick={() => navigate('/medico/panel')}
          style={{ background: 'none', border: 'none', color: C.white, fontSize: 20, cursor: 'pointer', padding: 0 }}
          aria-label="Volver al panel"
        >←</button>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800 }}>Mensajes de VIDASALUD</div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>Coordinación con la administración de la clínica</div>
        </div>
      </div>

      {loading ? (
        <div style={{ margin: 'auto', color: C.gray400, fontSize: 13 }}>Cargando…</div>
      ) : (
        <HiloMensajes
          mensajes={mensajes}
          soyAdmin={false}
          onEnviar={enviar}
          enviando={enviando}
          atajos={ATAJOS}
        />
      )}
    </div>
  )
}

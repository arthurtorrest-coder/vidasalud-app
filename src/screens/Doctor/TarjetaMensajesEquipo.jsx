import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { C } from '../../lib/tokens'

function sonar(repeticiones) {
  try {
    const AudioCtx = window.AudioContext || window['webkitAudioContext']
    const ctx  = new AudioCtx()
    const gain = ctx.createGain()
    gain.connect(ctx.destination)
    for (let i = 0; i < repeticiones; i++) {
      const osc = ctx.createOscillator()
      const t   = ctx.currentTime + i * 0.45
      osc.connect(gain)
      osc.type = 'square'
      osc.frequency.setValueAtTime(i % 2 ? 660 : 880, t)
      gain.gain.setValueAtTime(0.2, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
      osc.start(t)
      osc.stop(t + 0.35)
    }
  } catch { /* audio no disponible */ }
}

export default function TarjetaMensajesEquipo() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [noLeidos, setNoLeidos] = useState(0)
  const [urgente,  setUrgente]  = useState(false)

  const contar = useCallback(async () => {
    if (!user?.id) return
    const { data, error } = await supabase
      .from('mensajes_equipo')
      .select('urgente')
      .eq('medico_id', user.id).eq('de_admin', true).eq('leido', false)
    if (error) return
    setNoLeidos(data.length)
    setUrgente(data.some(m => m.urgente))
  }, [user?.id])

  useEffect(() => { contar() }, [contar])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`mensajes-equipo-tarjeta-${user.id}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes_equipo', filter: `medico_id=eq.${user.id}` },
        ({ new: m }) => {
          if (!m.de_admin) return
          contar()
          sonar(m.urgente ? 4 : 2)
          toast(m.urgente ? `🚨 URGENTE: ${m.contenido}` : `💬 VIDASALUD: ${m.contenido}`, {
            duration: m.urgente ? 15000 : 6000,
            style: m.urgente ? { background: C.red600, color: C.white, fontWeight: 700 } : undefined,
          })
          if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
            try { new Notification(m.urgente ? '🚨 Mensaje urgente de VIDASALUD' : 'Mensaje de VIDASALUD', { body: m.contenido }) }
            catch { /* notificación no disponible */ }
          }
        })
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'mensajes_equipo', filter: `medico_id=eq.${user.id}` },
        () => contar())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id, contar])

  const alerta = noLeidos > 0
  return (
    <button
      onClick={() => navigate('/medico/mensajes')}
      style={{
        width: '100%', padding: '12px 14px', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer',
        background: urgente ? C.red50 : alerta ? C.amberBg : C.white,
        border: `1.5px solid ${urgente ? C.red : alerta ? '#FDE68A' : C.gray200}`,
        borderRadius: 14, display: 'flex', alignItems: 'center', gap: 10,
      }}
    >
      <span style={{ fontSize: 20, flexShrink: 0 }}>{urgente ? '🚨' : '💬'}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: urgente ? C.red600 : C.gray900 }}>
          Mensajes de VIDASALUD
        </div>
        <div style={{ fontSize: 11, color: C.gray500, marginTop: 2 }}>
          {alerta
            ? `${noLeidos} mensaje${noLeidos > 1 ? 's' : ''} sin leer${urgente ? ' — urgente' : ''}`
            : 'Coordina con la administración de la clínica'}
        </div>
      </div>
      {alerta && (
        <span style={{
          background: C.red600, color: C.white, fontSize: 11, fontWeight: 800,
          minWidth: 20, height: 20, borderRadius: 10, padding: '0 5px',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>{noLeidos}</span>
      )}
      <span style={{ fontSize: 16, color: C.gray400, flexShrink: 0 }}>›</span>
    </button>
  )
}

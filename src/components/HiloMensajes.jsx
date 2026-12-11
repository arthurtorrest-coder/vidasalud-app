import { useState, useEffect, useRef } from 'react'
import { C } from '../lib/tokens'

function fmtHora(iso) {
  return new Date(iso).toLocaleTimeString('es-PE', {
    timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit',
  })
}

function fmtDia(iso) {
  return new Date(iso).toLocaleDateString('es-PE', {
    timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long',
  })
}

function claveDia(iso) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

export default function HiloMensajes({
  mensajes, soyAdmin, onEnviar, enviando, atajos = [], permitirUrgente = false,
}) {
  const [texto, setTexto]     = useState('')
  const [urgente, setUrgente] = useState(false)
  const finRef = useRef(null)

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes.length])

  async function enviar() {
    const contenido = texto.trim()
    if (!contenido || enviando) return
    const ok = await onEnviar({ contenido, urgente })
    if (ok) { setTexto(''); setUrgente(false) }
  }

  function usarAtajo(a) {
    setTexto(a.texto)
    if (permitirUrgente) setUrgente(!!a.urgente)
  }

  let diaAnterior = null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div style={{
        flex: 1, overflowY: 'auto', padding: '14px 14px 8px',
        display: 'flex', flexDirection: 'column', gap: 6, background: C.gray50,
      }}>
        {mensajes.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', color: C.gray400, fontSize: 13, padding: 24 }}>
            Aún no hay mensajes. Escribe el primero.
          </div>
        )}

        {mensajes.map(m => {
          const mio  = m.de_admin === soyAdmin
          const dia  = claveDia(m.created_at)
          const nuevoDia = dia !== diaAnterior
          diaAnterior = dia
          return (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column' }}>
              {nuevoDia && (
                <div style={{
                  alignSelf: 'center', fontSize: 11, fontWeight: 700, color: C.gray500,
                  background: C.gray200, borderRadius: 10, padding: '3px 10px',
                  margin: '8px 0 6px', textTransform: 'capitalize',
                }}>
                  {fmtDia(m.created_at)}
                </div>
              )}
              <div style={{
                alignSelf: mio ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                background: m.urgente ? C.red50 : mio ? C.green600 : C.white,
                color: m.urgente ? C.red600 : mio ? C.white : C.gray900,
                border: m.urgente ? `1.5px solid ${C.red}` : mio ? 'none' : `1px solid ${C.gray200}`,
                borderRadius: mio ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                padding: '8px 12px',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}>
                {m.urgente && (
                  <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.5, marginBottom: 2 }}>
                    🚨 URGENTE
                  </div>
                )}
                <div style={{ fontSize: 14, lineHeight: 1.4, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {m.contenido}
                </div>
                <div style={{
                  fontSize: 10, marginTop: 3, textAlign: 'right',
                  opacity: 0.75,
                }}>
                  {fmtHora(m.created_at)}{mio && (m.leido ? ' · ✓✓ Visto' : ' · ✓ Enviado')}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={finRef} />
      </div>

      <div style={{
        borderTop: `1px solid ${C.gray200}`, background: C.white,
        padding: '8px 12px calc(10px + env(safe-area-inset-bottom, 0px))',
      }}>
        {atajos.length > 0 && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8 }}>
            {atajos.map(a => (
              <button
                key={a.texto}
                onClick={() => usarAtajo(a)}
                style={{
                  flexShrink: 0, fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                  padding: '6px 10px', borderRadius: 14, cursor: 'pointer',
                  background: a.urgente ? C.red50 : C.green50,
                  color: a.urgente ? C.red600 : C.green700,
                  border: `1px solid ${a.urgente ? '#FECACA' : C.green200}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {a.urgente ? '🚨 ' : ''}{a.etiqueta}
              </button>
            ))}
          </div>
        )}

        {permitirUrgente && (
          <label style={{
            display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8,
            fontSize: 12, fontWeight: 700, color: urgente ? C.red600 : C.gray500, cursor: 'pointer',
          }}>
            <input type="checkbox" checked={urgente} onChange={e => setUrgente(e.target.checked)} />
            Marcar como urgente (suena y se destaca en el panel del médico)
          </label>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <textarea
            value={texto}
            onChange={e => setTexto(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Escribe un mensaje…"
            style={{
              flex: 1, resize: 'none', fontFamily: 'inherit', fontSize: 14,
              padding: '9px 12px', borderRadius: 12, outline: 'none',
              border: `1.5px solid ${urgente ? C.red : C.gray300}`,
            }}
          />
          <button
            onClick={enviar}
            disabled={!texto.trim() || enviando}
            style={{
              fontFamily: 'inherit', fontSize: 14, fontWeight: 800,
              padding: '11px 16px', borderRadius: 12, border: 'none',
              background: !texto.trim() || enviando ? C.gray300 : urgente ? C.red600 : C.green600,
              color: C.white, cursor: !texto.trim() || enviando ? 'not-allowed' : 'pointer',
            }}
          >
            {enviando ? '…' : 'Enviar'}
          </button>
        </div>
      </div>
    </div>
  )
}

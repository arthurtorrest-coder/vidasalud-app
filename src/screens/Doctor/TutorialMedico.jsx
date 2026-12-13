import { useNavigate } from 'react-router-dom'

const PASOS = [
  'Activa el interruptor Disponible y las notificaciones',
  'Toca Iniciar consulta a la hora de la cita',
  'Abre la videollamada y revisa micrófono y cámara',
  'Emite la receta electrónica sin salir de la llamada',
  'Completa la nota SOAP y toca Terminar consulta',
]

export default function TutorialMedico() {
  const navigate = useNavigate()
  return (
    <div style={{ padding: '16px 16px 32px', fontFamily: "'DM Sans', sans-serif" }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#047857', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: 0, marginBottom: 12 }}>
        ← Volver
      </button>
      <h1 style={{ fontSize: 20, fontWeight: 800, color: '#064E3B', margin: '0 0 4px' }}>Tutorial para médicos</h1>
      <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 14px' }}>Cómo atender tu consulta, paso a paso (2 min)</p>
      <video
        src="/tutorial-medico-vidasalud.mp4"
        controls
        playsInline
        preload="metadata"
        style={{ width: '100%', borderRadius: 14, background: '#000', display: 'block' }}
      />
      <div style={{ marginTop: 18, background: '#ECFDF5', borderRadius: 14, padding: '14px 16px' }}>
        {PASOS.map((t, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '6px 0', fontSize: 14, color: '#064E3B' }}>
            <span style={{ fontWeight: 800 }}>{i + 1}.</span><span>{t}</span>
          </div>
        ))}
      </div>
      <a href="/Manual-del-Medico-VIDASALUD.pdf" target="_blank" rel="noreferrer"
        style={{ display: 'block', marginTop: 14, textAlign: 'center', padding: '13px', borderRadius: 12, background: '#047857', color: '#fff', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
        📄 Descargar Manual del Médico (PDF)
      </a>
    </div>
  )
}

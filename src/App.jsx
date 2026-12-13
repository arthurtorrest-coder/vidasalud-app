import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { useAuthStore } from './stores/authStore'
import {
  cargarConfiguracionPrecios, suscribirConfiguracionPrecios,
  cargarEspecialidadesPrecios, suscribirEspecialidadesPrecios,
} from './lib/finanzas'
import ProtectedRoute  from './components/layout/ProtectedRoute'
import AppShell        from './components/layout/AppShell'
import Login           from './screens/Auth/Login'
import Register        from './screens/Auth/Register'
import RegisterMedico  from './screens/Auth/RegisterMedico'
import NuevaContrasena    from './screens/Auth/NuevaContrasena'
import EsperaAprobacion          from './screens/Auth/EsperaAprobacion'
import EsperaAprobacionFarmacia  from './screens/Auth/EsperaAprobacionFarmacia'
import DoctorRoute     from './components/layout/DoctorRoute'
import AdminRoute      from './components/layout/AdminRoute'
import FarmaciaRoute   from './components/layout/FarmaciaRoute'
import CoordinadorRoute from './components/layout/CoordinadorRoute'
import PanelMedico      from './screens/Doctor/PanelMedico'
import MensajesEquipo   from './screens/Doctor/MensajesEquipo'
import TutorialMedico   from './screens/Doctor/TutorialMedico'
import AdminMensajes    from './screens/Admin/AdminMensajes'
import PanelCoordinador from './screens/Coordinador/PanelCoordinador'
import PanelAdmin       from './screens/Admin/PanelAdmin'
import AdminMedicos        from './screens/Admin/AdminMedicos'
import AdminMedicoDetalle  from './screens/Admin/AdminMedicoDetalle'
import AdminBoticas        from './screens/Admin/AdminBoticas'
import AdminBoticaDetalle  from './screens/Admin/AdminBoticaDetalle'
import AdminEmpresas       from './screens/Admin/AdminEmpresas'
import AdminEmpresaDetalle from './screens/Admin/AdminEmpresaDetalle'
import AdminCoordinadores  from './screens/Admin/AdminCoordinadores'
import AdminCobertura      from './screens/Admin/AdminCobertura'
import AdminConsultas      from './screens/Admin/AdminConsultas'
import AdminFinanzas       from './screens/Admin/AdminFinanzas'
import AdminPrecios        from './screens/Admin/AdminPrecios'
import AdminReportes       from './screens/Admin/AdminReportes'
import AdminSoporte        from './screens/Admin/AdminSoporte'
import AdminAnalytics      from './screens/Admin/AdminAnalytics'
import AdminUsuarios       from './screens/Admin/AdminUsuarios'
import MisReclamos         from './screens/Paciente/MisReclamos'
import HistoriaClinica  from './screens/HistoriaClinica'
import Landing         from './screens/Landing'
import Home            from './pages/Home'
import Booking         from './pages/Booking'
import Payment         from './pages/Payment'
import Citas           from './pages/Citas'
import Historial       from './screens/Historial'
import Perfil          from './pages/Perfil'
import Especialidades  from './screens/Especialidades'
import Calificacion   from './screens/Calificacion'
import PerfilMedico   from './screens/PerfilMedico'
import Chat           from './screens/Chat'
import Onboarding     from './screens/Onboarding'
import SalaEspera      from './screens/SalaEspera'
import PanelFarmacia   from './screens/Farmacia/PanelFarmacia'
import RegisterFarmacia from './screens/Auth/RegisterFarmacia'
import Farmacias        from './screens/Farmacias'
import PlanFamilia      from './screens/Corporativo/PlanFamilia'
import RegistroPlan     from './screens/Corporativo/RegistroPlan'
import RecetaPublica    from './pages/RecetaPublica'
import Terminos         from './pages/Terminos'
import Privacidad       from './pages/Privacidad'
import Devoluciones     from './pages/Devoluciones'
import Reclamaciones    from './pages/Reclamaciones'

const C = { green100: '#D1FAE5', green600: '#059669', gray100: '#F3F4F6' }

function AuthInit() {
  useAuth()
  return null
}

// Carga la configuración de precios una vez al iniciar la app y se suscribe
// a cambios en tiempo real (ver src/lib/finanzas.js) — así el admin puede
// actualizar precios desde /admin/precios sin necesidad de un redeploy.
function PreciosInit() {
  useEffect(() => {
    cargarConfiguracionPrecios()
    cargarEspecialidadesPrecios()
    const ch1 = suscribirConfiguracionPrecios()
    const ch2 = suscribirEspecialidadesPrecios()
    return () => { ch1?.unsubscribe?.(); ch2?.unsubscribe?.() }
  }, [])
  return null
}

// "/" pública: Landing para invitados, redirige a /inicio si ya hay sesión
function PublicRoot() {
  const { user, loading } = useAuthStore()
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', background: C.gray100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          border: `3px solid ${C.green100}`, borderTopColor: C.green600,
          animation: 'spin 0.75s linear infinite',
        }} />
      </div>
    )
  }
  if (user) return <Navigate to="/inicio" replace />
  return <Landing />
}

// Guard: pacientes con onboarding pendiente van a /onboarding antes de entrar al AppShell
function OnboardingGuardedShell() {
  const { profile } = useAuthStore()
  if (profile?.role === 'patient' && profile?.onboarding_completado === false) {
    return <Navigate to="/onboarding" replace />
  }
  return <AppShell />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthInit />
      <PreciosInit />
      <Routes>

        {/* Raíz pública — Landing o redirect a /inicio */}
        <Route path="/" element={<PublicRoot />} />

        {/* Rutas públicas — sin AppShell */}
        <Route path="/login"            element={<Login />}            />
        <Route path="/registro"          element={<Register />}         />
        <Route path="/registro-medico"  element={<RegisterMedico />}   />
        <Route path="/nueva-contrasena"   element={<NuevaContrasena />}    />
        <Route path="/registro-farmacia" element={<RegisterFarmacia />}  />
        <Route path="/planes/familia"    element={<PlanFamilia />}      />
        <Route path="/receta/:accessToken" element={<RecetaPublica />}  />
        <Route path="/terminos"          element={<Terminos />}         />
        <Route path="/privacidad"        element={<Privacidad />}       />
        <Route path="/devoluciones"      element={<Devoluciones />}     />
        <Route path="/reclamaciones"     element={<Reclamaciones />}    />

        {/* Rutas protegidas — redirigen a /login si no hay sesión */}
        <Route element={<ProtectedRoute />}>

          {/* Médico pendiente de aprobación */}
          <Route path="/espera-aprobacion"          element={<EsperaAprobacion />}         />
          <Route path="/espera-aprobacion-farmacia" element={<EsperaAprobacionFarmacia />} />

          {/* Onboarding para nuevos pacientes — sin AppShell */}
          <Route path="/onboarding" element={<Onboarding />} />

          {/* Registro de titular de plan corporativo — sin AppShell */}
          <Route path="/corporativo/registro-plan" element={<RegistroPlan />} />

          {/* Solo médicos */}
          <Route element={<DoctorRoute />}>
            <Route path="/medico/panel"                    element={<PanelMedico />}     />
            <Route path="/medico/mensajes"                 element={<MensajesEquipo />}  />
            <Route path="/medico/tutorial"                 element={<TutorialMedico />}  />
            <Route path="/historia-clinica/:patientId"     element={<HistoriaClinica />} />
          </Route>

          {/* Solo admins */}
          <Route element={<AdminRoute />}>
            <Route path="/admin/panel"                      element={<PanelAdmin />}          />
            <Route path="/admin/medicos"                   element={<AdminMedicos />}        />
            <Route path="/admin/medicos/:doctorId"         element={<AdminMedicoDetalle />}  />
            <Route path="/admin/boticas"                   element={<AdminBoticas />}        />
            <Route path="/admin/boticas/:boticaId"         element={<AdminBoticaDetalle />}  />
            <Route path="/admin/empresas"                  element={<AdminEmpresas />}       />
            <Route path="/admin/empresas/:planId"          element={<AdminEmpresaDetalle />} />
            <Route path="/admin/coordinadores"             element={<AdminCoordinadores />}  />
            <Route path="/admin/cobertura"                 element={<AdminCobertura />}      />
            <Route path="/admin/consultas"                 element={<AdminConsultas />}      />
            <Route path="/admin/finanzas"                  element={<AdminFinanzas />}       />
            <Route path="/admin/precios"                   element={<AdminPrecios />}        />
            <Route path="/admin/reportes"                  element={<AdminReportes />}       />
            <Route path="/admin/soporte"                   element={<AdminSoporte />}        />
            <Route path="/admin/mensajes"                  element={<AdminMensajes />}       />
            <Route path="/admin/analytics"                 element={<AdminAnalytics />}      />
            <Route path="/admin/usuarios"                  element={<AdminUsuarios />}       />
          </Route>

          {/* Solo farmacias aprobadas */}
          <Route element={<FarmaciaRoute />}>
            <Route path="/farmacia/panel"                    element={<PanelFarmacia />} />
            <Route path="/farmacia/pago/:appointmentId"      element={<Payment />}       />
          </Route>

          {/* Solo coordinadores de zona */}
          <Route element={<CoordinadorRoute />}>
            <Route path="/coordinador/panel" element={<PanelCoordinador />} />
          </Route>

          <Route element={<OnboardingGuardedShell />}>
            <Route path="/inicio"              element={<Home />}     />
            <Route path="/booking/:doctorId"   element={<Booking />}  />
            <Route path="/pago/:appointmentId" element={<Payment />}  />
            <Route path="/citas"               element={<Citas />}    />
            <Route path="/mis-reclamos"        element={<MisReclamos />} />
            <Route path="/historial"           element={<Historial />}      />
            <Route path="/perfil"              element={<Perfil />}         />
            <Route path="/especialidades"      element={<Especialidades />} />
            <Route path="/calificar/:appointmentId" element={<Calificacion />} />
            <Route path="/medico/:doctorId"         element={<PerfilMedico />} />
            <Route path="/chat/:appointmentId"           element={<Chat />}       />
            <Route path="/sala-espera/:appointmentId"  element={<SalaEspera />}  />
            <Route path="/farmacias"                   element={<Farmacias />}   />
          </Route>
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

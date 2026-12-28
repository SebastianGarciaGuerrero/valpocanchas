import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { TITULO } from '../lib/entorno'
import { ProveedorSesion, useSesion } from '../lib/sesion'
import { useTema } from '../tema'

SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

function Navegacion() {
  const { sesion, cargando } = useSesion()
  const c = useTema()

  useEffect(() => {
    if (!cargando) SplashScreen.hideAsync()
  }, [cargando])

  if (cargando) return null

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.superficie },
        headerTintColor: c.texto,
        contentStyle: { backgroundColor: c.fondo },
      }}
    >
      {/* El mapa (inicio) es público: cualquiera ve el catastro. Reservar exige sesión. */}
      <Stack.Screen name="index" options={{ title: TITULO }} />
      {/* Ver horarios es público; para solicitar la reserva se pide ingresar. */}
      <Stack.Screen name="reservar/[recinto]" options={{ title: 'Reservar' }} />
      {/* Las pantallas de acceso no llevan guardia: al ingresar vuelven solas a la pantalla anterior
          (ver volverTrasIngresar). Con guardia, el router mandaba al mapa y se perdía la reserva en curso. */}
      <Stack.Screen name="ingresar" options={{ title: 'Ingresar' }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
      <Stack.Screen name="recuperar" options={{ title: 'Recuperar contraseña' }} />
      <Stack.Protected guard={Boolean(sesion)} redirectTo="/ingresar">
        <Stack.Screen name="perfil" options={{ title: 'Mi perfil' }} />
        <Stack.Screen name="reservas" options={{ title: 'Mis reservas' }} />
      </Stack.Protected>
    </Stack>
  )
}

export default function Layout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ProveedorSesion>
        <StatusBar style="auto" />
        <Navegacion />
      </ProveedorSesion>
    </QueryClientProvider>
  )
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Aviso, Boton, Campo, Formulario, Titulo } from '../componentes/ui'
import { mensajeBase } from '../lib/errores'
import { useSesion } from '../lib/sesion'
import { supabase, type Perfil as DatosPerfil } from '../lib/supabase'
import { useTema } from '../tema'

const NOMBRE_ROL = { jugador: 'Jugador', admin_recinto: 'Administrador de recinto', superadmin: 'Administración general' }

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const c = useTema()
  return (
    <View style={estilos.dato}>
      <Text style={{ color: c.textoSuave, fontSize: 13 }}>{etiqueta}</Text>
      <Text style={{ color: c.texto, fontSize: 16 }}>{valor}</Text>
    </View>
  )
}

/** Nombre y teléfono: lo que ve el recinto cuando le pides una hora. */
function EditarDatos({ perfil }: { perfil: DatosPerfil }) {
  const queryClient = useQueryClient()
  const [nombre, setNombre] = useState(perfil.nombre_completo)
  const [telefono, setTelefono] = useState(perfil.telefono ?? '')
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  const guardar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('perfiles')
        .update({ nombre_completo: nombre.trim(), telefono: telefono.trim() || null })
        .eq('id', perfil.id)
      if (error) throw error
    },
    onSuccess: () => {
      setGuardado(true)
      queryClient.invalidateQueries({ queryKey: ['perfil'] })
    },
    onError: (err) => setError(mensajeBase(err)),
  })

  const sinCambios = nombre.trim() === perfil.nombre_completo && (telefono.trim() || null) === perfil.telefono

  return (
    <>
      <Campo
        etiqueta="Nombre completo"
        value={nombre}
        onChangeText={(t) => {
          setNombre(t)
          setGuardado(false)
        }}
        autoComplete="name"
      />
      <Campo
        etiqueta="Teléfono"
        value={telefono}
        onChangeText={(t) => {
          setTelefono(t)
          setGuardado(false)
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        placeholder="+56 9 1234 5678"
      />
      {error && <Aviso tono="error">{error}</Aviso>}
      {guardado && !error && <Aviso tono="exito">Datos guardados.</Aviso>}
      <Boton
        texto="Guardar cambios"
        cargando={guardar.isPending}
        deshabilitado={sinCambios}
        onPress={() => {
          if (!nombre.trim()) return setError('Escribe tu nombre.')
          setError(null)
          guardar.mutate()
        }}
      />
    </>
  )
}

export default function Perfil() {
  const { sesion, perfil, cerrarSesion } = useSesion()
  const c = useTema()
  return (
    <Formulario>
      <Titulo>Mi perfil</Titulo>
      <View style={[estilos.tarjeta, { backgroundColor: c.superficie, borderColor: c.borde }]}>
        <Dato etiqueta="Correo" valor={sesion?.user.email ?? '—'} />
        <Dato etiqueta="Tipo de cuenta" valor={perfil ? NOMBRE_ROL[perfil.rol] : '—'} />
      </View>
      {/* La clave reinicia el formulario si llega el perfil de otra cuenta. */}
      {perfil && <EditarDatos key={perfil.id} perfil={perfil} />}
      <Boton texto="Mis reservas" variante="secundario" onPress={() => router.push('/reservas')} />
      <Boton texto="Cerrar sesión" variante="secundario" onPress={cerrarSesion} />
    </Formulario>
  )
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 14 },
  dato: { gap: 2 },
})

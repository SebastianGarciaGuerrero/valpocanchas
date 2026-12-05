import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Punto } from '../componentes/Icono'
import { Aviso, Boton } from '../componentes/ui'
import { mensajeBase } from '../lib/errores'
import { cuandoEs } from '../lib/fechas'
import { formatoPrecio, valorBloque } from '../lib/recintos'
import { NOMBRE_ESTADO, useCancelarReserva, useMisReservas, useMisReservasEnVivo, type MiReserva } from '../lib/reservas'
import { useSesion } from '../lib/sesion'
import { useTema } from '../tema'

function Tarjeta({ reserva, proxima, ahora }: { reserva: MiReserva; proxima: boolean; ahora: number }) {
  const c = useTema()
  const cancelar = useCancelarReserva()
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const viva = reserva.estado === 'pendiente' || reserva.estado === 'confirmada'
  const color = reserva.estado === 'confirmada' ? c.exito : viva ? c.texto : c.textoSuave
  const { horas_min_cancelacion: plazo, telefono_contacto: telefono } = reserva.cancha.recinto
  // La base rechaza cancelar dentro del plazo (FUERA_DE_PLAZO). En vez de ofrecer un botón que siempre
  // falla, se explica y se ofrece llamar al recinto. La base sigue siendo la que decide.
  const aTiempo = new Date(reserva.inicio).getTime() - ahora >= plazo * 3_600_000

  return (
    <View style={[estilos.tarjeta, { backgroundColor: c.superficie, borderColor: c.borde, opacity: proxima ? 1 : 0.75 }]}>
      <Text style={{ color: c.texto, fontSize: 17, fontWeight: '700' }}>{reserva.cancha.recinto.nombre}</Text>
      <Text style={{ color: c.texto, fontSize: 15 }}>{cuandoEs(reserva.inicio, reserva.fin)}</Text>
      <Text style={{ color: c.textoSuave, fontSize: 14 }}>
        {[
          reserva.cancha.nombre,
          // Valor del bloque completo (con bloques de 90 o 120 minutos no es el precio por hora).
          reserva.cancha.precio_hora !== null && formatoPrecio(valorBloque(reserva.cancha.precio_hora, reserva.inicio, reserva.fin)),
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {/* El estado se lee: punto relleno si está confirmada, hueco si no, y siempre con texto. */}
      <View style={estilos.estado}>
        <Punto relleno={reserva.estado === 'confirmada'} color={color} />
        <Text style={{ color, fontSize: 14, fontWeight: '600' }}>{NOMBRE_ESTADO[reserva.estado]}</Text>
      </View>

      {error && <Aviso tono="error">{error}</Aviso>}
      {proxima && viva && reserva.tipo === 'normal' && !aTiempo && (
        <View style={{ gap: 8 }}>
          <Text style={{ color: c.textoSuave, fontSize: 13, lineHeight: 18 }}>
            Faltan menos de {plazo} horas: ya no puedes cancelarla desde la app. Si no puedes ir, avisa al recinto.
          </Text>
          {telefono && (
            <Boton
              texto="Llamar al recinto"
              icono="telefono"
              variante="secundario"
              onPress={() => Linking.openURL(`tel:${telefono}`).catch(() => {})}
            />
          )}
        </View>
      )}
      {proxima && viva && reserva.tipo === 'normal' && aTiempo && (
        confirmando ? (
          <View style={estilos.acciones}>
            <View style={{ flex: 1 }}>
              <Boton
                texto="Sí, cancelar"
                cargando={cancelar.isPending}
                onPress={() =>
                  cancelar.mutate(reserva.id, {
                    onError: (err) => {
                      setError(mensajeBase(err))
                      setConfirmando(false)
                    },
                  })
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Boton texto="No" variante="secundario" onPress={() => setConfirmando(false)} />
            </View>
          </View>
        ) : (
          <Boton
            texto="Cancelar reserva"
            variante="secundario"
            onPress={() => {
              setError(null)
              setConfirmando(true)
            }}
          />
        )
      )}
    </View>
  )
}

export default function MisReservas() {
  const c = useTema()
  const { sesion } = useSesion()
  const idUsuario = sesion?.user.id
  const reservas = useMisReservas(idUsuario)
  useMisReservasEnVivo(idUsuario)
  // "Ahora" es el momento de la última carga: separa las próximas de las anteriores.
  const ahora = reservas.dataUpdatedAt

  if (reservas.isPending) {
    return (
      <View style={[estilos.centro, { backgroundColor: c.fondo }]}>
        <ActivityIndicator color={c.primario} size="large" />
      </View>
    )
  }

  const todas = reservas.data ?? []
  const proximas = todas.filter((r) => new Date(r.fin).getTime() > ahora).reverse()
  const anteriores = todas.filter((r) => new Date(r.fin).getTime() <= ahora)

  return (
    <ScrollView
      style={{ backgroundColor: c.fondo }}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={reservas.isRefetching} onRefresh={() => void reservas.refetch()} tintColor={c.primario} />}
    >
      {reservas.isError && <Aviso tono="error">No pudimos cargar tus reservas. Desliza hacia abajo para reintentar.</Aviso>}

      {todas.length === 0 && !reservas.isError && (
        <View style={{ gap: 16, marginTop: 24 }}>
          <Text style={{ color: c.textoSuave, fontSize: 16, textAlign: 'center', lineHeight: 22 }}>
            Todavía no tienes reservas.{'\n'}Busca una cancha en el mapa y pide tu hora.
          </Text>
          <Boton texto="Ir al mapa" onPress={() => router.dismissTo('/')} />
        </View>
      )}

      {proximas.length > 0 && <Text style={[estilos.titulo, { color: c.texto }]}>Próximas</Text>}
      {proximas.map((r) => (
        <Tarjeta key={r.id} reserva={r} proxima ahora={ahora} />
      ))}

      {anteriores.length > 0 && <Text style={[estilos.titulo, { color: c.texto }]}>Anteriores</Text>}
      {anteriores.map((r) => (
        <Tarjeta key={r.id} reserva={r} proxima={false} ahora={ahora} />
      ))}
    </ScrollView>
  )
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contenido: { padding: 16, gap: 12 },
  titulo: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  tarjeta: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 2 },
  acciones: { flexDirection: 'row', gap: 8 },
})

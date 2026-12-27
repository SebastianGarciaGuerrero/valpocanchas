import { router } from 'expo-router'
import { useState } from 'react'
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Punto } from '../componentes/Icono'
import { Aparecer, Cargando, Silueta } from '../componentes/Movimiento'
import { Aviso, Boton } from '../componentes/ui'
import { abrir, compartirPartido, urlComoLlegar } from '../lib/contacto'
import { mensajeBase } from '../lib/errores'
import { cuandoEs } from '../lib/fechas'
import { formatoPrecio, useRecintos, valorBloque } from '../lib/recintos'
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
  const { recinto } = reserva.cancha
  const plazo = recinto?.horas_min_cancelacion ?? 48
  const telefono = recinto?.telefono_contacto
  // Una solicitud cuya hora ya pasó no está "esperando": el recinto nunca respondió (igual que en el panel).
  const sinRespuesta = reserva.estado === 'pendiente' && new Date(reserva.inicio).getTime() <= ahora
  // Solo se ofrece volver a reservar si el recinto sigue recibiendo reservas.
  const reservable = useRecintos().data?.some((r) => r.id === recinto?.id && r.estado === 'activo' && r.canchas.length > 0)
  // La base rechaza cancelar dentro del plazo (FUERA_DE_PLAZO). En vez de ofrecer un botón que siempre
  // falla, se explica y se ofrece llamar al recinto. La base sigue siendo la que decide.
  const aTiempo = new Date(reserva.inicio).getTime() - ahora >= plazo * 3_600_000

  return (
    <View style={[estilos.tarjeta, { backgroundColor: c.superficie, borderColor: c.borde, opacity: proxima ? 1 : 0.75 }]}>
      <Text style={{ color: c.texto, fontSize: 17, fontWeight: '700' }}>{recinto?.nombre ?? 'Recinto no disponible'}</Text>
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
        <Text style={{ color, fontSize: 14, fontWeight: '600' }}>{sinRespuesta ? 'El recinto no respondió' : NOMBRE_ESTADO[reserva.estado]}</Text>
      </View>

      {proxima && reserva.estado === 'confirmada' && recinto && (
        <View style={estilos.acciones}>
          {recinto.latitud !== null && recinto.longitud !== null && (
            <View style={{ flex: 1 }}>
              <Boton
                texto="Cómo llegar"
                icono="ruta"
                variante="secundario"
                onPress={() => abrir(urlComoLlegar({ latitud: recinto.latitud!, longitud: recinto.longitud! }))}
              />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Boton texto="Compartir" icono="compartir" variante="secundario" onPress={() => compartirPartido(reserva)} />
          </View>
        </View>
      )}
      {!proxima && recinto && reservable && (
        <Boton
          texto="Reservar de nuevo"
          variante="secundario"
          onPress={() => router.push({ pathname: '/reservar/[recinto]', params: { recinto: String(recinto.id) } })}
        />
      )}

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
      <Cargando que="tus reservas" style={{ flex: 1, padding: 16, gap: 12, backgroundColor: c.fondo }}>
        <Silueta alto={140} cantidad={4} />
      </Cargando>
    )
  }

  const todas = reservas.data ?? []
  // Próximas son solo las que se pueden jugar: una cancelada o rechazada va con las anteriores.
  const esProxima = (r: MiReserva) =>
    (r.estado === 'confirmada' && new Date(r.fin).getTime() > ahora) || (r.estado === 'pendiente' && new Date(r.inicio).getTime() > ahora)
  const proximas = todas.filter(esProxima).reverse()
  const anteriores = todas.filter((r) => !esProxima(r))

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
      {proximas.map((r, i) => (
        <Aparecer key={r.id} orden={i}>
          <Tarjeta reserva={r} proxima ahora={ahora} />
        </Aparecer>
      ))}

      {anteriores.length > 0 && <Text style={[estilos.titulo, { color: c.texto }]}>Anteriores y canceladas</Text>}
      {anteriores.map((r) => (
        <Tarjeta key={r.id} reserva={r} proxima={false} ahora={ahora} />
      ))}
    </ScrollView>
  )
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  titulo: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  tarjeta: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 2 },
  acciones: { flexDirection: 'row', gap: 8 },
})

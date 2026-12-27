import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Aparecer, Cargando, Silueta, VistoBueno } from '../../componentes/Movimiento'
import { Aviso, Boton } from '../../componentes/ui'
import { hintDe, mensajeBase } from '../../lib/errores'
import { diaBreve, diaLargo, duracion, fechaChile, horaChile, sumarDias } from '../../lib/fechas'
import { formatoPrecio, NOMBRE_SUPERFICIE, NOMBRE_TIPO, useRecintos, valorBloque } from '../../lib/recintos'
import { useDisponibilidad, useOcupacionEnVivo, useSolicitarReserva, type Bloque } from '../../lib/reservas'
import { useSesion } from '../../lib/sesion'
import { TACTIL, useTema } from '../../tema'

const DIAS_VISIBLES = 14

function Opcion({ texto, detalle, elegida, onPress }: { texto: string; detalle?: string; elegida: boolean; onPress: () => void }) {
  const c = useTema()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida }}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.opcion,
        { backgroundColor: elegida ? c.primario : c.superficie, borderColor: elegida ? c.primario : c.borde },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={{ color: elegida ? c.primarioTexto : c.texto, fontSize: 15, fontWeight: '600' }}>{texto}</Text>
      {detalle && <Text style={{ color: elegida ? c.primarioTexto : c.textoSuave, fontSize: 12 }}>{detalle}</Text>}
    </Pressable>
  )
}

export default function Reservar() {
  const c = useTema()
  const margen = useSafeAreaInsets()
  const { recinto: idRecinto } = useLocalSearchParams<{ recinto: string }>()
  const { sesion } = useSesion()
  const recintos = useRecintos()
  const r = recintos.data?.find((x) => String(x.id) === idRecinto)

  const [hoy] = useState(() => fechaChile())
  const [canchaId, setCanchaId] = useState<number | null>(null)
  const [fecha, setFecha] = useState(hoy)
  const [elegido, setElegido] = useState<Bloque | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviada, setEnviada] = useState<Bloque | null>(null)

  const cancha = r?.canchas.find((x) => x.id === canchaId) ?? r?.canchas[0]
  const bloques = useDisponibilidad(cancha?.id, fecha)
  const solicitar = useSolicitarReserva()
  useOcupacionEnVivo(cancha?.id)

  if (!r || !cancha) {
    return (
      <View style={[estilos.centro, { backgroundColor: c.fondo }]}>
        {recintos.isPending ? (
          <ActivityIndicator color={c.primario} size="large" />
        ) : (
          <Text style={{ color: c.textoSuave, fontSize: 16, textAlign: 'center' }}>
            {r ? 'Este recinto no tiene canchas disponibles.' : 'No encontramos este recinto.'}
          </Text>
        )}
      </View>
    )
  }

  // La hora elegida deja de valer si entre tanto alguien la tomó (tiempo real). En ese caso se avisa:
  // sin aviso, la selección desaparecía sin explicación (CP-002 con dos celulares).
  const vigente = elegido && bloques.data?.find((b) => b.inicio === elegido.inicio && b.libre) ? elegido : null
  // Mientras se envía la propia solicitud no se avisa: el cambio en tiempo real puede ser el de esta misma persona.
  const perdida = elegido && !vigente && bloques.isSuccess && !solicitar.isPending ? elegido : null
  // "Ahora" es el momento de la última carga de horarios: separa las horas que ya pasaron de las ocupadas.
  // Solo cambia la palabra que se muestra; la base es la que dice si una hora está libre.
  const ahora = bloques.dataUpdatedAt
  const yaPaso = (b: Bloque) => new Date(b.inicio).getTime() <= ahora
  // Una hora que empieza dentro del plazo de cancelación no se podrá cancelar desde la app.
  const sinCancelar = (b: Bloque) => new Date(b.inicio).getTime() - ahora < r.horas_min_cancelacion * 3_600_000

  function cambiar(cambio: () => void) {
    cambio()
    setElegido(null)
    setError(null)
  }

  function enviar(bloque: Bloque) {
    setError(null)
    solicitar.mutate(
      { canchaId: cancha!.id, inicio: bloque.inicio },
      {
        onSuccess: () => {
          setEnviada(bloque)
          setElegido(null)
        },
        onError: (err) => {
          setError(mensajeBase(err))
          // Si la hora ya no está, se suelta la selección; la lista se refresca sola.
          if (['HORARIO_OCUPADO', 'NO_DISPONIBLE'].includes(hintDe(err) ?? '')) setElegido(null)
        },
      },
    )
  }

  if (enviada) {
    return (
      <View style={[estilos.centro, { backgroundColor: c.fondo, gap: 16 }]}>
        <VistoBueno />
        <Text style={{ color: c.texto, fontSize: 22, fontWeight: '700', textAlign: 'center' }}>Solicitud enviada</Text>
        <Text style={{ color: c.textoSuave, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
          {r.nombre} · {cancha.nombre}
          {'\n'}
          {diaLargo(fechaChile(enviada.inicio))}, {horaChile(enviada.inicio)} a {horaChile(enviada.fin)}
          {'\n\n'}
          El recinto tiene que confirmarla. Verás la respuesta en Mis reservas.
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          <Boton texto="Ver mis reservas" onPress={() => router.replace('/reservas')} />
          <Boton texto="Reservar otra hora" variante="secundario" onPress={() => setEnviada(null)} />
        </View>
      </View>
    )
  }

  const dias = Array.from({ length: DIAS_VISIBLES }, (_, i) => sumarDias(hoy, i))
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <ScrollView contentContainerStyle={estilos.contenido}>
        <View style={{ gap: 2 }}>
          <Text style={{ color: c.texto, fontSize: 20, fontWeight: '700' }}>{r.nombre}</Text>
          {(r.sector || r.direccion) && (
            <Text style={{ color: c.textoSuave, fontSize: 14 }}>{[r.sector, r.direccion].filter(Boolean).join(' · ')}</Text>
          )}
        </View>

        {r.canchas.length > 1 && (
          <View style={{ gap: 8 }}>
            <Text style={[estilos.paso, { color: c.texto }]}>Cancha</Text>
            <View style={estilos.fila} accessibilityRole="radiogroup">
              {r.canchas.map((x) => (
                <Opcion
                  key={x.id}
                  texto={x.nombre}
                  detalle={NOMBRE_TIPO[x.tipo]}
                  elegida={x.id === cancha.id}
                  onPress={() => cambiar(() => setCanchaId(x.id))}
                />
              ))}
            </View>
          </View>
        )}

        <Text style={{ color: c.textoSuave, fontSize: 14 }}>
          {[
            cancha.nombre,
            NOMBRE_TIPO[cancha.tipo],
            cancha.superficie && NOMBRE_SUPERFICIE[cancha.superficie],
            cancha.techada && 'Techada',
            cancha.precio_hora !== null && `${formatoPrecio(cancha.precio_hora)} la hora`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>

        <View style={{ gap: 8 }}>
          <Text style={[estilos.paso, { color: c.texto }]}>Día</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityRole="radiogroup">
            {dias.map((d) => (
              <Opcion key={d} texto={diaBreve(d, hoy)} elegida={d === fecha} onPress={() => cambiar(() => setFecha(d))} />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[estilos.paso, { color: c.texto }]}>Hora · {diaLargo(fecha)}</Text>
          {bloques.isPending ? (
            <Cargando que="los horarios" style={estilos.grilla}>
              <Silueta alto={60} ancho="31%" cantidad={12} />
            </Cargando>
          ) : bloques.isError ? (
            <View style={{ gap: 10 }}>
              <Aviso tono="error">No pudimos cargar los horarios. Revisa tu conexión.</Aviso>
              <Boton texto="Reintentar" variante="secundario" onPress={() => bloques.refetch()} />
            </View>
          ) : bloques.data.length === 0 ? (
            <Text style={{ color: c.textoSuave, fontSize: 15 }}>El recinto está cerrado este día. Prueba con otro.</Text>
          ) : (
            <>
              {!bloques.data.some((b) => b.libre) && (
                <Text style={{ color: c.textoSuave, fontSize: 15 }}>
                  {bloques.data.every(yaPaso)
                    ? 'Ya pasaron todas las horas de este día. Prueba con mañana.'
                    : 'No quedan horas libres este día. Prueba con otro.'}
                </Text>
              )}
              <Aparecer key={`${cancha.id}-${fecha}`}>
                <View style={estilos.grilla} accessibilityRole="radiogroup">
                  {bloques.data.map((b) => {
                    const marcado = vigente?.inicio === b.inicio
                    // Una hora de hoy que ya pasó no está "ocupada": se dice que ya pasó.
                    const estado = b.libre ? 'Libre' : yaPaso(b) ? 'Ya pasó' : 'Ocupada'
                    return (
                      <Pressable
                        key={b.inicio}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: marcado, disabled: !b.libre }}
                        accessibilityLabel={`${horaChile(b.inicio)}, ${estado.toLowerCase()}`}
                        disabled={!b.libre}
                        onPress={() => {
                          setElegido(b)
                          setError(null)
                        }}
                        style={({ pressed }) => [
                          estilos.bloque,
                          {
                            backgroundColor: marcado ? c.primario : b.libre ? c.superficie : c.fondo,
                            borderColor: marcado ? c.primario : c.borde,
                          },
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text
                          style={{
                            color: marcado ? c.primarioTexto : b.libre ? c.texto : c.textoSuave,
                            fontSize: 17,
                            fontWeight: '700',
                            textDecorationLine: b.libre || yaPaso(b) ? 'none' : 'line-through',
                          }}
                        >
                          {horaChile(b.inicio)}
                        </Text>
                        {/* El estado va escrito: no depende solo del color. */}
                        <Text style={{ color: marcado ? c.primarioTexto : c.textoSuave, fontSize: 12 }}>{estado}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </Aparecer>
            </>
          )}
        </View>

        <Text style={{ color: c.textoSuave, fontSize: 13, lineHeight: 18 }}>
          El recinto confirma cada solicitud. Puedes cancelar hasta {r.horas_min_cancelacion} horas antes del partido.
        </Text>
      </ScrollView>

      <View style={[estilos.pie, { backgroundColor: c.superficie, borderTopColor: c.borde, paddingBottom: margen.bottom + 12 }]}>
        {error && <Aviso tono="error">{error}</Aviso>}
        {perdida && !error && (
          <Aviso tono="error">La hora de las {horaChile(perdida.inicio)} se acaba de ocupar. Elige otra.</Aviso>
        )}
        {vigente ? (
          <View style={{ gap: 4 }}>
            <Text style={{ color: c.texto, fontSize: 15, fontWeight: '600' }}>
              {cancha.nombre} · {diaLargo(fecha)}, {horaChile(vigente.inicio)} a {horaChile(vigente.fin)}
            </Text>
            {/* El valor es del bloque completo: con bloques de 90 o 120 minutos no es el precio por hora. */}
            {cancha.precio_hora !== null && (
              <Text style={{ color: c.texto, fontSize: 15 }}>
                {formatoPrecio(valorBloque(cancha.precio_hora, vigente.inicio, vigente.fin))} por {duracion(vigente.inicio, vigente.fin)}
              </Text>
            )}
            {r.horas_min_cancelacion > 0 && sinCancelar(vigente) && (
              <Text style={{ color: c.textoSuave, fontSize: 13, lineHeight: 18 }}>
                Esta hora empieza en menos de {r.horas_min_cancelacion} horas: después de pedirla no podrás cancelarla desde la app.
              </Text>
            )}
          </View>
        ) : (
          <Text style={{ color: c.textoSuave, fontSize: 15 }}>Elige una hora libre para continuar.</Text>
        )}
        {sesion ? (
          <Boton texto="Solicitar reserva" onPress={() => vigente && enviar(vigente)} cargando={solicitar.isPending} deshabilitado={!vigente} />
        ) : (
          <Boton texto="Ingresa para reservar" onPress={() => router.push('/ingresar')} />
        )}
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  contenido: { padding: 20, gap: 18 },
  paso: { fontSize: 15, fontWeight: '700', textTransform: 'none' },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: { minHeight: TACTIL, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bloque: { width: '31%', minHeight: 60, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pie: { borderTopWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
})

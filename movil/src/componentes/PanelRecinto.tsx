import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Animated, BackHandler, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { abrir, urlComoLlegar } from '../lib/contacto'
import { alternarFavorita, useFavoritas } from '../lib/favoritas'
import { DURACION, SUAVE, useMenosMovimiento } from '../lib/movimiento'
import {
  formatoPrecio,
  NOMBRE_CONSERVACION,
  NOMBRE_SUPERFICIE,
  NOMBRE_TIPO,
  type Cancha,
  type Recinto,
} from '../lib/recintos'
import { TACTIL, useTema } from '../tema'
import { Icono, Punto, type NombreIcono } from './Icono'
import { Boton } from './ui'

const FUENTE: Record<Recinto['fuente'], string> = {
  ind: 'Fuente: catastro del Instituto Nacional de Deportes (IND).',
  osm: 'Fuente: © OpenStreetMap contributors. El tipo de cancha está estimado por su tamaño en el mapa.',
  municipal: 'Fuente: Municipalidad de Valparaíso.',
  manual: 'Información ingresada por el equipo de ValpoCanchas.',
}

/**
 * Número para wa.me, que exige el código de país. El dueño puede escribir "9 1234 5678" sin +56:
 * los números chilenos tienen 9 dígitos, así que a esos se les agrega el 56.
 */
function numeroWhatsApp(telefono: string): string {
  const digitos = telefono.replace(/\D/g, '')
  return digitos.length === 9 ? `56${digitos}` : digitos
}

function Etiqueta({ texto }: { texto: string }) {
  const c = useTema()
  return (
    <View style={[estilos.etiqueta, { borderColor: c.borde, backgroundColor: c.fondo }]}>
      <Text style={{ color: c.texto, fontSize: 13 }}>{texto}</Text>
    </View>
  )
}

function FilaCancha({ cancha }: { cancha: Cancha }) {
  const c = useTema()
  return (
    <View style={[estilos.cancha, { borderColor: c.borde }]}>
      <View style={estilos.canchaTitulo}>
        <Text style={{ color: c.texto, fontSize: 15, fontWeight: '600', flex: 1 }}>{cancha.nombre}</Text>
        {cancha.precio_hora !== null && (
          <Text style={{ color: c.primario, fontSize: 15, fontWeight: '700' }}>{formatoPrecio(cancha.precio_hora)} / hora</Text>
        )}
      </View>
      <View style={estilos.etiquetas}>
        <Etiqueta texto={NOMBRE_TIPO[cancha.tipo]} />
        {cancha.superficie && <Etiqueta texto={NOMBRE_SUPERFICIE[cancha.superficie]} />}
        {cancha.techada && <Etiqueta texto="Techada" />}
        {cancha.iluminacion && <Etiqueta texto="Con iluminación" />}
      </View>
    </View>
  )
}

function Accion({ icono, texto, onPress }: { icono: NombreIcono; texto: string; onPress: () => void }) {
  const c = useTema()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [estilos.accion, { borderColor: c.borde, backgroundColor: c.superficie }, pressed && { opacity: 0.7 }]}
    >
      <Icono nombre={icono} color={c.primario} tam={22} />
      <Text style={{ color: c.texto, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
        {texto}
      </Text>
    </Pressable>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const c = useTema()
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ color: c.textoSuave, fontSize: 13 }}>{etiqueta}</Text>
      <Text style={{ color: c.texto, fontSize: 15 }}>{valor}</Text>
    </View>
  )
}

/**
 * Ficha del recinto como panel inferior dibujado en la misma pantalla (sin navegación ni
 * panel nativo). El mapa sigue usable detrás; el botón atrás de Android lo cierra.
 */
export default function PanelRecinto({ recinto: r, onCerrar }: { recinto: Recinto; onCerrar: () => void }) {
  const c = useTema()
  const { height } = useWindowDimensions()
  const margen = useSafeAreaInsets()
  const menos = useMenosMovimiento()
  const favorita = useFavoritas().includes(r.id)
  const [entrada] = useState(() => new Animated.Value(0))
  // Desplazamiento hacia abajo mientras la persona arrastra el tirador (0 = en su lugar).
  const [arrastre] = useState(() => new Animated.Value(0))

  useEffect(() => {
    entrada.setValue(0)
    arrastre.setValue(0)
    Animated.timing(entrada, { toValue: 1, duration: menos ? 0 : DURACION.hoja, easing: SUAVE, useNativeDriver: true }).start()
  }, [entrada, arrastre, menos, r.id])

  // Arrastrar el tirador (o el encabezado) hacia abajo cierra la ficha, igual que la X.
  // Un arrastre corto vuelve el panel a su lugar. Tocar la X sigue funcionando: el gesto solo
  // empieza cuando el dedo se mueve hacia abajo.
  const gesto = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => arrastre.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 90 || g.vy > 0.9) {
            Animated.timing(arrastre, { toValue: height, duration: 180, useNativeDriver: true }).start(() => onCerrar())
          } else {
            Animated.spring(arrastre, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start()
          }
        },
        onPanResponderTerminate: () => Animated.spring(arrastre, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [arrastre, height, onCerrar],
  )

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCerrar()
      return true
    })
    return () => sub.remove()
  }, [onCerrar])

  const activo = r.estado === 'activo'
  const telefono = r.telefono_contacto
  const hayAdministracion = r.institucion_administradora || r.tipo_administracion || r.estado_conservacion

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        estilos.panel,
        {
          backgroundColor: c.superficie,
          borderColor: c.borde,
          maxHeight: height * 0.58,
          paddingBottom: margen.bottom,
          opacity: entrada,
          transform: [{ translateY: Animated.add(entrada.interpolate({ inputRange: [0, 1], outputRange: [32, 0] }), arrastre) }],
        },
      ]}
    >
      <View {...gesto.panHandlers}>
      {/* Con lector de pantalla se cierra con la X; el tirador es solo para el dedo. */}
      <View style={estilos.zonaTirador} importantForAccessibility="no-hide-descendants">
        <View style={[estilos.tirador, { backgroundColor: c.textoSuave }]} />
      </View>

      <View style={estilos.encabezado}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: c.texto, fontSize: 19, fontWeight: '700' }} numberOfLines={2}>
            {r.nombre}
          </Text>
          {(r.sector || r.direccion) && (
            <Text style={{ color: c.textoSuave, fontSize: 14 }} numberOfLines={2}>
              {[r.sector, r.direccion].filter(Boolean).join(' · ')}
            </Text>
          )}
        </View>
        {/* El ícono cambia de forma, no solo de color. */}
        <Pressable
          accessibilityRole="togglebutton"
          accessibilityLabel="Favorita"
          accessibilityState={{ checked: favorita }}
          onPress={() => alternarFavorita(r.id)}
          style={({ pressed }) => [estilos.cerrar, { backgroundColor: favorita ? c.exitoFondo : c.fondo }, pressed && { opacity: 0.6 }]}
        >
          <Icono nombre={favorita ? 'favorita' : 'noFavorita'} color={favorita ? c.primario : c.texto} tam={22} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar ficha"
          onPress={onCerrar}
          hitSlop={8}
          style={({ pressed }) => [estilos.cerrar, { backgroundColor: c.fondo }, pressed && { opacity: 0.6 }]}
        >
          <Icono nombre="cerrar" color={c.texto} tam={20} />
        </Pressable>
      </View>
      </View>

      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={estilos.contenido} showsVerticalScrollIndicator={false}>
        {r.imagen_url && (
          <Image
            source={r.imagen_url}
            style={[estilos.foto, { backgroundColor: c.fondo }]}
            contentFit="cover"
            transition={150}
            accessibilityLabel={`Foto de ${r.nombre}`}
          />
        )}
        <View style={[estilos.estado, { backgroundColor: activo ? c.exitoFondo : c.fondo }]}>
          <View style={estilos.estadoTitulo}>
            <Punto relleno={activo} color={activo ? c.exito : c.textoSuave} />
            <Text style={{ color: activo ? c.exito : c.texto, fontWeight: '700', fontSize: 14 }}>
              {activo ? 'Recibe reservas en la app' : 'Solo información'}
            </Text>
          </View>
          <Text style={{ color: c.textoSuave, fontSize: 13, lineHeight: 18 }}>
            {activo
              ? 'Elige tu horario y pide la reserva. El recinto la confirma.'
              : telefono
                ? 'Todavía no recibe reservas por la app. Coordina directamente con quien lo administra.'
                : 'Todavía no recibe reservas por la app y aún no tenemos su contacto.'}
          </Text>
        </View>

        {activo && r.canchas.length > 0 && (
          <Boton
            texto="Reservar una hora"
            onPress={() => router.push({ pathname: '/reservar/[recinto]', params: { recinto: String(r.id) } })}
          />
        )}

        {/* Acciones compactas (ícono arriba, texto abajo): caben tres en una fila sin cortar el texto. */}
        <View style={estilos.acciones}>
          <Accion icono="ruta" texto="Cómo llegar" onPress={() => abrir(urlComoLlegar(r))} />
          {telefono && (
            <>
              <Accion icono="telefono" texto="Llamar" onPress={() => abrir(`tel:${telefono}`)} />
              <Accion icono="mensaje" texto="WhatsApp" onPress={() => abrir(`https://wa.me/${numeroWhatsApp(telefono)}`)} />
            </>
          )}
        </View>

        <Text style={[estilos.seccion, { color: c.texto }]}>
          {r.canchas.length === 1 ? 'Cancha' : `Canchas (${r.canchas.length})`}
        </Text>
        {r.canchas.length === 0 ? (
          <Text style={{ color: c.textoSuave }}>Todavía no hay canchas registradas en este recinto.</Text>
        ) : (
          r.canchas.map((cancha) => <FilaCancha key={cancha.id} cancha={cancha} />)
        )}

        {hayAdministracion && (
          <>
            <Text style={[estilos.seccion, { color: c.texto }]}>Administración</Text>
            <View style={{ gap: 10 }}>
              {r.institucion_administradora && <Dato etiqueta="Administra" valor={r.institucion_administradora} />}
              {r.tipo_administracion && <Dato etiqueta="Tipo de administración" valor={r.tipo_administracion} />}
              {r.estado_conservacion && (
                <Dato etiqueta="Estado de conservación (según catastro)" valor={NOMBRE_CONSERVACION[r.estado_conservacion]} />
              )}
            </View>
          </>
        )}

        {r.descripcion && r.fuente !== 'osm' && (
          <Text style={{ color: c.textoSuave, fontSize: 13, lineHeight: 18 }}>{r.descripcion}</Text>
        )}
        <Text style={{ color: c.textoSuave, fontSize: 12, lineHeight: 17 }}>{FUENTE[r.fuente]}</Text>
      </ScrollView>
    </Animated.View>
  )
}

const estilos = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  // Zona alta (más de 24 px) para agarrar el tirador con el dedo; el encabezado también sirve para arrastrar.
  zonaTirador: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  tirador: { width: 44, height: 5, borderRadius: 3, opacity: 0.6 },
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  cerrar: { width: TACTIL - 4, height: TACTIL - 4, borderRadius: (TACTIL - 4) / 2, alignItems: 'center', justifyContent: 'center' },
  contenido: { paddingHorizontal: 20, paddingBottom: 20, gap: 12 },
  foto: { width: '100%', height: 150, borderRadius: 12 },
  estado: { borderRadius: 12, padding: 12, gap: 4 },
  estadoTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  acciones: { flexDirection: 'row', gap: 8 },
  accion: { flex: 1, minHeight: 60, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6 },
  seccion: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  cancha: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  canchaTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  etiqueta: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
})

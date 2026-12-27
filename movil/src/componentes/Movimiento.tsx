import { useEffect, useState, type ReactNode } from 'react'
import { Animated, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import { DURACION, REBOTE, SUAVE, useMenosMovimiento } from '../lib/movimiento'
import { useTema } from '../tema'
import { Icono } from './Icono'

/** Entrada corta: aparece subiendo 8 px. `orden` escalona los elementos de una lista (los primeros 6). */
export function Aparecer({ orden = 0, style, children }: { orden?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const menos = useMenosMovimiento()
  const [valor] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (menos) return valor.setValue(1)
    const entrada = Animated.timing(valor, {
      toValue: 1,
      duration: DURACION.rapida,
      delay: Math.min(orden, 6) * DURACION.escalon,
      easing: SUAVE,
      useNativeDriver: true,
    })
    entrada.start()
    return () => entrada.stop()
  }, [valor, menos, orden])
  const translateY = valor.interpolate({ inputRange: [0, 1], outputRange: [8, 0] })
  return <Animated.View style={[style, { opacity: valor, transform: [{ translateY }] }]}>{children}</Animated.View>
}

/** Visto bueno que aparece con un rebote corto cuando la solicitud quedó enviada. */
export function VistoBueno() {
  const c = useTema()
  const menos = useMenosMovimiento()
  const [valor] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (menos) return valor.setValue(1)
    const entrada = Animated.timing(valor, { toValue: 1, duration: DURACION.enfasis, easing: REBOTE, useNativeDriver: true })
    entrada.start()
    return () => entrada.stop()
  }, [valor, menos])
  const opacity = valor.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' })
  const scale = valor.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] })
  return (
    <Animated.View
      style={{
        width: 88,
        height: 88,
        borderRadius: 44,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.exitoFondo,
        opacity,
        transform: [{ scale }],
      }}
    >
      <Icono nombre="listo" color={c.exito} tam={48} />
    </Animated.View>
  )
}

/** Silueta de lo que está por cargar. Ocupa el mismo lugar, así la pantalla no salta al llegar los datos. */
export function Silueta({ alto, ancho = '100%', cantidad = 1 }: { alto: number; ancho?: DimensionValue; cantidad?: number }) {
  const c = useTema()
  const menos = useMenosMovimiento()
  const [valor] = useState(() => new Animated.Value(1))
  useEffect(() => {
    if (menos) return valor.setValue(1)
    const mitad = (toValue: number) => Animated.timing(valor, { toValue, duration: DURACION.enfasis, useNativeDriver: true })
    const pulso = Animated.loop(Animated.sequence([mitad(0.5), mitad(1)]))
    pulso.start()
    return () => pulso.stop()
  }, [valor, menos])
  return Array.from({ length: cantidad }, (_, i) => (
    <Animated.View key={i} style={{ height: alto, width: ancho, borderRadius: 12, backgroundColor: c.borde, opacity: valor }} />
  ))
}

/** Agrupa siluetas y le dice al lector de pantalla qué se está cargando. */
export function Cargando({ que, style, children }: { que: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Cargando ${que}`} style={style}>
      {children}
    </View>
  )
}

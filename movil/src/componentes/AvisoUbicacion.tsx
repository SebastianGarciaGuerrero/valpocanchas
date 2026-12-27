import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import type { Ubicacion } from '../lib/ubicacion'
import { TACTIL, useTema } from '../tema'
import { Icono } from './Icono'

/** Explica por qué no se pudo usar la ubicación. Se puede cerrar. */
export default function AvisoUbicacion({ ubicacion, style }: { ubicacion: Ubicacion; style?: StyleProp<ViewStyle> }) {
  const c = useTema()
  if (!ubicacion.aviso) return null
  return (
    <View accessibilityLiveRegion="polite" style={[estilos.aviso, { backgroundColor: c.superficie, borderColor: c.borde }, style]}>
      <Text style={{ color: c.texto, fontSize: 14, lineHeight: 20, flex: 1, paddingVertical: 12 }}>{ubicacion.aviso}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar aviso" onPress={ubicacion.cerrarAviso} style={estilos.cerrar}>
        <Icono nombre="cerrar" color={c.texto} tam={18} />
      </Pressable>
    </View>
  )
}

const estilos = StyleSheet.create({
  aviso: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingLeft: 12 },
  cerrar: { width: TACTIL, height: TACTIL, alignItems: 'center', justifyContent: 'center' },
})

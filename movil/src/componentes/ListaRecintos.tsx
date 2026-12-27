import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { resumenCanchas, type Recinto } from '../lib/recintos'
import { formatoDistancia, metrosEntre, type Ubicacion } from '../lib/ubicacion'
import { useTema } from '../tema'
import AvisoUbicacion from './AvisoUbicacion'
import { Icono, Punto } from './Icono'
import { Aparecer } from './Movimiento'
import { Boton } from './ui'

interface Props {
  recintos: Recinto[]
  favoritas: number[]
  ubicacion: Ubicacion
  onAbrir: (id: number) => void
}

export default function ListaRecintos({ recintos, favoritas, ubicacion, onAbrir }: Props) {
  const c = useTema()
  const { posicion } = ubicacion
  const filas = recintos.map((recinto) => ({ recinto, metros: posicion && metrosEntre(posicion, recinto) }))
  // Con ubicación, del más cercano al más lejano. Sin ella, en orden alfabético (como llegan de la base).
  if (posicion) filas.sort((a, b) => a.metros! - b.metros!)

  return (
    <FlatList
      data={filas}
      keyExtractor={({ recinto }) => String(recinto.id)}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 10 }}>
          <AvisoUbicacion ubicacion={ubicacion} />
          {posicion ? (
            <Text style={{ color: c.textoSuave, fontSize: 13 }}>Ordenados por cercanía, en línea recta desde donde estás.</Text>
          ) : (
            <Boton
              texto="Ordenar por cercanía"
              icono="ubicacion"
              variante="secundario"
              cargando={ubicacion.buscando}
              onPress={() => void ubicacion.pedir()}
            />
          )}
        </View>
      }
      ListEmptyComponent={
        <Text style={{ color: c.textoSuave, textAlign: 'center', marginTop: 32, fontSize: 16 }}>
          Ningún recinto cumple con esa búsqueda.
        </Text>
      }
      renderItem={({ item: { recinto, metros }, index }) => {
        const activo = recinto.estado === 'activo'
        return (
          <Aparecer orden={index}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onAbrir(recinto.id)}
              style={({ pressed }) => [
                estilos.tarjeta,
                { backgroundColor: c.superficie, borderColor: c.borde },
                pressed && { opacity: 0.7 },
              ]}
            >
              <View style={estilos.titulo}>
                <Text style={[estilos.nombre, { color: c.texto }]}>{recinto.nombre}</Text>
                {favoritas.includes(recinto.id) && (
                  <View accessible accessibilityLabel="Favorita">
                    <Icono nombre="favorita" color={c.primario} tam={18} />
                  </View>
                )}
                {metros !== null && <Text style={{ color: c.texto, fontSize: 14, fontWeight: '600' }}>{formatoDistancia(metros)}</Text>}
              </View>
              <Text style={{ color: c.textoSuave }}>{[recinto.sector, resumenCanchas(recinto)].filter(Boolean).join(' · ')}</Text>
              <View style={estilos.estado}>
                <Punto relleno={activo} color={activo ? c.primario : c.textoSuave} />
                <Text style={{ color: activo ? c.primario : c.textoSuave, fontWeight: '600' }}>
                  {activo ? 'Reserva en la app' : 'Solo información'}
                </Text>
              </View>
            </Pressable>
          </Aparecer>
        )
      }}
    />
  )
}

const estilos = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 2 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: { fontSize: 16, fontWeight: '600', flex: 1 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
})

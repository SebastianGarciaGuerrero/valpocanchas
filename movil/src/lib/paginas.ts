/** Tope de filas que Supabase entrega por consulta (ajuste "Max rows" de la API). Corta sin avisar. */
const TOPE = 1000

/**
 * Lee todas las filas de una consulta, de a mil. Con un catastro regional, una sola consulta dejaría
 * recintos fuera sin dar error. La consulta tiene que ir ordenada por algo único (termina en id):
 * si no, una fila puede repetirse o perderse entre una página y la siguiente.
 */
export async function leerTodo<T>(
  pagina: (desde: number, hasta: number) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const filas: T[] = []
  for (;;) {
    const { data, error } = await pagina(filas.length, filas.length + TOPE - 1)
    if (error) throw error
    const nuevas = data as T[]
    filas.push(...nuevas)
    if (nuevas.length < TOPE) return filas
  }
}

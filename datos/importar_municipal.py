"""Importa el listado de canchas y recintos deportivos de la Municipalidad de Valparaíso.

Fuente: "Listado de canchas y recintos deportivos", Departamento Comunal de Deportes, entregado a
Seba en diciembre de 2026 (48 recintos, sin coordenadas). Está transcrito en
datos/fuentes/municipal_recintos.csv, con estas columnas agregadas a mano:

  tipo           tipo de cancha en la app ("Futbolito" se guarda como fútbol 7)
  existente      "fuente:fuente_ref" si el recinto ya estaba en el catastro (IND u OpenStreetMap)
  nombre_actual  cómo se llama hoy en el catastro
  coordenadas    "latitud, longitud" de un recinto nuevo; vacío si aún no se sabe
  nota           de dónde sale el cruce o la ubicación. "POR CONFIRMAR" = es una deducción

Uso (desde la raíz del repo):
    python datos/importar_municipal.py

Salida: supabase/datos/catastro_municipal.sql. Se carga DESPUÉS de catastro_ind.sql y catastro_osm.sql.
Lo aplica solo `python supabase/migrar.py <entorno> --datos`.

  - Recinto que ya estaba: no se duplica. Se completa una sola vez (nombre, sector, dirección,
    administrador y superficie), y solo si todavía no tiene dueño.
  - Recinto nuevo: queda en 'catastro'. Sin coordenadas no sale en la app; el panel lo marca con
    "Falta ubicación". Volver a cargar no pisa lo que se haya editado en el panel.
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

from comun import NOMBRE_TIPO, lit, slug
from importar_planilla import SUPERFICIES, clave, coordenadas

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = RAIZ / "datos" / "fuentes" / "municipal_recintos.csv"
SALIDA_SQL = RAIZ / "supabase" / "datos" / "catastro_municipal.sql"

# Marca en la descripción: dice de dónde salió el dato y evita completar dos veces el mismo recinto.
MARCA = "Según el listado de la Municipalidad de Valparaíso"
SIN_DATO = {"sin definir", "sin antecedentes", "sin informacion"}
ADMINISTRADORES = {"Municipalidad": "I. Municipalidad de Valparaíso", "BNUP": "Bien nacional de uso público"}


def leer() -> list[dict]:
    with FUENTE.open(encoding="utf-8", newline="") as f:
        filas = list(csv.DictReader(f, delimiter=";"))
    for r in filas:
        donde = f"{FUENTE.name}, N° {r['n']}"
        if r["tipo"] not in NOMBRE_TIPO:
            raise SystemExit(f"{donde}: tipo desconocido ({r['tipo']})")
        superficie = clave(r["superficie"])
        if superficie not in SUPERFICIES and superficie not in SIN_DATO:
            raise SystemExit(f"{donde}: superficie desconocida ({r['superficie']})")
        r["sup"] = SUPERFICIES.get(superficie)
        r["admin"] = None if clave(r["administrador"]) in SIN_DATO else ADMINISTRADORES.get(r["administrador"], r["administrador"])
        r["lat"], r["lng"] = coordenadas(r["coordenadas"], donde) if r["coordenadas"] else (None, None)
        r["ref"] = f"muni-{slug(r['nombre'])}"
        r["descripcion"] = f"{MARCA}: {r['deportes'][0].lower()}{r['deportes'][1:]}."
        if "OSM " in r["nota"] and r["coordenadas"]:
            r["descripcion"] += " Ubicación: © OpenStreetMap contributors."
    refs = [r["ref"] for r in filas]
    if len(set(refs)) != len(refs):
        raise SystemExit("Hay dos recintos con el mismo nombre.")
    return filas


def sql_existente(r: dict) -> str:
    fuente, ref = r["existente"].split(":", 1)
    este = f"fuente = {lit(fuente)} and fuente_ref = {lit(ref)}"
    pendiente = f"{este} and admin_id is null and coalesce(descripcion, '') not like {lit('%' + MARCA + '%')}"
    partes = [f"\n-- N° {r['n']}: {r['nombre']} (ya estaba)"]
    if r["sup"]:
        partes.append(f"""update canchas set superficie = {lit(r['sup'])}
where tipo = {lit(r['tipo'])} and recinto_id in (select id from recintos where {pendiente});""")
    partes.append(f"""update recintos set
  nombre = case when nombre = {lit(r['nombre_actual'])} then {lit(r['nombre'])} else nombre end,
  direccion = coalesce(direccion, {lit(r['direccion'])}), sector = {lit(r['sector'])},
  institucion_administradora = coalesce(institucion_administradora, {lit(r['admin'])}),
  descripcion = concat_ws(' ', descripcion, {lit(r['descripcion'])})
where {pendiente};""")
    return "\n".join(partes)


def sql_nuevo(r: dict) -> str:
    return f"""
-- N° {r['n']}: {r['nombre']}{'' if r['lat'] else ' (sin ubicación)'}
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  institucion_administradora, descripcion)
values ({lit(r['nombre'])}, {lit(r['direccion'])}, {lit(r['sector'])}, {lit(r['lat'])}, {lit(r['lng'])},
  'catastro', 'municipal', {lit(r['ref'])}, {lit(r['admin'])},
  {lit(r['descripcion'])})
on conflict (fuente, fuente_ref) do update set latitud = excluded.latitud, longitud = excluded.longitud
  where recintos.latitud is null and excluded.latitud is not null;
insert into canchas (recinto_id, nombre, tipo, superficie, techada)
select id, {lit(NOMBRE_TIPO[r['tipo']])}, {lit(r['tipo'])}, {lit(r['sup'])}, {lit(r['techada'] == 'si')}
from recintos where fuente = 'municipal' and fuente_ref = {lit(r['ref'])}
  and not exists (select 1 from canchas c where c.recinto_id = recintos.id);"""


def generar(filas: list[dict]) -> str:
    existentes = [r for r in filas if r["existente"]]
    pares = ", ".join(f"({lit(r['existente'].split(':', 1)[0])}, {lit(r['existente'].split(':', 1)[1])})" for r in existentes)
    return "\n".join([
        "-- Generado automáticamente por datos/importar_municipal.py. No editar a mano: corregir el CSV y volver a generar.",
        "-- Fuente: listado de recintos deportivos de la I. Municipalidad de Valparaíso (diciembre de 2026).",
        "-- Se carga después de catastro_ind.sql y catastro_osm.sql. Idempotente: se puede aplicar varias veces.",
        "begin;",
        f"""
-- Si falta un recinto con el que se cruza el listado, no se carga nada: se perdería sin aviso.
do $$ begin
  if (select count(*) from recintos where (fuente, fuente_ref) in ({pares})) <> {len(existentes)} then
    raise exception 'Carga antes catastro_ind.sql y catastro_osm.sql';
  end if;
end $$;""",
        *[sql_existente(r) if r["existente"] else sql_nuevo(r) for r in filas],
        "\ncommit;\n",
    ])


def main() -> int:
    filas = leer()
    SALIDA_SQL.write_text(generar(filas), encoding="utf-8")
    nuevos = [r for r in filas if not r["existente"]]
    sin = [r["nombre"] for r in nuevos if r["lat"] is None]
    print(f"{len(filas)} recintos: {len(filas) - len(nuevos)} ya estaban, {len(nuevos)} nuevos -> {SALIDA_SQL.relative_to(RAIZ)}")
    print(f"Sin ubicación ({len(sin)}): {', '.join(sin)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

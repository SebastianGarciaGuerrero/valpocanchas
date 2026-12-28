"""Aplica en un proyecto de Supabase las migraciones que le faltan, en orden.

Uso (desde la raíz del repo):
    python supabase/migrar.py pruebas --simular      Muestra qué falta. No cambia nada.
    python supabase/migrar.py pruebas                Aplica lo que falta.
    python supabase/migrar.py produccion
    python supabase/migrar.py pruebas --datos        Carga además el catastro municipal, si cambió.

Pide la variable SUPABASE_ACCESS_TOKEN (supabase.com/dashboard/account/tokens). Lo normal es no usarlo a
mano: lo ejecuta .github/workflows/publicar.yml. Con "local" usa psql y las variables PG* (para las pruebas).

Cada migración se aplica junto con su registro en supabase_migrations.schema_migrations, en una sola
transacción: si falla, no queda a medias y el script se detiene.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess

from armar_base import HISTORIAL, MIGRACIONES, RAIZ, consulta, registrar

PROYECTOS = {"pruebas": "abruajhipocjvmgjcbnq", "produccion": "ujfkyomfwigkorcihtbs"}

# Las migraciones hasta el 27-12-2026 se pegaron a mano en el SQL Editor y no dejaron registro.
# Cada una se reconoce por algo que solo ella crea. Las migraciones nuevas NO van aquí.
HUELLAS = {
    "20261109000000": "to_regclass('public.reservas') is not null",
    "20261110000000": "exists (select 1 from pg_constraint where conname = 'recintos_fuente_ref_unica')",
    "20261110120000": "to_regprocedure('privado.es_superadmin()') is not null",
    "20261112000000": "exists (select 1 from pg_proc where proname = 'cambiar_estado_recinto')",
    "20261112120000": "exists (select 1 from pg_proc where proname = 'crear_horario_fijo' and prosrc like '%v_inicio > now()%')",
    "20261115000000": "exists (select 1 from pg_policies where policyname = 'recintos_fotos_subir')",
    "20261227000000": "exists (select 1 from pg_constraint where conname = 'perfiles_nombre_largo')",
}

# Datos que se publican solos. Cada archivo se carga cuando cambia su contenido (se guarda su huella).
DATOS = [RAIZ / "supabase" / "datos" / "catastro_municipal.sql"]
HISTORIAL_DATOS = """
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.datos_cargados (archivo text primary key, huella text not null);
"""


def cargar_datos(entorno: str, ejecutar, leer, simular: bool) -> None:
    existe = leer("select to_json(to_regclass('supabase_migrations.datos_cargados') is not null) as dato")
    cargados = leer("select coalesce(json_object_agg(archivo, huella), '{}') as dato from supabase_migrations.datos_cargados") if existe else {}
    for ruta in DATOS:
        sql = ruta.read_text(encoding="utf-8")
        huella = hashlib.sha256(sql.encode()).hexdigest()
        if cargados.get(ruta.name) == huella:
            print(f"{entorno}: {ruta.name} ya está cargado.")
            continue
        print(f"{entorno}: {'falta cargar' if simular else 'cargando'} {ruta.name}", flush=True)
        if not simular:
            ejecutar(f"{sql}\n{HISTORIAL_DATOS}insert into supabase_migrations.datos_cargados values ('{ruta.name}', '{huella}') "
                     "on conflict (archivo) do update set huella = excluded.huella;")


def ejecutar_local(sql: str):
    r = subprocess.run(["psql", "-X", "-q", "-At", "-1", "-v", "ON_ERROR_STOP=1"], input=sql, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr)
    return r.stdout


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("entorno", choices=[*PROYECTOS, "local"])
    parser.add_argument("--simular", action="store_true", help="muestra qué falta, sin aplicar")
    parser.add_argument("--datos", action="store_true", help="carga también el catastro municipal")
    args = parser.parse_args()

    if args.entorno == "local":
        ejecutar = ejecutar_local
        leer = lambda sql: json.loads(ejecutar_local(sql))  # noqa: E731
    else:
        token = os.environ.get("SUPABASE_ACCESS_TOKEN")
        if not token:
            raise SystemExit("Falta la variable SUPABASE_ACCESS_TOKEN.")
        ref = PROYECTOS[args.entorno]
        ejecutar = lambda sql: consulta(ref, token, sql)  # noqa: E731
        leer = lambda sql: ejecutar(sql)[0]["dato"]  # noqa: E731

    con_historial = leer("select to_json(to_regclass('supabase_migrations.schema_migrations') is not null) as dato")
    hechas = set(leer("select coalesce(json_agg(version), '[]') as dato from supabase_migrations.schema_migrations")
                 if con_historial else [])
    if not hechas:
        pares = ", ".join(f"'{v}', {condicion}" for v, condicion in HUELLAS.items())
        hechas = {v for v, si in leer(f"select json_build_object({pares}) as dato").items() if si}
        print(f"Sin registro previo. Reconocidas en la base: {', '.join(sorted(hechas)) or 'ninguna'}")
        if not args.simular:
            ejecutar(HISTORIAL + "".join(registrar(m) for m in MIGRACIONES if m.name.split("_")[0] in hechas))

    faltan = [m for m in MIGRACIONES if m.name.split("_")[0] not in hechas]
    if not faltan:
        print(f"{args.entorno}: al día.")
    for m in faltan:
        print(f"{args.entorno}: {'falta' if args.simular else 'aplicando'} {m.name}", flush=True)
        if not args.simular:
            ejecutar(m.read_text(encoding="utf-8") + "\n" + registrar(m))
    if args.datos:
        cargar_datos(args.entorno, ejecutar, leer, args.simular)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

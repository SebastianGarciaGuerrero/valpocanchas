"""Arma el SQL completo de una base nueva de ValpoCanchas (esquema + catastro).

Junta, en este orden:
  1. supabase/migrations/*.sql (por nombre, que empieza con la fecha)
  2. supabase/datos/catastro_ind.sql, catastro_osm.sql, catastro_manual.sql y catastro_municipal.sql

Uso (desde la raíz del repo):
    python supabase/armar_base.py
        Escribe supabase/base_completa.sql. Ábrelo, copia todo y pégalo en el SQL Editor del
        proyecto nuevo de Supabase. Ejecuta una sola vez, en un proyecto vacío.

    python supabase/armar_base.py --aplicar <ref-del-proyecto>
        Lo aplica directo con la API de administración de Supabase. Pide la variable
        SUPABASE_ACCESS_TOKEN (un token personal de supabase.com/dashboard/account/tokens).
        Antes revisa que el proyecto esté vacío: no se aplica sobre una base con tablas.

El archivo generado no se sube al repo (está en .gitignore): siempre se arma desde las migraciones.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MIGRACIONES = sorted((RAIZ / "supabase" / "migrations").glob("*.sql"))
DATOS = [RAIZ / "supabase" / "datos" / f for f in ("catastro_ind.sql", "catastro_osm.sql", "catastro_manual.sql", "catastro_municipal.sql")]
SALIDA = RAIZ / "supabase" / "base_completa.sql"
API = "https://api.supabase.com/v1/projects/{ref}/database/query"


# La misma tabla que usa la CLI de Supabase, por si algún día se cambia a "supabase db push".
HISTORIAL = """
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
"""


def registrar(ruta: Path) -> str:
    """SQL que anota una migración como aplicada (ver supabase/migrar.py)."""
    version, nombre = ruta.stem.split("_", 1)
    return ("insert into supabase_migrations.schema_migrations (version, name) "
            f"values ('{version}', '{nombre}') on conflict do nothing;\n")


def armar() -> str:
    partes = [
        "-- ValpoCanchas: base completa (esquema + catastro). Generado por supabase/armar_base.py.",
        "-- Ejecutar UNA vez en un proyecto vacío de Supabase.",
    ]
    for ruta in [*MIGRACIONES, *DATOS]:
        if not ruta.exists():
            continue
        partes.append(f"\n-- ===================================================== {ruta.relative_to(RAIZ).as_posix()}\n")
        partes.append(ruta.read_text(encoding="utf-8"))
    partes.append(HISTORIAL + "".join(registrar(m) for m in MIGRACIONES))
    partes.append("\nselect 'Base lista: ' || (select count(*) from recintos) || ' recintos y '\n"
                  "  || (select count(*) from canchas) || ' canchas' as resultado;\n")
    return "\n".join(partes)


def consulta(ref: str, token: str, sql: str):
    req = urllib.request.Request(
        API.format(ref=ref),
        data=json.dumps({"query": sql}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json",
                 "User-Agent": "valpocanchas-armar-base"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Supabase respondió {e.code}: {e.read().decode(errors='replace')}") from None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--aplicar", metavar="REF", help="ref del proyecto (lo que va antes de .supabase.co)")
    args = parser.parse_args()

    sql = armar()
    SALIDA.write_text(sql, encoding="utf-8")
    print(f"Escrito {SALIDA.relative_to(RAIZ)} ({len(MIGRACIONES)} migraciones, {len(sql) // 1024} KB)")
    if not args.aplicar:
        print("Siguiente paso: pégalo en el SQL Editor del proyecto nuevo y ejecuta.")
        return 0

    token = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not token:
        print("Falta la variable SUPABASE_ACCESS_TOKEN.", file=sys.stderr)
        return 1
    tablas = consulta(args.aplicar, token,
                      "select count(*)::int as n from information_schema.tables where table_schema = 'public'")
    if tablas and tablas[0]["n"] > 0:
        print(f"El proyecto {args.aplicar} ya tiene {tablas[0]['n']} tablas en public. No aplico nada.", file=sys.stderr)
        return 1
    print(f"Aplicando en {args.aplicar} …")
    resultado = consulta(args.aplicar, token, sql)
    print(resultado[-1]["resultado"] if resultado else "Listo.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

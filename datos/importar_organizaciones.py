"""Genera la lista de clubes que el panel sugiere al crear una hora fija.

Lee la nómina de organizaciones deportivas de Valparaíso (transparencia OODD del IND) y escribe
admin/src/datos/clubes.ts. Primero van los clubes que declaran fútbol, baby fútbol o futsal,
después el resto, cada grupo en orden alfabético. También muestra las cifras de demanda
que se usan en la presentación.

Uso (desde la raíz del repo):
    python datos/importar_organizaciones.py

Son nombres de organizaciones (personas jurídicas), no datos personales.
"""
from __future__ import annotations

import datetime as dt
import json
import re
from pathlib import Path

import openpyxl

from comun import limpio, sin_tildes

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = RAIZ / "datos" / "fuentes" / "ind_organizaciones_deportivas_valparaiso.xlsx"
SALIDA = RAIZ / "admin" / "src" / "datos" / "clubes.ts"

FUTBOL = ("futbol", "futsal", "baby")
MINUSCULAS = {"de", "del", "la", "las", "el", "los", "y", "en", "a", "al"}
# Palabras que la nómina trae en mayúsculas y sin tilde.
TILDES = {
    "valparaiso": "Valparaíso", "futbol": "Fútbol", "region": "Región", "asociacion": "Asociación",
    "basquetbol": "Básquetbol", "atletico": "Atlético", "union": "Unión", "nautico": "Náutico",
    "olimpico": "Olímpico", "republica": "República", "educacion": "Educación",
    "fundacion": "Fundación", "corporacion": "Corporación", "federacion": "Federación", "jardin": "Jardín",
    "maria": "María", "recreacion": "Recreación", "penuelas": "Peñuelas", "arbitros": "Árbitros",
    "compania": "Compañía", "ohiggins": "O'Higgins", "accion": "Acción", "direccion": "Dirección", "arabe": "Árabe", "academico": "Académico", "jose": "José", "andres": "Andrés", "ramon": "Ramón", "concepcion": "Concepción",
}
ROMANO = re.compile(r"^[IVX]+$")


def nombre_legible(nombre: str) -> str:
    """CLUB DEPORTIVO UNION DE VALPARAISO -> Club Deportivo Unión de Valparaíso."""
    palabras = []
    for i, p in enumerate(nombre.split(" ")):
        base = sin_tildes(p)
        if ROMANO.match(p) or any(c.isdigit() for c in p):
            palabras.append(p.upper())
        elif i > 0 and base in MINUSCULAS:
            palabras.append(base)
        elif base in TILDES:
            palabras.append(TILDES[base])
        else:
            palabras.append(p[:1].upper() + p[1:].lower())
    return " ".join(palabras)


def main() -> int:
    hoja = openpyxl.load_workbook(FUENTE, read_only=True).worksheets[0]
    filas = list(hoja.iter_rows(values_only=True))
    columnas = {nombre: i for i, nombre in enumerate(filas[0])}
    vistos: dict[str, dict] = {}
    for fila in filas[1:]:
        nombre = limpio(fila[columnas["NOMBRE"]])
        if not nombre:
            continue
        deportes = sin_tildes(fila[columnas["DEPORTES"]] or "")
        vence = fila[columnas["FECHA_VENCIMIENTO_ACTUAL_DIRECTIVA"]]
        clave = sin_tildes(nombre)
        if clave in vistos:
            continue
        vistos[clave] = {
            "nombre": nombre_legible(nombre),
            "futbol": any(k in deportes for k in FUTBOL),
            "vigente": isinstance(vence, dt.datetime) and vence.date() >= dt.date.today(),
        }

    clubes = sorted(vistos.values(), key=lambda c: (not c["futbol"], sin_tildes(c["nombre"])))
    futbol = sum(c["futbol"] for c in clubes)
    vigentes = sum(c["vigente"] for c in clubes)

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    nombres = ",\n".join(f"  {json.dumps(c['nombre'], ensure_ascii=False)}" for c in clubes)
    SALIDA.write_text(
        "// Generado por datos/importar_organizaciones.py. No editar a mano.\n"
        "// Fuente: nómina de organizaciones deportivas de Valparaíso (IND, transparencia OODD).\n"
        f"// {len(clubes)} organizaciones; las {futbol} primeras declaran fútbol, baby fútbol o futsal.\n"
        f"export const CLUBES: readonly string[] = [\n{nombres},\n]\n",
        encoding="utf-8",
    )
    print(f"{len(clubes)} organizaciones únicas ({len(filas) - 1} filas en la nómina)")
    print(f"{futbol} declaran fútbol, baby fútbol o futsal")
    print(f"{vigentes} tienen la directiva vigente al {dt.date.today():%d-%m-%Y}")
    print(f"Escrito {SALIDA.relative_to(RAIZ)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

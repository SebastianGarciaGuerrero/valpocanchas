"""Importa la planilla manual de complejos privados (los que no están en el IND ni en OpenStreetMap).

La planilla son dos archivos CSV en datos/fuentes/ (se llenan en Excel o Google Sheets):

  privados_recintos.csv   una fila por complejo
    codigo        identificador corto y estable, por ejemplo "priv-001" (no cambiarlo después)
    nombre        nombre del complejo
    direccion     calle y número
    sector        cerro o barrio, por ejemplo "Playa Ancha"
    coordenadas   "latitud, longitud" copiadas de Google Maps, por ejemplo "-33.0472, -71.6127"
    telefono      celular o fijo; se guarda como +56 para que funcione "WhatsApp"
    instagram     usuario (@complejo) o enlace; se guarda como sitio web
    email         correo de contacto (opcional)
    descripcion   texto libre (opcional)

  privados_canchas.csv    una fila por cancha
    codigo_recinto  el codigo del complejo en privados_recintos.csv
    nombre          "Cancha 1", "Cancha techada"…
    tipo            futbol 11, futbol 7, baby futbol, futsal o multicancha
    superficie      pasto sintetico, pasto natural, tierra, baldosa, madera, cemento u otra
    techada         si o no
    iluminacion     si o no
    precio_hora     pesos chilenos; acepta "25000" o "$25.000"
    duracion_min    60, 90 o 120 (vacío = 60)

Acepta CSV separado por coma o por punto y coma (Excel en Chile usa punto y coma) y archivos
guardados en UTF-8 o en el formato de Excel para Windows.

Uso (desde la raíz del repo):
    python datos/importar_planilla.py

Salida: supabase/datos/catastro_manual.sql (idempotente). Los recintos quedan en 'catastro'.
Si el complejo ya existe, solo se actualizan su dirección y su ubicación: el contacto y los
precios que el dueño edite después en el panel no se pisan.
"""
from __future__ import annotations

import csv
import io
import re
import sys
from pathlib import Path

from comun import lit, limpio, sin_tildes

RAIZ = Path(__file__).resolve().parent.parent
RECINTOS_CSV = RAIZ / "datos" / "fuentes" / "privados_recintos.csv"
CANCHAS_CSV = RAIZ / "datos" / "fuentes" / "privados_canchas.csv"
SALIDA_SQL = RAIZ / "supabase" / "datos" / "catastro_manual.sql"

TIPOS = {"futbol 11": "futbol_11", "futbol 7": "futbol_7", "baby futbol": "baby_futbol",
         "baby": "baby_futbol", "futsal": "futsal", "multicancha": "multicancha"}
SUPERFICIES = {"pasto sintetico": "pasto_sintetico", "sintetico": "pasto_sintetico",
               "pasto natural": "pasto_natural", "pasto": "pasto_natural", "tierra": "tierra",
               "baldosa": "baldosa", "madera": "madera", "cemento": "cemento", "otra": "otra"}
# Comuna de Valparaíso, con margen (incluye Placilla y Laguna Verde).
CAJA = (-33.35, -32.95, -71.80, -71.50)


class ErrorPlanilla(Exception):
    pass


def leer_csv(ruta: Path) -> list[dict[str, str]]:
    if not ruta.exists():
        return []
    crudo = ruta.read_bytes()
    try:
        texto = crudo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = crudo.decode("cp1252")
    separador = ";" if texto.splitlines()[0].count(";") > texto.splitlines()[0].count(",") else ","
    filas = csv.DictReader(io.StringIO(texto), delimiter=separador)
    salida = []
    for fila in filas:
        fila = {clave(k or ""): (limpio(v) or "") for k, v in fila.items()}
        if any(fila.values()):
            salida.append(fila)
    return salida


def clave(texto: str) -> str:
    return re.sub(r"[\s_]+", " ", sin_tildes(texto)).strip()


def coordenadas(texto: str, donde: str) -> tuple[float, float]:
    partes = re.match(r"^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$", texto)
    if not partes:
        raise ErrorPlanilla(f'{donde}: escribe las coordenadas como "-33.0472, -71.6127" (recibí "{texto}")')
    lat, lng = float(partes[1]), float(partes[2])
    if not (CAJA[0] <= lat <= CAJA[1] and CAJA[2] <= lng <= CAJA[3]):
        raise ErrorPlanilla(f"{donde}: ({lat}, {lng}) queda fuera de la comuna de Valparaíso; revisa el orden latitud, longitud")
    return lat, lng


def telefono(texto: str) -> str | None:
    digitos = re.sub(r"\D", "", texto)
    if not digitos:
        return None
    if digitos.startswith("56"):
        digitos = digitos[2:]
    if len(digitos) == 9 and digitos.startswith("9"):
        return f"+56 9 {digitos[1:5]} {digitos[5:]}"
    if len(digitos) == 9:
        return f"+56 {digitos[:2]} {digitos[2:]}"
    return f"+56 {digitos}"


def instagram(texto: str) -> str | None:
    if not texto:
        return None
    if texto.startswith("http"):
        return texto
    return f"https://www.instagram.com/{texto.lstrip('@').strip('/')}/"


def si_no(texto: str, donde: str) -> bool:
    valor = clave(texto)
    if valor in ("si", "s", "x", "1", "true"):
        return True
    if valor in ("", "no", "n", "0", "false"):
        return False
    raise ErrorPlanilla(f'{donde}: escribe "si" o "no" (recibí "{texto}")')


def precio(texto: str, donde: str) -> int | None:
    if not texto:
        return None
    digitos = re.sub(r"[$.\s]", "", texto)
    if not digitos.isdigit():
        raise ErrorPlanilla(f'{donde}: el precio va en pesos, sin decimales, por ejemplo 25000 (recibí "{texto}")')
    return int(digitos)


def leer_planilla() -> list[dict]:
    recintos: dict[str, dict] = {}
    for n, f in enumerate(leer_csv(RECINTOS_CSV), start=2):
        donde = f"{RECINTOS_CSV.name}, fila {n}"
        if not f.get("codigo") or not f.get("nombre"):
            raise ErrorPlanilla(f"{donde}: faltan el codigo o el nombre")
        if f["codigo"] in recintos:
            raise ErrorPlanilla(f'{donde}: el codigo "{f["codigo"]}" está repetido')
        lat, lng = coordenadas(f.get("coordenadas", ""), donde)
        recintos[f["codigo"]] = {
            "fuente_ref": f["codigo"], "nombre": f["nombre"], "direccion": f.get("direccion") or None,
            "sector": f.get("sector") or None, "latitud": lat, "longitud": lng,
            "telefono": telefono(f.get("telefono", "")), "sitio_web": instagram(f.get("instagram", "")),
            "email": f.get("email") or None, "descripcion": f.get("descripcion") or None, "canchas": [],
        }
    for n, f in enumerate(leer_csv(CANCHAS_CSV), start=2):
        donde = f"{CANCHAS_CSV.name}, fila {n}"
        recinto = recintos.get(f.get("codigo recinto", ""))
        if recinto is None:
            raise ErrorPlanilla(f'{donde}: no hay un complejo con el codigo "{f.get("codigo recinto", "")}"')
        tipo = TIPOS.get(clave(f.get("tipo", "")))
        if tipo is None:
            raise ErrorPlanilla(f'{donde}: tipo "{f.get("tipo", "")}" desconocido; usa: {", ".join(sorted(set(TIPOS)))}')
        superficie = SUPERFICIES.get(clave(f.get("superficie", ""))) if f.get("superficie") else None
        if f.get("superficie") and superficie is None:
            raise ErrorPlanilla(f'{donde}: superficie "{f["superficie"]}" desconocida; usa: {", ".join(sorted(SUPERFICIES))}')
        duracion = int(f.get("duracion min") or 60)
        if duracion not in (60, 90, 120):
            raise ErrorPlanilla(f"{donde}: la duración del bloque es 60, 90 o 120 minutos")
        nombre = f.get("nombre") or f"Cancha {len(recinto['canchas']) + 1}"
        if any(c["nombre"] == nombre for c in recinto["canchas"]):
            raise ErrorPlanilla(f'{donde}: el complejo ya tiene una cancha llamada "{nombre}"')
        recinto["canchas"].append({
            "nombre": nombre, "tipo": tipo, "superficie": superficie,
            "techada": si_no(f.get("techada", ""), donde), "iluminacion": si_no(f.get("iluminacion", ""), donde),
            "precio_hora": precio(f.get("precio hora", ""), donde), "duracion": duracion,
        })
    return list(recintos.values())


def generar(recintos: list[dict]) -> str:
    lineas = [
        "-- Generado automáticamente por datos/importar_planilla.py. No editar a mano: corregir la planilla y volver a generar.",
        "-- Fuente: planilla manual de complejos privados (datos/fuentes/privados_*.csv).",
        f"-- {len(recintos)} complejos, {sum(len(r['canchas']) for r in recintos)} canchas.",
        "-- Idempotente: se puede aplicar varias veces.",
        "begin;",
    ]
    for r in recintos:
        lineas.append(f"""
-- {r['nombre']}
insert into recintos (nombre, direccion, sector, latitud, longitud, estado, fuente, fuente_ref,
  telefono_contacto, sitio_web, email_contacto, descripcion, tipo_administracion)
values ({lit(r['nombre'])}, {lit(r['direccion'])}, {lit(r['sector'])}, {lit(r['latitud'])}, {lit(r['longitud'])},
  'catastro', 'manual', {lit(r['fuente_ref'])}, {lit(r['telefono'])}, {lit(r['sitio_web'])},
  {lit(r['email'])}, {lit(r['descripcion'])}, 'Privada')
on conflict (fuente, fuente_ref) do update set
  direccion = excluded.direccion, sector = coalesce(recintos.sector, excluded.sector),
  latitud = excluded.latitud, longitud = excluded.longitud;""")
        for c in r["canchas"]:
            lineas.append(f"""insert into canchas (recinto_id, nombre, tipo, superficie, techada, iluminacion, precio_hora, duracion_bloque_min)
select id, {lit(c['nombre'])}, {lit(c['tipo'])}, {lit(c['superficie'])}, {lit(c['techada'])}, {lit(c['iluminacion'])},
  {lit(c['precio_hora'])}, {lit(c['duracion'])}
from recintos where fuente = 'manual' and fuente_ref = {lit(r['fuente_ref'])}
on conflict (recinto_id, nombre) do nothing;""")
    lineas.append("\ncommit;\n")
    return "\n".join(lineas)


def main() -> int:
    if not RECINTOS_CSV.exists():
        print(f"No encontré {RECINTOS_CSV.relative_to(RAIZ)}. Copia la plantilla y llénala.")
        return 1
    try:
        recintos = leer_planilla()
    except ErrorPlanilla as e:
        print(f"Error en la planilla: {e}", file=sys.stderr)
        return 1
    SALIDA_SQL.write_text(generar(recintos), encoding="utf-8")
    canchas = sum(len(r["canchas"]) for r in recintos)
    sin_canchas = [r["nombre"] for r in recintos if not r["canchas"]]
    print(f"{len(recintos)} complejos y {canchas} canchas -> {SALIDA_SQL.relative_to(RAIZ)}")
    if sin_canchas:
        print(f"Aviso: sin canchas en la planilla: {', '.join(sin_canchas)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

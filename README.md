# ValpoCanchas

Plataforma web y móvil para la gestión administrativa y la geolocalización de la infraestructura deportiva de la comuna de Valparaíso. Proyecto de título, Técnico Superior en Informática (IACC).

- `movil/`: app de jugadores (Expo / React Native).
- `admin/`: panel web de dueños y de la administración general (React).
- `supabase/`: esquema de la base, reglas y pruebas.
- `docs/ENTORNOS.md`: probar en vivo y pasar de pruebas a producción.
- `docs/PLAN.md`: plan de trabajo y alcance.
- `docs/PROCESOS.md`: cómo funciona cada proceso, diagramas y avance.
- `docs/PRODUCCION.md`, `docs/PRUEBAS.md`, `docs/DEMO.md`: semana final (producción, pruebas reales y defensa).

Las reglas de reserva (sin doble reserva, aprobación del dueño, cancelación con 48 h, horas fijas) viven en la base y se prueban en cada push (`.github/workflows/pruebas-bd.yml`).

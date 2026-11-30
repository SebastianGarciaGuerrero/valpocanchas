-- Asigna el rol de administración general (superadmin) a una cuenta.
-- El rol nunca viene del cliente: solo se asigna aquí, a mano.
-- Uso: SQL Editor de Supabase. Primero regístrate en el panel web con tu correo.
-- Después cambia el correo de la línea de abajo y ejecuta.

update perfiles
set rol = 'superadmin'
where id = (select id from auth.users where lower(email) = lower('tu-correo@ejemplo.cl'))
returning id, nombre_completo, rol;
-- Resultado esperado: una fila con rol = superadmin. Si no sale ninguna fila, el correo no tiene cuenta.

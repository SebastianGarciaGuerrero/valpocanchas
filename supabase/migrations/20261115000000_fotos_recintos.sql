-- Fotos de los recintos en Supabase Storage.
-- Bucket público 'recintos': cualquiera ve las fotos por su URL (la ficha es pública).
-- Solo el dueño del recinto o la administración general suben, listan o borran, y solo dentro
-- de la carpeta de su recinto: recintos/<id del recinto>/<archivo>.
do $$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Sin esquema storage (base de pruebas): se omiten el bucket y sus políticas';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('recintos', 'recintos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do nothing;

  -- El CASE evita convertir a número una carpeta que no lo sea.
  execute $p$
    create policy recintos_fotos_subir on storage.objects for insert to authenticated
    with check (
      bucket_id = 'recintos'
      and case when (storage.foldername(name))[1] ~ '^\d+$'
               then privado.administra_recinto(((storage.foldername(name))[1])::bigint) else false end
    )
  $p$;
  execute $p$
    create policy recintos_fotos_listar on storage.objects for select to authenticated
    using (
      bucket_id = 'recintos'
      and case when (storage.foldername(name))[1] ~ '^\d+$'
               then privado.administra_recinto(((storage.foldername(name))[1])::bigint) else false end
    )
  $p$;
  execute $p$
    create policy recintos_fotos_borrar on storage.objects for delete to authenticated
    using (
      bucket_id = 'recintos'
      and case when (storage.foldername(name))[1] ~ '^\d+$'
               then privado.administra_recinto(((storage.foldername(name))[1])::bigint) else false end
    )
  $p$;
end $$;

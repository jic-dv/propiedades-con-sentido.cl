-- "Links de interes": un elemento del Drive puede ser un enlace (URL) en vez de un archivo subido.
-- Un enlace vive en el mismo arbol de carpetas que los archivos (mover, renombrar, buscar, eliminar), pero no
-- tiene objeto en el almacenamiento: no hay storage_key, extension ni tamano.

alter table public.drive_files
  add column url text
    constraint drive_files_url_format check (
      url is null or (char_length(url) <= 2000 and url ~* '^https?://[^[:space:]]+$')
    );

alter table public.drive_files
  alter column storage_key drop not null,
  alter column ext drop not null,
  alter column size_bytes drop not null;

-- O es un archivo completo (almacenado) o es un enlace, y los enlaces solo existen en "Links de interes".
alter table public.drive_files
  add constraint drive_files_kind_check check (
    (url is null and storage_key is not null and ext is not null and size_bytes is not null)
    or (url is not null and storage_key is null and ext is null and size_bytes is null and section = 'links')
  );

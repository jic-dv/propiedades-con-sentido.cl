-- El rol "Corredor" pasa a llamarse "Ejecutivo" (la clave interna `corredor` no cambia).
update public.roles set name = 'Ejecutivo' where key = 'corredor';
update public.permissions set description = replace(description, 'corredores', 'ejecutivos')
  where description like '%corredores%';

begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Perfiles que ya existen por el seed (el total visible para superadmin depende de ellos).
create temp table _seed_profiles as select count(*)::int as n from public.profiles;
grant select on _seed_profiles to authenticated;
-- Propiedades que ya existen en la base de desarrollo (no deben alterar los conteos).
create temp table _seed_props as select count(*)::int as n from public.properties;
grant select on _seed_props to authenticated;
create temp table _seed_clients as select count(*)::int as n from public.clients;
grant select on _seed_clients to authenticated;
create temp table _seed_pub as select (select count(*)::int from public.properties where status = 'publicada' and deleted_at is null) as props, (select count(*)::int from public.public_brokers pb join public.profiles pr on pr.id = pb.id where pr.email <> 'admin@example.com') as brokers;
grant select on _seed_pub to anon, authenticated;

-- Usuarios sinteticos. El rol "superadmin" en metadata NO debe tener efecto.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'ada.test@example.com',  '{"first_name":"Ada","last_name":"Admin","role":"superadmin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'bruno@example.com',  '{"first_name":"Bruno","last_name":"Uno"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'carla@example.com',  '{"first_name":"Carla","last_name":"Dos"}'),
  ('00000000-0000-0000-0000-0000000000b3', 'pedro@example.com',  '{"first_name":"Pedro","last_name":"Pendiente"}');

-- 1. Registro: perfil pendiente, rol corredor, sin escalada via metadata.
select is((select status::text from public.profiles where email = 'ada.test@example.com'), 'pending', 'registro queda pendiente');
select is((select r.key from public.profiles p join public.roles r on r.id = p.role_id where p.email = 'ada.test@example.com'), 'corredor', 'metadata no puede asignar rol');

-- Activar usuarios (backend de confianza).
update public.profiles set role_id = (select id from public.roles where key = 'superadmin'), status = 'active'
  where email = 'ada.test@example.com';
update public.profiles set status = 'active' where email in ('bruno@example.com', 'carla@example.com');
-- El superadmin de seed se desactiva para que Ada sea el unico superadmin activo.
update public.profiles set status = 'disabled' where email = 'admin@example.com';

-- Propiedades de prueba (backend de confianza).
insert into public.properties (id, owner_id, slug, title, operation, type, status, price, currency, commune_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1', 'casa-bruno-publica', 'Casa de Bruno publicada', 'venta', 'casa', 'publicada', 150000000, 'CLP', 13101),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b1', 'casa-bruno-borrador', 'Casa de Bruno borrador', 'venta', 'casa', 'borrador', 90000000, 'CLP', 13101),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000b2', 'depto-carla-publico', 'Depto de Carla publicado', 'arriendo', 'departamento', 'publicada', 12.5, 'UF', 13123);
insert into public.clients (id, owner_id, first_name, email) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1', 'Cliente', 'cliente@example.com');

-- 2. Anonimo: solo lo publicado; nada privado.
set local role anon;
select is((select count(*)::int from public.properties), 2 + (select props from _seed_pub), 'anon ve solo propiedades publicadas');
select throws_ok('select * from public.profiles', '42501', null, 'anon sin acceso a profiles');
select throws_ok('select address from public.properties', '42501', null, 'anon no lee la direccion exacta');
select throws_ok('select latitude, longitude from public.properties', '42501', null, 'anon no lee coordenadas');
select lives_ok('select features, attributes from public.properties', 'anon lee caracteristicas y datos adicionales');
select throws_ok('select * from public.clients', '42501', null, 'anon sin acceso a clients');
select throws_ok('select * from public.activity_log', '42501', null, 'anon sin acceso a actividad');
select is((select count(*)::int from public.public_brokers), 2 + (select brokers from _seed_pub), 'anon ve corredores con propiedades publicadas');
reset role;

-- 3. Corredor Bruno.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.properties where owner_id = '00000000-0000-0000-0000-0000000000b2' and status <> 'publicada'), 0, 'BOLA: no ve borradores ajenos');
select is((select count(*)::int from public.properties), 3 + (select props from _seed_pub), 've propias (2) + publicada ajena (1)');
select is((select count(*)::int from public.clients), 1, 've sus clientes');
select lives_ok($$update public.properties set title = 'Casa de Bruno renovada' where id = '10000000-0000-0000-0000-000000000002'$$, 'edita su propiedad');
select lives_ok($$update public.properties set title = 'hackeada por Bruno' where id = '10000000-0000-0000-0000-000000000003'$$, 'update ajeno no falla pero no afecta filas');
select throws_ok($$insert into public.properties (owner_id, slug, title, operation, type, price) values ('00000000-0000-0000-0000-0000000000b2', 'suplantacion', 'Propiedad suplantada', 'venta', 'casa', 1)$$, '42501', null, 'no crea propiedades a nombre de otro');
select throws_ok($$update public.profiles set status = 'active', role_id = (select id from public.roles where key = 'superadmin') where id = '00000000-0000-0000-0000-0000000000b1'$$, '42501', null, 'no se autoeleva de rol');
select is((select count(*)::int from public.profiles), 1, 'solo ve su propio perfil');
select throws_ok($$insert into public.activity_log (action, entity_type) values ('x', 'y')$$, '42501', null, 'no escribe en actividad');
select lives_ok($$update public.roles set name = 'Hack' where key = 'corredor'$$, 'update de roles no falla pero no afecta filas');
reset role;
select is((select name from public.roles where key = 'corredor'), 'Ejecutivo', 'rol intacto');
select is((select title from public.properties where id = '10000000-0000-0000-0000-000000000003'), 'Depto de Carla publicado', 'BOLA: propiedad ajena intacta');

-- 4. Usuario pendiente: sin permisos.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}', true);
select throws_ok($$insert into public.properties (owner_id, slug, title, operation, type, price) values ('00000000-0000-0000-0000-0000000000b3', 'pendiente-prop', 'Propiedad de pendiente', 'venta', 'casa', 1)$$, '42501', null, 'usuario pendiente no crea propiedades');
select is((select count(*)::int from public.profiles), 1, 'pendiente ve solo su perfil');
reset role;

-- 5. Permiso de publicar configurable por rol.
delete from public.role_permissions where permission_key = 'properties.publish'
  and role_id = (select id from public.roles where key = 'corredor');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$update public.properties set status = 'publicada' where id = '10000000-0000-0000-0000-000000000002'$$, '42501', null, 'sin permiso publish no publica');
reset role;

-- 6. Superadmin.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.properties), 3 + (select n from _seed_props), 'superadmin ve todas las propiedades');
select is((select count(*)::int from public.clients), 1 + (select n from _seed_clients), 'superadmin ve todos los clientes');
select is((select count(*)::int from public.profiles), (select n + 4 from _seed_profiles), 'superadmin ve todos los perfiles');
select lives_ok($$update public.profiles set status = 'disabled' where id = '00000000-0000-0000-0000-0000000000b2'$$, 'superadmin deshabilita usuario');
select throws_ok($$update public.profiles set status = 'disabled' where id = '00000000-0000-0000-0000-0000000000a1'$$, 'P0001', null, 'no se puede deshabilitar al ultimo superadmin');
select throws_ok($$delete from public.roles where key = 'superadmin'$$, 'P0001', null, 'rol de sistema no se elimina');
select throws_ok($$insert into public.role_permissions (role_id, permission_key) select id, 'users.read' from public.roles where key = 'superadmin'$$, 'P0001', null, 'superadmin no se edita');
reset role;

-- 6b. set_role_permissions: atomico y sujeto a roles.manage.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_role_permissions((select id from public.roles where key = 'corredor'), array['clients.manage_own','support.create'])$$, 'superadmin reemplaza permisos de un rol');
select is((select count(*)::int from public.role_permissions rp join public.roles r on r.id = rp.role_id where r.key = 'corredor'), 2, 'permisos reemplazados');
select throws_ok($$select public.set_role_permissions((select id from public.roles where key = 'corredor'), array['permiso.inexistente'])$$, '23503', null, 'clave de permiso inexistente falla');
select is((select count(*)::int from public.role_permissions rp join public.roles r on r.id = rp.role_id where r.key = 'corredor'), 2, 'fallo es atomico: permisos previos intactos');
select throws_ok($$select public.set_role_permissions((select id from public.roles where key = 'superadmin'), array['users.read'])$$, 'P0001', null, 'no se editan permisos de superadmin');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from (select public.set_role_permissions((select id from public.roles where key = 'corredor'), array[]::text[])) x), 1, 'corredor ejecuta la funcion pero RLS no borra nada');
reset role;
select is((select count(*)::int from public.role_permissions rp join public.roles r on r.id = rp.role_id where r.key = 'corredor'), 2, 'corredor no pudo vaciar permisos');

-- 6c. create_support_ticket: atomico y sujeto a RLS.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select lives_ok($$select public.create_support_ticket('Consulta de prueba', 'Mensaje inicial')$$, 'corredor crea ticket');
select is((select count(*)::int from public.support_messages), 1, 'ticket creado con su primer mensaje');
select throws_ok($$select public.create_support_ticket('ab', 'mensaje')$$, '23514', null, 'asunto demasiado corto falla');
select is((select count(*)::int from public.support_tickets), 1, 'fallo atomico: no queda ticket huerfano');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}', true);
select throws_ok($$select public.create_support_ticket('Pendiente intenta', 'mensaje')$$, '42501', null, 'usuario pendiente no crea tickets');
select is((select count(*)::int from public.support_tickets), 0, 'pendiente no ve tickets ajenos');
reset role;
select set_config('request.jwt.claims', '', true);

-- 7. Usuario deshabilitado pierde el acceso.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select is((select count(*)::int from public.properties where owner_id = '00000000-0000-0000-0000-0000000000b2'), 1, 'deshabilitado aun lee su propia fila');
select throws_ok($$insert into public.properties (owner_id, slug, title, operation, type, price) values ('00000000-0000-0000-0000-0000000000b2', 'deshab-prop', 'Propiedad deshabilitado', 'venta', 'casa', 1)$$, '42501', null, 'deshabilitado no crea propiedades');
reset role;

-- 8. Integridad.
select set_config('request.jwt.claims', '', true);
select throws_ok($$insert into public.properties (owner_id, slug, title, operation, type, price, currency) values ('00000000-0000-0000-0000-0000000000b1', 'clp-decimal', 'CLP con decimales', 'venta', 'casa', 100.5, 'CLP')$$, '23514', null, 'CLP no admite decimales');
select throws_ok($$insert into public.properties (owner_id, slug, title, operation, type, price, status) values ('00000000-0000-0000-0000-0000000000b1', 'sin-comuna', 'Publicada sin comuna', 'venta', 'casa', 1, 'publicada')$$, '23514', null, 'publicada exige comuna');

-- 9. Imagenes: orden, propiedad ajena y limite.
select set_config('request.jwt.claims', '', true);
-- La seccion 6b dejo al rol corredor sin permisos de propiedades: se restauran para esta seccion.
insert into public.role_permissions (role_id, permission_key)
  select id, 'properties.create' from public.roles where key = 'corredor'
  on conflict do nothing;
insert into public.property_images (id, property_id, storage_key, position) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-0000-0000-000000000002', 'properties/p2/i1', 0),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-0000-0000-000000000002', 'properties/p2/i2', 1),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-0000-0000-000000000002', 'properties/p2/i3', 2),
  ('30000000-0000-4000-8000-000000000009', '10000000-0000-0000-0000-000000000003', 'properties/p3/i9', 0);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select lives_ok($$select public.reorder_property_images('10000000-0000-0000-0000-000000000002', array['30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002']::uuid[])$$, 'dueno reordena sus imagenes');
select is((select id::text from public.property_images where property_id = '10000000-0000-0000-0000-000000000002' and position = 0), '30000000-0000-4000-8000-000000000003', 'la nueva portada queda en posicion 0');
select throws_ok($$select public.reorder_property_images('10000000-0000-0000-0000-000000000002', array['30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001']::uuid[])$$, 'P0001', null, 'lista incompleta se rechaza');
select throws_ok($$select public.reorder_property_images('10000000-0000-0000-0000-000000000002', array['30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001']::uuid[])$$, 'P0001', null, 'ids repetidos se rechazan');
select throws_ok($$select public.reorder_property_images('10000000-0000-0000-0000-000000000003', array['30000000-0000-4000-8000-000000000009']::uuid[])$$, '42501', null, 'BOLA: no reordena imagenes de otro corredor');
select throws_ok($$insert into public.property_images (property_id, storage_key, position) values ('10000000-0000-0000-0000-000000000003', 'properties/p3/hack', 5)$$, '42501', null, 'BOLA: no agrega imagenes a propiedad ajena');
select lives_ok($$delete from public.property_images where id = '30000000-0000-4000-8000-000000000009'$$, 'delete ajeno no falla pero no afecta filas');
reset role;
select is((select count(*)::int from public.property_images where id = '30000000-0000-4000-8000-000000000009'), 1, 'BOLA: imagen ajena intacta');

insert into public.property_images (property_id, storage_key, position)
  select '10000000-0000-0000-0000-000000000001', 'properties/p1/i' || g, g from generate_series(0, 29) g;
select throws_ok($$insert into public.property_images (property_id, storage_key, position) values ('10000000-0000-0000-0000-000000000001', 'properties/p1/extra', 30)$$, 'P0001', 'LIMIT_IMAGES', 'maximo 30 imagenes por propiedad (limite del plan)');

-- 10. Clientes y actividad.
select set_config('request.jwt.claims', '', true);
insert into public.clients (id, owner_id, first_name, email) values
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000b2', 'Cliente de Carla', 'carla-cliente@example.com');
insert into public.activity_log (actor_id, action, entity_type) values
  ('00000000-0000-0000-0000-0000000000b2', 'clients.insert', 'clients');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.clients where owner_id = '00000000-0000-0000-0000-0000000000b2'), 0, 'BOLA: no ve clientes de otro corredor');
select throws_ok($$insert into public.clients (owner_id, first_name, email) values ('00000000-0000-0000-0000-0000000000b2', 'Intruso', 'x@example.com')$$, '42501', null, 'no crea clientes a nombre de otro');
select throws_ok($$insert into public.clients (owner_id, first_name) values ('00000000-0000-0000-0000-0000000000b1', 'Sin contacto')$$, '23514', null, 'cliente exige correo o telefono');
select lives_ok($$update public.clients set deleted_at = now() where id = '20000000-0000-0000-0000-000000000001'$$, 'borrado logico de cliente propio');
select is((select count(*)::int from public.activity_log where action = 'clients.update' and entity_id = '20000000-0000-0000-0000-000000000001'), 1, 'el borrado logico queda en la actividad');
select is((select count(*)::int from public.activity_log where actor_id = '00000000-0000-0000-0000-0000000000b2'), 0, 'BOLA: no ve actividad de otros');
reset role;

-- 11. CMS.
select set_config('request.jwt.claims', '', true);
insert into public.cms_sections (page_key, section_key, content, is_published) values
  ('test', 'visible', '{"title":"Hola"}', true),
  ('test', 'oculta', '{"title":"Borrador"}', false);

set local role anon;
select is((select count(*)::int from public.cms_sections where page_key = 'test'), 1, 'anon ve solo secciones publicadas');
select throws_ok($$insert into public.cms_sections (page_key, section_key) values ('test', 'anon')$$, '42501', null, 'anon no escribe contenidos');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.cms_sections where page_key = 'test'), 1, 'corredor sin cms.manage no ve ocultas');
select throws_ok($$insert into public.cms_sections (page_key, section_key) values ('test', 'corredor')$$, '42501', null, 'corredor no escribe contenidos');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.cms_sections where page_key = 'test'), 2, 'superadmin ve tambien las ocultas');
select lives_ok($$insert into public.cms_sections (page_key, section_key, content) values ('test', 'admin', '{"a":"b"}') on conflict (page_key, section_key, locale) do update set content = excluded.content$$, 'superadmin guarda contenido');
select throws_ok($$insert into public.cms_sections (page_key, section_key, content) values ('test', 'malo', '[1,2]')$$, '23514', null, 'el contenido debe ser un objeto');
reset role;

-- 12. Formulario publico: inserta con service_role (clave de servicio), nunca con anon.
select set_config('request.jwt.claims', '', true);
set local role service_role;
select lives_ok($$insert into public.clients (owner_id, first_name, email, source, consent_at, consent_version) values ('00000000-0000-0000-0000-0000000000b1', 'Web con consentimiento', 'web1@example.com', 'web', now(), 'v-test')$$, 'service_role inserta cliente web con consentimiento');
select throws_ok($$insert into public.clients (owner_id, first_name, email, source) values ('00000000-0000-0000-0000-0000000000b1', 'Web sin consentimiento', 'web2@example.com', 'web')$$, '23514', null, 'un cliente web exige consentimiento');
reset role;
set local role anon;
select throws_ok($$insert into public.clients (owner_id, first_name, email, source, consent_at, consent_version) values ('00000000-0000-0000-0000-0000000000b1', 'Anon', 'anon@example.com', 'web', now(), 'v-test')$$, '42501', null, 'anon no inserta clientes directamente');
reset role;

-- 12b. Limite de envios del formulario publico.
set local role anon;
select throws_ok($$select public.register_contact_attempt('k-test', 2, interval '1 hour')$$, '42501', null, 'anon no registra intentos');
reset role;
set local role service_role;
select is(public.register_contact_attempt('k-test', 2, interval '1 hour'), true, 'primer intento permitido');
select is(public.register_contact_attempt('k-test', 2, interval '1 hour'), true, 'segundo intento permitido');
select is(public.register_contact_attempt('k-test', 2, interval '1 hour'), false, 'el tercero supera el limite');
select is(public.register_contact_attempt('otro', 2, interval '1 hour'), true, 'otro origen no se ve afectado');
reset role;

-- 13. Aceptacion de terminos en el registro.
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d1', 'terms-ok@example.com', '{"first_name":"T","last_name":"Ok","terms_version":"v-test"}'),
  ('00000000-0000-4000-8000-0000000000d2', 'terms-none@example.com', '{"first_name":"T","last_name":"None"}');
select is((select terms_version from public.profiles where email = 'terms-ok@example.com'), 'v-test', 'se guarda la version de terminos aceptada');
select ok((select terms_accepted_at is not null from public.profiles where email = 'terms-ok@example.com'), 'la fecha la pone la base de datos');
select ok((select terms_accepted_at is null from public.profiles where email = 'terms-none@example.com'), 'sin version no hay aceptacion registrada');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select lives_ok($$update public.profiles set first_name = 'Cambiado' where id = '00000000-0000-4000-8000-0000000000d1'$$, 'el usuario edita su nombre');
select throws_ok($$update public.profiles set terms_version = 'otra' where id = '00000000-0000-4000-8000-0000000000d1'$$, '42501', null, 'el usuario no puede alterar su aceptacion de terminos');
reset role;

-- Rol de administrador bloqueado: no baja de rol aunque quien lo cambie tenga permiso.
reset role;
-- Preparacion como postgres: sin sesion de usuario, para que el trigger de cambios de rol no aplique.
select set_config('request.jwt.claims', '', true);
update public.profiles set role_id = (select id from public.roles where key = 'superadmin'), status = 'active' where id = '00000000-0000-0000-0000-0000000000b1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$update public.profiles set role_id = (select id from public.roles where key = 'corredor') where id = '00000000-0000-0000-0000-0000000000b1'$$, '42501', 'ROLE_LOCKED', 'un administrador no baja de rol');
reset role;

select * from finish();
rollback;

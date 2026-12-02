-- Datos SINTETICOS solo para desarrollo local. Nunca se ejecuta en produccion.
-- Ubicaciones de ejemplo; el catalogo oficial completo se carga en una migracion aparte.
insert into public.regions (id, name) values (13, 'Region Metropolitana de Santiago')
on conflict do nothing;
insert into public.communes (id, region_id, name) values
  (13101, 13, 'Santiago'), (13123, 13, 'Providencia'), (13114, 13, 'Las Condes')
on conflict do nothing;
insert into public.regions (id, name) values (10, 'Region de Los Lagos')
on conflict do nothing;
insert into public.communes (id, region_id, name) values
  (10201, 10, 'Castro'), (10204, 10, 'Curaco de Vélez')
on conflict do nothing;

-- Superadministrador de DESARROLLO (solo local). En produccion se crea siguiendo
-- docs/runbooks/crear-superadmin.md; esta credencial no existe ni debe usarse alli.
do $$
declare
  v_id uuid := '00000000-0000-4000-8000-00000000ad01';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    'admin@example.com', extensions.crypt('admin-local-solo-desarrollo', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"first_name":"Ada","last_name":"Admin"}', now(), now(),
    '', '', '', ''
  ) on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, 'email',
          jsonb_build_object('sub', v_id::text, 'email', 'admin@example.com', 'email_verified', true),
          now(), now(), now())
  on conflict do nothing;

  update public.profiles
  set role_id = (select id from public.roles where key = 'superadmin'), status = 'active'
  where id = v_id;
end $$;

-- Corredores de DESARROLLO (solo local): uno activo y uno pendiente de aprobacion.
do $$
declare r record;
begin
  for r in select * from (values
    ('00000000-0000-4000-8000-00000000c001'::uuid, 'corredor@example.com',  'Carlos', 'Corredor'),
    ('00000000-0000-4000-8000-00000000c002'::uuid, 'pendiente@example.com', 'Paula',  'Pendiente')
  ) as v(id, email, fn, ln)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated',
      r.email, extensions.crypt('corredor-local-prueba-1', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('first_name', r.fn, 'last_name', r.ln), now(), now(), '', '', '', ''
    ) on conflict (id) do nothing;

    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), r.id, r.id::text, 'email',
            jsonb_build_object('sub', r.id::text, 'email', r.email, 'email_verified', true),
            now(), now(), now())
    on conflict do nothing;
  end loop;

  update public.profiles set status = 'active' where email = 'corredor@example.com';
end $$;

-- Propiedad publicada de DESARROLLO (sin imagenes) para probar la web publica y los E2E.
insert into public.properties (
  owner_id, slug, title, description, operation, type, status, price, currency,
  bedrooms, bathrooms, built_area_m2, commune_id, features
) values (
  '00000000-0000-4000-8000-00000000c001', 'casa-demo-seed', 'Casa de demostración en Providencia',
  'Propiedad de prueba para desarrollo. No es un aviso real.', 'venta', 'casa', 'publicada',
  180000000, 'CLP', 3, 2, 120, 13123,
  '{"agua": true, "electricidad": true, "jardin": true, "quincho": true, "cocina_equipada": true}'
) on conflict (slug) do nothing;

-- Mas propiedades sinteticas para que los filtros de la web tengan variedad en desarrollo.
insert into public.properties (
  owner_id, slug, title, description, operation, type, status, price, currency,
  bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, commune_id, features, attributes
) values
(
  '00000000-0000-4000-8000-00000000c001', 'campo-demo-seed',
  'Campo de demostración con frente de playa en Chiloé',
  'Propiedad de prueba para desarrollo. No es un aviso real.', 'venta', 'campo', 'publicada',
  540000000, 'CLP', null, null, null, null, 127500, 10204,
  '{"agua": true, "vista_al_mar": true, "frente_playa": true, "bosque_nativo": true}',
  '[{"label": "Frente de playa", "value": "250 metros"}, {"label": "Castro", "value": "30 minutos"}]'
),
(
  '00000000-0000-4000-8000-00000000c001', 'depto-demo-seed',
  'Departamento de demostración en Las Condes',
  'Propiedad de prueba para desarrollo. No es un aviso real.', 'arriendo', 'departamento', 'publicada',
  25, 'UF', 2, 2, 1, 85, null, 13114,
  '{"agua": true, "electricidad": true, "piscina": true, "ascensor": true, "conserjeria": true, "terraza": true}',
  '[]'
)
on conflict (slug) do nothing;

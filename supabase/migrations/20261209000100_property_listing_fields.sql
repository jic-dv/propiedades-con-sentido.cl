-- Ficha de propiedad ampliada.
--
-- * Nueva operacion "arriendo_administracion" con su porcentaje de administracion (privado del corredor).
-- * "Con exclusividad": se muestra en la web publica.
-- * Gastos comunes con moneda (CLP o UF): reemplazan a common_expenses_clp, que solo admitia pesos.
-- * El resto de los datos nuevos (ambientes, roles, sector, manzana, superficies extra, condicion, etc.)
--   va en `characteristics` (jsonb, ya existente). La web los lee en el servidor, no el rol anonimo.

alter type public.property_operation add value if not exists 'arriendo_administracion' after 'arriendo_temporal';

alter table public.properties
  add column exclusive boolean not null default false,
  add column admin_fee_pct numeric(5, 2)
    constraint admin_fee_pct_range check (admin_fee_pct is null or (admin_fee_pct >= 0 and admin_fee_pct <= 100)),
  add column common_expenses numeric(14, 2)
    constraint common_expenses_non_negative check (common_expenses is null or common_expenses >= 0),
  add column common_expenses_currency public.price_currency not null default 'CLP',
  add constraint common_expenses_clp_is_integer
    check (common_expenses_currency <> 'CLP' or common_expenses is null or common_expenses = trunc(common_expenses));

update public.properties set common_expenses = common_expenses_clp where common_expenses_clp is not null;

alter table public.properties drop column common_expenses_clp;

-- Hay mas datos en la ficha: se amplia el tope del jsonb de caracteristicas y amenidades.
alter table public.properties
  drop constraint characteristics_is_small_object,
  add constraint characteristics_is_small_object
    check (jsonb_typeof(characteristics) = 'object' and pg_column_size(characteristics) <= 8192),
  drop constraint features_is_small_object,
  add constraint features_is_small_object
    check (jsonb_typeof(features) = 'object' and pg_column_size(features) <= 8192);

-- La web publica muestra la exclusividad y los gastos comunes. El porcentaje de administracion no.
grant select (exclusive, common_expenses, common_expenses_currency) on public.properties to anon;

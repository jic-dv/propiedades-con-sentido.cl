-- Nuevos tipos de operacion e inmueble. Los valores nuevos se usan en la migracion siguiente
-- (un valor de enum agregado no se puede usar dentro de la misma transaccion).
alter type public.property_operation add value if not exists 'arriendo_temporal' after 'arriendo';
alter type public.property_type add value if not exists 'local_comercial' after 'local';
alter type public.property_type add value if not exists 'sepultura';
alter type public.property_type add value if not exists 'sitio';
alter type public.property_type add value if not exists 'agricola';

-- Primeros videos de "Testimonios" (Contenidos > Reseñas). Se editan o quitan desde el CRM; si la sección ya
-- tiene contenido guardado, no se toca.
insert into public.cms_sections (page_key, section_key, locale, content)
values (
  'resenas',
  'testimonios',
  'es',
  jsonb_build_object(
    'title', 'Testimonios',
    'intro', 'Personas que confiaron en nosotros cuentan su experiencia.',
    'v1_url', 'https://res.cloudinary.com/ehp26llz/video/upload/v1797093327/WhatsApp_Video_2026-12-12_at_12.34.10.mp4',
    'v2_url', 'https://res.cloudinary.com/ehp26llz/video/upload/v1797093332/1116.mp4'
  )
)
on conflict (page_key, section_key, locale) do nothing;

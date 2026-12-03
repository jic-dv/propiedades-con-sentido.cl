/**
 * Barra de acciones de un formulario pegada al borde inferior: el boton de enviar no se pierde al hacer scroll.
 * Dentro de un `Modal` se extiende hasta los bordes del dialogo (ver las variantes `data-sticky` del Modal).
 */
export default function StickyActions({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-sticky
      className={`border-line sticky bottom-0 z-10 -mx-1 border-t bg-white/95 px-1 py-3 backdrop-blur ${className}`}
    >
      {children}
    </div>
  );
}

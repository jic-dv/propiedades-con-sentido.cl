import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  // Los videos del CRM se guardan en public/ pero solo se entregan por /panel/tutoriales/video/[id], que
  // comprueba el rol. Sin esto cualquiera con la direccion del archivo podria verlos.
  if (request.nextUrl.pathname.startsWith("/videos/crm")) {
    return new NextResponse(null, { status: 404 });
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};

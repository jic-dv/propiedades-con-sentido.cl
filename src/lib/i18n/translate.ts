// Traduccion por frase: el texto en español ES la clave. Sin traduccion (o en español) se devuelve el
// mismo texto, asi un texto nuevo nunca se rompe: solo queda sin traducir hasta que se agregue. Los
// textos editables del CMS usan el mismo mecanismo: si el administrador cambia un texto, se muestra
// su version en español en vez de una traduccion desfasada.

export type Messages = Readonly<Record<string, string>>;
export type Vars = Readonly<Record<string, string | number>>;
export type T = (text: string, vars?: Vars) => string;

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function createT(messages: Messages | undefined): T {
  return (text, vars) => interpolate(messages?.[text] ?? text, vars);
}

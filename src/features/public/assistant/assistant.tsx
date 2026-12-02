import { getSection } from "../queries";
import ChatWidget from "./chat-widget";
import type { Faq } from "./match";

/** Lee las preguntas frecuentes del CMS y monta el asistente flotante. */
export default async function Assistant() {
  const faq = await getSection("asistente", "faq");
  if (!faq.visible) return null;
  const c = faq.content;
  const faqs: Faq[] = [1, 2, 3, 4, 5, 6]
    .map((n) => ({
      question: c[`q${n}`] ?? "",
      answer: c[`a${n}`] ?? "",
      keywords: c[`k${n}`] ?? "",
      href: c[`l${n}`] ?? "",
    }))
    .filter((f) => f.question && f.answer);
  return <ChatWidget greeting={c.greeting ?? ""} fallback={c.fallback ?? ""} faqs={faqs} />;
}

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import JsonLd from "./json-ld";

describe("JsonLd", () => {
  it("escapa < para que el contenido no cierre el script", () => {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name: "</script><b>x" } }));
    expect(html).not.toContain("</script><b>");
    expect(html).toContain("\\u003c/script>");
  });
});

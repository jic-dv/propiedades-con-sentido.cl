import { parseVideoUrl } from "./video";

const CLOUD = "https://res.cloudinary.com/demo/video/upload";

describe("parseVideoUrl", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?t=3", "youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://vimeo.com/76979871", "player.vimeo.com/video/76979871"],
    ["https://drive.google.com/file/d/1AbCdEfGhIj/view", "/file/d/1AbCdEfGhIj/preview"],
    ["https://www.loom.com/share/abc123def456", "loom.com/embed/abc123def456"],
    ["https://dai.ly/x7tgad0", "dailymotion.com/embed/video/x7tgad0"],
    [
      "https://www.tiktok.com/@u/video/7106594312292453675",
      "tiktok.com/embed/v2/7106594312292453675",
    ],
    ["https://www.instagram.com/reel/CxYz12345/", "instagram.com/reel/CxYz12345/embed"],
    ["https://example.com/a/video.webm", "example.com/a/video.webm"],
  ])("reconoce %s", (url, expected) => {
    expect(parseVideoUrl(url)?.src).toContain(expected);
  });

  it("entrega los de Cloudinary en H.264 y con portada", () => {
    expect(parseVideoUrl(`${CLOUD}/v1797093332/1116.mp4`)).toEqual({
      kind: "file",
      provider: "Cloudinary",
      src: `${CLOUD}/f_mp4,vc_h264,q_auto,c_limit,w_1280/v1797093332/1116.mp4`,
      poster: `${CLOUD}/so_1,c_limit,w_1280,q_auto/v1797093332/1116.jpg`,
    });
  });

  it("el reproductor incrustado de Cloudinary se reproduce como archivo, sin su logo", () => {
    expect(
      parseVideoUrl("https://player.cloudinary.com/embed/?cloud_name=demo&public_id=Video_01-a"),
    ).toEqual({
      kind: "file",
      provider: "Cloudinary",
      src: `${CLOUD}/f_mp4,vc_h264,q_auto,c_limit,w_1280/Video_01-a.mp4`,
      poster: `${CLOUD}/so_1,c_limit,w_1280,q_auto/Video_01-a.jpg`,
    });
  });

  it.each([
    "",
    "hola",
    "http://youtu.be/dQw4w9WgXcQ",
    "javascript:alert(1)",
    "https://youtube.com/@canal",
    "https://example.com/pagina",
    "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
  ])("rechaza %p", (url) => {
    expect(parseVideoUrl(url)).toBeNull();
  });
});

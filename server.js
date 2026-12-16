// Vista previa local: PORT=5212 node server.js
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = process.env.PORT || 5212;
const TIPOS = { ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp", ".ics": "text/calendar; charset=utf-8", ".mp3": "audio/mpeg", ".m4a": "audio/mp4" };
const PUBLICO = /^(index\.html|styles\.css|script\.js|[\w-]+\.ics|assets\/[\w.-]+)$/;
http.createServer((req, res) => {
  const ip = req.socket.remoteAddress.replace("::ffff:", ""); // anota quién entra, para diagnosticar el celular
  if (ip !== "127.0.0.1") res.on("close", () => console.log(new Date().toLocaleTimeString("es-AR"), ip, res.statusCode, res.writableFinished ? "ok" : "CORTADO", req.url.split("?")[0], req.url === "/" ? req.headers["user-agent"] : ""));
  let p;
  try { p = decodeURIComponent(req.url.split("?")[0]).slice(1) || "index.html"; } catch { p = ""; }
  if (!PUBLICO.test(p)) return res.writeHead(404).end("No encontrado");
  fs.readFile(path.join(__dirname, p), (err, data) => {
    if (err) return res.writeHead(404).end("No encontrado");
    const h = { "Content-Type": TIPOS[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-cache", "Accept-Ranges": "bytes" };
    const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""); // iPhone pide el audio por partes
    if (r && +r[1] < data.length) {
      const fin = r[2] ? Math.min(+r[2], data.length - 1) : data.length - 1;
      res.writeHead(206, { ...h, "Content-Range": `bytes ${r[1]}-${fin}/${data.length}` });
      return res.end(data.subarray(+r[1], fin + 1));
    }
    res.writeHead(200, h).end(data);
  });
}).listen(PORT, "0.0.0.0", () => console.log("Puerto " + PORT));

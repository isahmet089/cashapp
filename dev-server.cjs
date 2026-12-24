// Local testing only. Production uses Nginx.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const assets = new Map([
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/payment.js", ["payment.js", "text/javascript; charset=utf-8"]],
  ["/link-builder.js", ["link-builder.js", "text/javascript; charset=utf-8"]],
  ["/link-olustur", ["link-builder.html", "text/html; charset=utf-8"]]
]);
const page = ["index.html", "text/html; charset=utf-8"];
const server = http.createServer((request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const pathname = (request.url || "/").split("?")[0];
  const [file, type] = assets.get(pathname) || page;
  fs.readFile(path.join(__dirname, file), (error, content) => {
    if (error) {
      response.writeHead(500).end();
      return;
    }
    response.writeHead(200, { "Content-Type": type });
    response.end(request.method === "HEAD" ? undefined : content);
  });
});

server.on("error", error => {
  console.error("Yerel sunucu başlatılamadı:", error.message);
  process.exitCode = 1;
});
server.listen(3000, "127.0.0.1", () => {
  console.log("Yerel test: http://localhost:3000/ahmet-yilmaz/TR330006100519786457841326");
});

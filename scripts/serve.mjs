import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import premium from "../api/premium.js";
const root = path.resolve("dist");
const types = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
http
  .createServer((req, res) => {
    if (
      new URL(req.url, "http://localhost").pathname.replace(/\/$/, "") ===
      "/api/premium"
    ) {
      premium(req, res);
      return;
    }
    let name;
    try {
      name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    const aliases = {
      "/tool/": "/",
      "/tool": "/",
      "/what-can-i-cook/": "/",
      "/what-can-i-cook": "/",
    };
    if (aliases[name] || name.startsWith("/easy-adhd-meals/")) {
      res
        .writeHead(301, {
          Location:
            aliases[name] ||
            name
              .replace("/easy-adhd-meals/", "/25-easy-adhd-meals/")
              .replace(/\/?$/, "/"),
        })
        .end();
      return;
    }
    let file = path.resolve(root, "." + name);
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, "index.html");
    let status = 200;
    if (!fs.existsSync(file)) {
      file = path.join(root, "404.html");
      status = 404;
    }
    res.writeHead(status, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(4173, "0.0.0.0", () =>
    console.log("Static preview http://localhost:4173"),
  );

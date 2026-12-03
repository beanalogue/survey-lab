import * as esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";

const root = path.dirname(new URL(import.meta.url).pathname);
const dist = path.join(root, "dist");
const version = new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Date.now().toString(36).slice(-4);
const DEPLOYED_BACKEND =
  "https://script.google.com/macros/s/AKfycbxFub9Jxh9MvepmtlJLhwGXwn3oFy1sb_pUGHF-CNxS_WKzEVuwzGqQ_mZYwZ9A8FLwFg/exec";
const backend = process.env.BACKEND_URL || process.env.BACKEND || DEPLOYED_BACKEND;

await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, "src/main.jsx")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2019"],
  outfile: path.join(dist, "app.js"),
  loader: { ".png": "dataurl", ".svg": "dataurl", ".woff2": "dataurl" },
  define: {
    "process.env.NODE_ENV": '"production"',
    __BACKEND_URL__: JSON.stringify(backend),
  },
  legalComments: "none",
  logLevel: "info",
});

for (const f of ["index.html", "manifest.webmanifest"]) {
  let html = await fs.readFile(path.join(root, "public", f), "utf8");
  if (f === "index.html") html = html.replaceAll("__VERSION__", version);
  await fs.writeFile(path.join(dist, f), html);
}

for (const f of ["favicon.ico", "icon-180.png", "icon-192.png", "icon-512.png", "logo.png"]) {
  try {
    await fs.copyFile(path.join(root, "public", f), path.join(dist, f));
  } catch (e) {}
}

// 로컬 정적 서버에서 바로 열어 볼 수 있게 하는 안내 파일
await fs.writeFile(
  path.join(dist, "README.txt"),
  `S&R Lab 설문 · eCRF 포털 정적 빌드\n백엔드: ${backend || "(미설정)"}\n빌드: ${new Date().toISOString()}\n`
);

console.log("built dist/ · backend:", backend || "(none)");

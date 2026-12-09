import { cpSync, existsSync, rmSync } from "node:fs";
if (!existsSync("out/index.html") || !existsSync("out/404.html")) throw new Error("Run npm run build first");
rmSync("dist-domain", {recursive:true,force:true});
cpSync("out", "dist-domain", {recursive:true});
console.log("Prepared dist-domain/ (static site only, no PHP or .htaccess overwrite).");

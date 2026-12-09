import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
const root = resolve(process.env.PREVIEW_DIR || "out");
const port = Number(process.env.PORT || 3000);
const isFile = path => {try{return statSync(path).isFile();}catch{return false;}};
if(!isFile(resolve(root,"index.html"))) throw new Error("Run npm run build first");
const types = {".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json", ".xml":"application/xml", ".txt":"text/plain; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".ico":"image/x-icon", ".woff2":"font/woff2", ".woff":"font/woff", ".ttf":"font/ttf"};
createServer((req,res)=>{
  let url, pathname;
  try {url=new URL(req.url,"http://localhost");pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end();return;}
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405).end();return;}
  if(pathname.includes("\0") || pathname.split("/").some(s=>s.startsWith("."))){res.writeHead(403).end();return;}
  const target=resolve(root,"."+pathname);
  if(target!==root&&!target.startsWith(root+sep)){res.writeHead(403).end();return;}
  let file=target;
  if(!isFile(file)&&isFile(resolve(target,"index.html"))){
    if(!pathname.endsWith("/")){res.writeHead(308,{Location:pathname+"/"+url.search}).end();return;}
    file=resolve(target,"index.html");
  }
  const status=isFile(file)?200:404;
  if(status===404) file=resolve(root,"404.html");
  if(!isFile(file)){res.writeHead(404).end("Not found");return;}
  res.writeHead(status,{"Content-Type":types[extname(file)]||"application/octet-stream","Content-Length":statSync(file).size});
  if(req.method==="HEAD")res.end();else createReadStream(file).pipe(res);
}).listen(port,"127.0.0.1",()=>console.log(`Preview http://localhost:${port}`));

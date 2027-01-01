// Only the Render service runs this file. GitHub Pages has no credentials.
import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const repository = 'https://api.github.com/repos/mape-yt/MyWeb/contents/content.json';
const digest = value => createHash('sha256').update(value).digest();
const types = {html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const limit = 480000;

export function createEditor({origin, password, token, request = fetch}) {
  if (!password || password.length < 10) throw Error('Set EDITOR_PASSWORD (10+ characters) in Render.');
  if (!token) throw Error('Set MYWEB_TOKEN in Render.');
  const secure = origin.startsWith('https://');
  const host = new URL(origin).host;
  if (!secure && new URL(origin).hostname !== '127.0.0.1') throw Error('HTTPS required');
  const cookie = secure ? '__Host-myweb' : 'myweb';
  const sessions = new Map();
  let attempts = [];
  async function github(method, data) {
    const response = await request(repository + (method==='GET'?'?ref=main':''), {
      method, redirect:'error', signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:data && JSON.stringify(data)
    });
    if (!response.ok) throw Error(String(response.status));
    return response.json();
  }
  return createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Robots-Tag','noindex');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    const reply = (status,data={})=>{
      res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify(data));
    };
    try {
      const path = req.url.split('?')[0];
      if (path==='/health') {
        // Only the public readiness check is readable from the portfolio.
        res.setHeader('Access-Control-Allow-Origin','https://mape-yt.github.io');
        return reply(200,{ready:true});
      }
      if (req.headers.host!==host) return reply(403);
      const id = (req.headers.cookie || '').split('; ').find(c=>c.startsWith(cookie+'='))?.split('=')[1];
      const now = Date.now();
      for (const [key,expiry] of sessions) if (expiry<=now) sessions.delete(key);
      const setCookie = (value,age)=>res.setHeader('Set-Cookie',cookie+'='+value+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+age+(secure?'; Secure':''));
      if (req.method==='POST') {
        if (req.headers.origin!==origin || req.headers['content-type']!=='application/json') return reply(403);
        if (path!=='/api/login' && !sessions.has(id)) return reply(401);
        let raw='';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          raw+=chunk;
          if (raw.length>limit) return reply(413);
        }
        let input;
        try { input=JSON.parse(raw); } catch { return reply(400); }
        if (path==='/api/login') {
          attempts=attempts.filter(t=>now-t<60000);
          if (attempts.length>=6) return reply(429);
          if (typeof input?.password!=='string' || !timingSafeEqual(digest(input.password),digest(password))) {
            attempts.push(now);
            return reply(401);
          }
          const key=randomBytes(32).toString('hex');
          sessions.delete(id);
          sessions.set(key,now+1800000);
          setCookie(key,1800);
          return reply(200);
        }
        if (path==='/api/logout') {
          sessions.delete(id);
          setCookie('',0);
          return reply(200);
        }
        if (path==='/api/publish') {
          const {sha,texts}=input || {};
          if (!/^[0-9a-f]{40}$/.test(sha) || !texts || Array.isArray(texts) || typeof texts!=='object') return reply(400);
          for(const [key,value] of Object.entries(texts)) {
            if(!/^(shared|[a-z/-]+\.html)\|.+$/u.test(key) || typeof value!=='string' || !value.trim() || value.length>12000) return reply(400);
            if(key.endsWith('|sylim.cs@gmail.com') && !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value)) return reply(400);
          }
          const bytes=Buffer.from(JSON.stringify({editor:origin,texts},null,2)+'\n');
          if(bytes.length>limit) return reply(413);
          const result=await github('PUT',{branch:'main',message:'Update portfolio text from Dev mode',sha,content:bytes.toString('base64')});
          return reply(200,{sha:result.content.sha});
        }
        return reply(404);
      }
      if (req.method!=='GET') return reply(405);
      if (path==='/api/content') {
        if (!sessions.has(id)) return reply(401);
        const file=await github('GET');
        const data=JSON.parse(Buffer.from(file.content,'base64').toString());
        return reply(200,{...data,sha:file.sha});
      }
      if(path!=='/' && !/^\/(?:[a-z-]+\.html|(?:interests|projects)\/[a-z-]+\.html|(?:css\/(?:sections\/)?|js\/)?[a-z-]+\.(?:js|css)|mark\.svg)$/.test(path)) return reply(404);
      const file=path==='/'?'index.html':path.slice(1);
      let body=await readFile(new URL(file,import.meta.url),'utf8');
      const ext=file.split('.').pop();
      if (ext==='html') body=body.replace('</head>','<script defer src="/js/editor.js"></script></head>');
      res.writeHead(200,{'Content-Type':types[ext]+'; charset=utf-8'});
      res.end(body);
    } catch (err) {
      reply(err.code==='ENOENT'?404:err.message==='409'?409:502);
    }
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT || 8080);
  const origin=process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:'+port;
  createEditor({origin,password:process.env.EDITOR_PASSWORD,token:process.env.MYWEB_TOKEN})
    .listen(port,process.env.RENDER?'0.0.0.0':'127.0.0.1');
}

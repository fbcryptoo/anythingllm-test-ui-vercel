// Vercel Node Function proxy for AnythingLLM.

const ALLOW = [
  /^\/v1\/auth$/,
  /^\/v1\/workspaces(\/.*)?$/,
  /^\/v1\/workspace(\/.*)?$/,
  /^\/v1\/document(\/.*)?$/,
  /^\/v1\/documents(\/.*)?$/,
  /^\/v1\/embed(\/.*)?$/,
  /^\/v1\/chat(\/.*)?$/
];

function isAllowed(p){return ALLOW.some(rx=>rx.test(p));}

export default async function handler(req, res){
  try{
    const base = process.env.ANYTHINGLLM_BASE_URL;
    const key  = process.env.ANYTHINGLLM_API_KEY;
    if(!base||!key){ res.status(500).json({error:"Missing ANYTHINGLLM_BASE_URL or ANYTHINGLLM_API_KEY"}); return; }

    const fullUrl = new URL(req.url, "http://localhost");
    const m = fullUrl.pathname.match(/\/api\/anythingllm\/(.*)$/);
    const sub = "/" + (m?.[1] || "");
    if(!isAllowed(sub)){ res.status(403).json({error:"Forbidden path"}); return; }

    const upstream = new URL("/api"+sub, base); upstream.search = fullUrl.search;

    const headers = new Headers();
    for(const [k,v] of Object.entries(req.headers)){
      if(k.toLowerCase()==="host") continue;
      if(Array.isArray(v)) headers.set(k, v.join(", "));
      else if(v!==undefined) headers.set(k, v);
    }
    headers.set("authorization", key);

    const method = req.method || "GET";
    const hasBody = !(method==="GET" || method==="HEAD");
    const upstreamRes = await fetch(upstream, { method, headers, body: hasBody? req : undefined, redirect:"manual" });

    res.status(upstreamRes.status);
    upstreamRes.headers.forEach((val,key)=>{ if(["transfer-encoding","content-encoding"].includes(key.toLowerCase())) return; res.setHeader(key,val); });
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    res.send(buf);
  }catch(e){ res.status(500).json({error: e?.message || String(e)}); }
}

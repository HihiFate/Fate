import http from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT || 8787);
const host = '127.0.0.1:' + port;
const assets = new Map(Object.entries({
  'index.html':'text/html', 'app.js':'text/javascript', 'style.css':'text/css',
  'manifest.webmanifest':'application/manifest+json', 'icon.png':'image/png'
}));
let busy = false;

http.createServer(async (req, res) => {
  const json = (status, data) => {
    res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  if (req.headers.host !== host) return json(403, {error:'Adresse locale requise.'});
  if (req.method === 'GET') {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (!assets.has(name)) return json(404, {error:'Introuvable.'});
    try {
      const file = await readFile(new URL(name, import.meta.url));
      res.writeHead(200, {'Content-Type':assets.get(name), 'X-Content-Type-Options':'nosniff'});
      res.end(file);
    } catch { json(404, {error:'Fichier indisponible.'}); }
    return;
  }
  if (req.url !== '/api/fae' || req.method !== 'POST') return json(404, {error:'Introuvable.'});
  if (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')
    return json(403, {error:'Requête refusée.'});
  if (!process.env.OPENAI_API_KEY) return json(503, {error:'Configure OPENAI_API_KEY et relance le serveur pour activer Fae.'});
  let body = '';
  try {
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 65536) return json(413, {error:'Question trop longue.'});
    }
    body = JSON.parse(body);
  } catch { return json(400, {error:'Question invalide.'}); }
  const validText = (value, limit) => typeof value === 'string' && value.trim() && value.length <= limit;
  if (!validText(body?.question,1600) || !Array.isArray(body.history) || body.history.length > 2 ||
      !body.history.every(turn => validText(turn?.question,1600) && validText(turn?.answer,3200)))
    return json(400, {error:'Question ou contexte invalide.'});
  if (busy) return json(429, {error:'Une réponse est déjà en cours.'});
  busy = true;
  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method:'POST', signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type':'application/json'},
      body:JSON.stringify({
        model:process.env.OPENAI_MODEL || 'gpt-4.1-mini', store:false, max_output_tokens:500,
        instructions:'Tu es Fae, un compagnon de carnet personnel. Réponds dans la langue de la personne, avec chaleur et concision. Aide sur les repas, les exercices, le sommeil, la récupération et le bien-être. Utilise seulement le contexte fourni. Pour la santé, donne des informations générales, sans diagnostic, prescription ni modification de traitement. Si une situation paraît urgente, conseille une aide médicale urgente. Évite les régimes extrêmes et les conseils qui encouragent les troubles alimentaires.',
        input:[...body.history.flatMap(turn => [
          {role:'user',content:turn.question}, {role:'assistant',content:turn.answer}
        ]), {role:'user',content:body.question}]
      })
    });
    if (!upstream.ok) throw new Error();
    const data = await upstream.json();
    const output = data.output.flatMap(item => item.content || []).find(item => item.type === 'output_text');
    if (!output?.text?.trim()) throw new Error();
    json(200, {answer:output.text});
  } catch { json(502, {error:'Fae est indisponible. Vérifie la clé, le modèle et le quota API, puis réessaie.'}); }
  finally { busy = false; }
}).listen(port, '127.0.0.1', () => console.log('Fate : http://' + host));

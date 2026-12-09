import http from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT || 8787);
const host = '127.0.0.1:' + port;
const assets = new Map(Object.entries({
  'index.html':'text/html', 'app.js':'text/javascript', 'style.css':'text/css',
  'manifest.webmanifest':'application/manifest+json', 'icon.png':'image/png'
}));
const exercises = ['Squat','Développé couché','Rowing haltère','Pompes','Soulevé de terre','Développé épaules','Fentes','Gainage'];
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
  if (req.url !== '/api/coach' || req.method !== 'POST') return json(404, {error:'Introuvable.'});
  if (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')
    return json(403, {error:'Requête refusée.'});
  if (!process.env.OPENAI_API_KEY) return json(503, {error:'Configure OPENAI_API_KEY et relance le serveur pour activer le coach.'});
  let body = '';
  try {
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) return json(413, {error:'Question trop longue.'});
    }
    body = JSON.parse(body);
  } catch { return json(400, {error:'Question invalide.'}); }
  if (!exercises.includes(body?.exercise) || typeof body.question !== 'string' || !body.question.trim() || body.question.length > 600)
    return json(400, {error:'Question ou exercice invalide.'});
  if (busy) return json(429, {error:'Une réponse est déjà en cours.'});
  busy = true;
  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method:'POST', signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type':'application/json'},
      body:JSON.stringify({
        model:process.env.OPENAI_MODEL || 'gpt-4.1-mini', store:false, max_output_tokens:500,
        instructions:'Réponds en français, brièvement, aux questions de musculation générale. Ne pose aucun diagnostic. En cas de douleur, recommande de suspendre le mouvement et de consulter un professionnel. Propose un remplacement seulement si pertinent, sinon exercise vaut null.',
        input:JSON.stringify({exercise:body.exercise, question:body.question}),
        text:{format:{type:'json_schema',name:'coach',strict:true,schema:{
          type:'object',additionalProperties:false,required:['answer','exercise'],
          properties:{answer:{type:'string'},exercise:{enum:[...exercises,null],type:['string','null']}}
        }}}
      })
    });
    if (!upstream.ok) throw new Error();
    const data = await upstream.json();
    const output = data.output.flatMap(item => item.content || []).find(item => item.type === 'output_text');
    const result = JSON.parse(output.text);
    if (typeof result.answer !== 'string') throw new Error();
    json(200, {answer:result.answer, exercise:result.exercise});
  } catch { json(502, {error:'Le coach est indisponible. Vérifie la clé, le modèle et le quota API, puis réessaie.'}); }
  finally { busy = false; }
}).listen(port, '127.0.0.1', () => console.log('Fate : http://' + host));

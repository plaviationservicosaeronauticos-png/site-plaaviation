// Contador de visitas do site (dado INTERNO da P.L.A Aviation; não aparece no site).
// O site manda um aviso a cada página aberta (POST /api/visitas). Não grava IP, nome nem cookie:
// o visitante único do dia é contado por um código embaralhado (IP + navegador + data + segredo),
// guardado num contador aproximado (HyperLogLog) do Redis. Robôs de busca são ignorados.
//
// Variáveis de ambiente (colocadas pelo Pedro na Vercel; nunca no código):
//   KV_REST_API_URL / KV_REST_API_TOKEN   banco Redis (Upstash, pelo Marketplace da Vercel)
//     (também aceita UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
//   VISITAS_CHAVE   chave para LER o relatório (cabeçalho x-visitas-key). Sem ela, ninguém lê.
//
// Rotas:
//   POST /api/visitas  {p: "/caminho", r: "referência"}  → conta a visita (sempre responde 204)
//   GET  /api/visitas?dias=7  (cabeçalho x-visitas-key)  → números por dia, páginas e origens
import crypto from 'node:crypto';

const env = (k, d = '') => process.env[k] ?? d;
const URL_KV = () => env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
const TOKEN_KV = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
const ROBO = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse|vercel|monitor|curl|python|axios|node-fetch/i;
const json = (obj, status = 200) => new Response(JSON.stringify(obj, null, 2), {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
const vazio = () => new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}});

// Data de Brasília (AAAA-MM-DD)
const hoje = (d = new Date()) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10);

async function redis(comandos) {
  const r = await fetch(`${URL_KV()}/pipeline`, {
    method: 'POST',
    headers: {Authorization: `Bearer ${TOKEN_KV()}`, 'Content-Type': 'application/json'},
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  return (await r.json()).map((x) => x.result);
}

function origem(ref, host) {
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    if (!h || h === host.replace(/^www\./, '')) return '';
    if (/instagram/.test(h)) return 'Instagram';
    if (/facebook|fb\./.test(h)) return 'Facebook';
    if (/google/.test(h)) return 'Google';
    if (/whatsapp|wa\.me/.test(h)) return 'WhatsApp';
    return h;
  } catch { return 'Direto'; }
}

export async function POST(request) {
  try {
    if (!URL_KV() || !TOKEN_KV()) return vazio();
    const ua = request.headers.get('user-agent') || '';
    if (!ua || ROBO.test(ua)) return vazio();
    const corpo = await request.json().catch(() => ({}));
    const pagina = String(corpo.p || '/').slice(0, 80).replace(/[^\w\-/]/g, '') || '/';
    const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const dia = hoje();
    const id = crypto.createHash('sha256').update(`${ip}|${ua}|${dia}|${env('VISITAS_CHAVE', 'pla')}`).digest('hex').slice(0, 24);
    const fonte = corpo.n ? (origem(String(corpo.r || ''), new URL(request.url).hostname) || 'Direto') : '';
    const ttl = 400 * 86400; // guarda ~13 meses
    const cmds = [
      ['PFADD', `vis:u:${dia}`, id], ['EXPIRE', `vis:u:${dia}`, ttl],
      ['INCR', `vis:pv:${dia}`], ['EXPIRE', `vis:pv:${dia}`, ttl],
      ['HINCRBY', `vis:pg:${dia}`, pagina, 1], ['EXPIRE', `vis:pg:${dia}`, ttl],
    ];
    if (fonte) cmds.push(['HINCRBY', `vis:or:${dia}`, fonte, 1], ['EXPIRE', `vis:or:${dia}`, ttl]);
    await redis(cmds);
  } catch (e) { console.warn('visitas:', e.message); }
  return vazio();
}

export async function GET(request) {
  const chave = env('VISITAS_CHAVE');
  const enviada = request.headers.get('x-visitas-key') || '';
  const ok = chave && enviada.length === chave.length && crypto.timingSafeEqual(Buffer.from(enviada), Buffer.from(chave));
  if (!ok) return json({erro: 'não autorizado'}, 401);
  if (!URL_KV() || !TOKEN_KV()) return json({erro: 'banco Redis não configurado'}, 503);

  const dias = Math.min(90, Math.max(1, Number(new URL(request.url).searchParams.get('dias')) || 7));
  const lista = Array.from({length: dias}, (_, i) => hoje(new Date(Date.now() - i * 86400e3)));
  const res = await redis(lista.flatMap((d) => [
    ['PFCOUNT', `vis:u:${d}`], ['GET', `vis:pv:${d}`], ['HGETALL', `vis:pg:${d}`], ['HGETALL', `vis:or:${d}`],
  ]));
  const par = (arr) => Object.fromEntries((arr || []).reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(Number(v)) : a.push([v]), a), []));
  const porDia = lista.map((d, i) => ({
    dia: d,
    visitantes: Number(res[i * 4] || 0),
    paginas_vistas: Number(res[i * 4 + 1] || 0),
    paginas: par(res[i * 4 + 2]),
    origens: par(res[i * 4 + 3]),
  }));
  return json({dias: porDia});
}

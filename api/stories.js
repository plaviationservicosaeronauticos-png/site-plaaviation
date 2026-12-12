// Robô de stories diários do Instagram da P.L.A Aviation (@p.l.a.aviation).
// Todo dia publica 2 lotes de 5 stories (cron da Vercel: 07:00 e 12:30 de Brasília), em rodízio,
// a partir da MESMA lista usada no Status do WhatsApp (Rodizio_Status_WhatsApp.txt no Google Drive).
// O lote 2 são as 5 aeronaves seguintes às do lote 1; o dia seguinte continua de onde o lote 2 parou.
//
// Arquivo separado do agente do Direct (api/instagram.js) de propósito: um não mexe no outro.
//
// Variáveis de ambiente (colocadas pelo Pedro na Vercel; nunca no código):
//   META_PAGE_TOKEN   token da Página (precisa de instagram_content_publish)
//   META_APP_SECRET   chave do app pla.app (usada só para ler a validade do token)
//   CRON_SECRET       segredo que a Vercel manda no cron; sem ele, nada é publicado de verdade
//   STORIES_ATIVO     "1" publica de verdade; qualquer outro valor = só simula (padrão)
//   STORIES_LISTA_ID  (opcional) ID do arquivo da lista no Drive
//   STORIES_POR_DIA   (opcional) stories POR LOTE, padrão 5 (são 2 lotes por dia)
//
// Rotas:
//   GET /api/stories              → cron (publica se STORIES_ATIVO=1 e o segredo bater; senão simula)
//   GET /api/stories?lote=1|2     → cron (lote 1 = 07:00, lote 2 = 12:30); sem lote, decide pela hora de Brasília
//   GET /api/stories?simular=1    → mostra os 2 lotes do dia, sem publicar
//   GET /api/stories?dia=2026-12-20&simular=1 → simula outro dia
//   GET /api/stories?status=1     → validade do acesso à Meta (para avisar antes de vencer)
//   GET /api/stories?img=<ID>     → serve a imagem do card (só IDs que estão na lista)

export const config = { maxDuration: 60 };

const GRAPH = 'https://graph.facebook.com/v25.0';
const IG_ID = '17841465942345074';
const APP_ID = '974737002032120';
const INICIO = '2026-12-07';
const SITE = 'https://www.plaaviation.com.br';
const env = (k, d = '') => process.env[k] ?? d;
const LISTA_ID = () => env('STORIES_LISTA_ID', '1Q7OIOuQL5DtOqAQ7-LtErgzcWCNMxSAe');
const POR_DIA = () => Math.max(1, Number(env('STORIES_POR_DIA', '5')) || 5);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (obj, status = 200) => new Response(JSON.stringify(obj, null, 2), {status, headers: {'Content-Type': 'application/json; charset=utf-8'}});
const driveUrl = (id) => `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download`;

// ---------- lista de rodízio ----------
async function lerLista() {
  const r = await fetch(driveUrl(LISTA_ID()), {cache: 'no-store'});
  const texto = await r.text();
  if (!r.ok || !texto.includes('---')) throw new Error(`Não consegui ler a lista no Drive (HTTP ${r.status}). O arquivo precisa estar compartilhado como "qualquer pessoa com o link".`);
  return texto.split('---').slice(1).join('---').split('\n')
    .map((l) => l.replace(/\\_/g, '_').replace(/\\-/g, '-').trim())
    .filter((l) => l.includes('|'))
    .map((l) => {
      const [ordem, modelo, id, frase] = l.split('|').map((s) => s.trim());
      return {ordem: Number(ordem), modelo, id, frase};
    })
    .filter((a) => a.modelo && /^[\w-]{20,}$/.test(a.id));
}

function hojeSP() {
  return new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Sao_Paulo'}).format(new Date()); // AAAA-MM-DD
}

// 2 lotes por dia: início = (dias desde 2026-12-07 × 10 + (lote − 1) × 5) mod N
// (o Status do WhatsApp continua na conta própria dele: dias × 5)
const LOTES = 2;
function loteAgora() {
  const h = Number(new Intl.DateTimeFormat('en-GB', {timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false}).format(new Date()));
  return h < 10 ? 1 : 2;
}
function doDia(lista, dia, lote = 1) {
  const n = lista.length;
  if (!n) return [];
  const d = Math.round((Date.parse(`${dia}T12:00:00Z`) - Date.parse(`${INICIO}T12:00:00Z`)) / 86400000);
  const qtd = Math.min(POR_DIA(), n);
  const inicio = (((d * qtd * LOTES + (lote - 1) * qtd) % n) + n) % n;
  return Array.from({length: qtd}, (_, i) => lista[(inicio + i) % n]);
}

// ---------- Meta ----------
async function graph(path, {method = 'GET', params = {}} = {}) {
  const qs = new URLSearchParams({...params, access_token: env('META_PAGE_TOKEN')});
  const r = await fetch(`${GRAPH}/${path}${method === 'GET' ? '?' + qs : ''}`, method === 'GET' ? {} : {method, body: qs});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${path.split('/').pop()}: ${j.error?.message || r.status}`);
  return j;
}

async function statusAcesso() {
  const appToken = `${APP_ID}|${env('META_APP_SECRET')}`;
  const r = await fetch(`${GRAPH}/debug_token?input_token=${encodeURIComponent(env('META_PAGE_TOKEN'))}&access_token=${encodeURIComponent(appToken)}`);
  const d = (await r.json().catch(() => ({}))).data || {};
  const fmt = (s) => (s ? new Date(s * 1000).toISOString().slice(0, 10) : 'nunca');
  const diasAcesso = d.data_access_expires_at ? Math.floor((d.data_access_expires_at * 1000 - Date.now()) / 86400000) : null;
  return {
    valido: !!d.is_valid,
    tipo: d.type || null,
    token_expira: fmt(d.expires_at),
    acesso_aos_dados_expira: fmt(d.data_access_expires_at),
    dias_para_renovar: diasAcesso,
    pode_publicar_no_instagram: (d.scopes || []).includes('instagram_content_publish'),
    aviso: diasAcesso !== null && diasAcesso <= 15 ? `ATENÇÃO: o acesso à Meta vence em ${diasAcesso} dia(s). Renove o token para os stories não pararem.` : null,
  };
}

// Os cards ficam copiados no próprio site (public/stories/<ID>.jpg): é o endereço que o
// Instagram baixa. Se um card novo entrou na lista do Drive e ainda não foi copiado para o
// site, cai no proxy ?img= (que só funciona se o arquivo do Drive estiver público).
async function urlDoCard(id) {
  const fixo = `${SITE}/stories/${encodeURIComponent(id)}.jpg`;
  try {
    const r = await fetch(fixo, {method: 'HEAD'});
    if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) return fixo;
  } catch (e) { /* usa o proxy */ }
  return `${SITE}/api/stories?img=${encodeURIComponent(id)}`;
}

async function publicarUm(a) {
  const image_url = await urlDoCard(a.id);
  const c = await graph(`${IG_ID}/media`, {method: 'POST', params: {image_url, media_type: 'STORIES'}});
  for (let i = 0; i < 12; i++) { // até ~24 s esperando o Instagram processar
    const s = await graph(c.id, {params: {fields: 'status_code'}});
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR') throw new Error('o Instagram recusou a imagem');
    await esperar(2000);
  }
  const p = await graph(`${IG_ID}/media_publish`, {method: 'POST', params: {creation_id: c.id}});
  return p.id;
}

// ---------- rota ----------
export async function GET(request) {
  const url = new URL(request.url);
  const q = url.searchParams;

  try {
    // imagem do card (só IDs da lista, para não virar proxy aberto)
    if (q.get('img')) {
      const id = q.get('img');
      const lista = await lerLista();
      if (!lista.some((a) => a.id === id)) return new Response('não encontrado', {status: 404});
      const r = await fetch(driveUrl(id));
      const tipo = r.headers.get('content-type') || '';
      if (!r.ok || !tipo.startsWith('image/')) return new Response('imagem indisponível (confira o compartilhamento no Drive)', {status: 502});
      return new Response(r.body, {headers: {'Content-Type': tipo, 'Cache-Control': 'public, max-age=3600'}});
    }

    if (q.get('status')) {
      const s = await statusAcesso();
      if (s.aviso) console.warn('[stories]', s.aviso);
      return json(s);
    }

    const dia = /^\d{4}-\d{2}-\d{2}$/.test(q.get('dia') || '') ? q.get('dia') : hojeSP();
    const lista = await lerLista();
    const lote = ['1', '2'].includes(q.get('lote')) ? Number(q.get('lote')) : loteAgora();
    const escolhidas = doDia(lista, dia, lote);
    const segredo = env('CRON_SECRET');
    const doCron = !!segredo && request.headers.get('authorization') === `Bearer ${segredo}`;
    const real = env('STORIES_ATIVO') === '1' && doCron && !q.get('simular') && !q.get('dia');

    const acesso = await statusAcesso().catch(() => null);
    if (acesso?.aviso) console.warn('[stories]', acesso.aviso);

    if (!real) {
      const motivo = q.get('simular') || q.get('dia') ? 'simulação pedida'
        : env('STORIES_ATIVO') !== '1' ? 'STORIES_ATIVO não está em 1 (modo teste)'
        : !segredo ? 'CRON_SECRET não configurado' : 'chamada sem o segredo do cron';
      const ver = async (l) => Promise.all(doDia(lista, dia, l).map(async (a) => ({modelo: a.modelo, imagem: await urlDoCard(a.id)})));
      console.log(`[stories] SIMULAÇÃO ${dia} lote ${lote} (${motivo}):`, escolhidas.map((a) => a.modelo).join(' · '));
      return json({modo: 'simulação', motivo, dia, total_na_lista: lista.length, lote_1_0700: await ver(1), lote_2_1230: await ver(2), acesso});
    }

    if (acesso && !acesso.pode_publicar_no_instagram) throw new Error('o token não tem a permissão instagram_content_publish');
    const resultado = await Promise.all(escolhidas.map(async (a) => {
      try { return {modelo: a.modelo, ok: true, id: await publicarUm(a)}; }
      catch (e) { return {modelo: a.modelo, ok: false, erro: e.message}; }
    }));
    const falhas = resultado.filter((r) => !r.ok);
    console.log(`[stories] PUBLICADO ${dia} lote ${lote}: ${resultado.length - falhas.length}/${resultado.length}`, JSON.stringify(resultado));
    if (falhas.length) console.error('[stories] falhas:', JSON.stringify(falhas));
    return json({modo: 'publicado', dia, lote, resultado, acesso}, falhas.length === resultado.length ? 500 : 200);
  } catch (e) {
    console.error('[stories] erro:', e.message);
    return json({erro: e.message}, 500);
  }
}

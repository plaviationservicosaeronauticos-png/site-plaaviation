// Agente de atendimento do Direct do Instagram da P.L.A Aviation.
// Recebe o webhook da Meta (mensagens, respostas a stories, cliques em anúncios e perguntas prontas),
// espera alguns segundos e responde por regras. Se o Pedro responder antes, não envia nada.
//
// Variáveis de ambiente (configuradas pelo Pedro na Vercel; nunca no código):
//   META_PAGE_TOKEN   token da Página com instagram_manage_messages e pages_messaging
//   META_APP_SECRET   chave secreta do app pla.app (confere a assinatura do webhook)
//   META_VERIFY_TOKEN frase combinada para a Meta validar o endereço do webhook
//   MODO_TESTE        "1" = só responde aos perfis de TESTE_USUARIOS
//   TESTE_USUARIOS    @ dos perfis de teste, separados por vírgula
//   AGENTE_ATIVO      "0" desliga o agente sem apagar nada
import crypto from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import {
  acharAeronave, tratamento, primeiraResposta, respostaSeguinte, respostaTelefone, respostaPergunta, temTelefone,
} from './_lib/regras.js';

export const config = { maxDuration: 60 };

const GRAPH = 'https://graph.facebook.com/v25.0';
const PAGE_ID = '1086526564552557';
const IG_ID = '17841465942345074';
const env = (k, d = '') => process.env[k] ?? d;

async function graph(path, {method = 'GET', body} = {}) {
  const url = `${GRAPH}/${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(env('META_PAGE_TOKEN'))}`;
  const r = await fetch(url, {method, headers: body ? {'Content-Type': 'application/json'} : undefined, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Graph ${method} ${path.split('?')[0]}: ${j.error?.message || r.status}`);
  return j;
}
const tentar = async (fn) => { try { return await fn(); } catch (e) { console.warn(e.message); return null; } };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function assinaturaValida(bruto, cabecalho) {
  const segredo = env('META_APP_SECRET');
  if (!segredo || !cabecalho) return false;
  const esperado = 'sha256=' + crypto.createHmac('sha256', segredo).update(bruto).digest('hex');
  const a = Buffer.from(esperado), b = Buffer.from(cabecalho);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function enviar(igsid, texto) {
  return graph(`${PAGE_ID}/messages`, {method: 'POST', body: {recipient: {id: igsid}, message: {text: texto}, messaging_type: 'RESPONSE'}});
}

// Últimas mensagens da conversa (mais recente primeiro)
async function historico(igsid) {
  const j = await graph(`${PAGE_ID}/conversations?platform=instagram&user_id=${igsid}&fields=messages.limit(25){id,message,from,created_time}`);
  return j.data?.[0]?.messages?.data ?? [];
}

// Ponte para o agente do WhatsApp: registra o lead e manda a mensagem modelo no WhatsApp de vendas
async function passarParaWhatsApp({telefone, nome, usuario, aeronave}) {
  const segredo = env('LEADS_SECRET');
  if (!segredo) { console.log('agente: ponte WhatsApp desligada (sem LEADS_SECRET)'); return; }
  const tel = String(telefone || '').match(/\+?[\d\s().-]{10,}/)?.[0] || telefone;
  const url = env('WHATSAPP_LEADS_URL', 'https://agente-whatsapp-gray.vercel.app/api/leads/instagram');
  const r = await fetch(url, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-pla-leads-secret': segredo},
    body: JSON.stringify({telefone: tel, nome, usuario, tratamento: tratamento(nome), aeronave: aeronave && !aeronave.ambiguo ? `${aeronave.modelo} ${aeronave.ano}` : aeronave?.modelo || ''}),
  }).then((x) => x.json()).catch((e) => ({error: e.message}));
  console.log('agente: ponte WhatsApp', r.enviado ? 'mensagem enviada' : `não enviou (${r.motivo || r.error || 'erro'})`);
}

async function tratar(ev) {
  const igsid = ev.sender?.id;
  if (!igsid || igsid === IG_ID || ev.message?.is_echo) return;

  console.log('agente: evento', ev.postback ? 'postback' : ev.message?.reply_to?.story ? 'resposta a story' : (ev.message?.referral || ev.referral) ? 'anúncio' : 'mensagem');
  const perfil = await tentar(() => graph(`${igsid}?fields=name,username`)) || {};
  if (env('MODO_TESTE') === '1') {
    const permitidos = env('TESTE_USUARIOS').split(',').map((s) => s.trim().replace(/^@/, '').toLowerCase()).filter(Boolean);
    if (!permitidos.includes(String(perfil.username || '').toLowerCase())) return;
  }

  // Pergunta pronta (Ice Breaker) tocada pelo cliente
  if (ev.postback?.payload) {
    await esperar(3000 + Math.random() * 3000);
    const txt = respostaPergunta(ev.postback.payload, perfil.name);
    if (txt) await enviar(igsid, txt);
    return;
  }

  const msg = ev.message;
  if (!msg) return;
  const texto = msg.text || '';

  // Atraso para parecer atendimento humano (padrão 10 a 20 s; ajustável por ATRASO_MIN_S e ATRASO_MAX_S na Vercel)
  const min = Number(env('ATRASO_MIN_S', '10')), max = Math.max(min, Number(env('ATRASO_MAX_S', '20')));
  await esperar((min + Math.random() * (max - min)) * 1000);

  const hist = await historico(igsid);
  if (!hist.length) { console.log('agente: histórico vazio'); return; }
  const ultima = hist[0];
  // O Pedro (ou outra mensagem da Página) respondeu durante a espera: não envia nada
  if (ultima.from?.id === IG_ID || ultima.from?.id === PAGE_ID) { console.log('agente: pulou, a Página já respondeu durante a espera'); return; }
  // Chegou mensagem mais nova do cliente: quem responde é o evento dela
  if (msg.mid && ultima.id && ultima.id !== msg.mid && (ultima.message || '') !== texto) { console.log('agente: pulou, chegou mensagem mais nova'); return; }

  const dia = Date.now() - 24 * 3600e3;
  const recentes = hist.filter((m) => new Date(m.created_time).getTime() > dia);
  const daPagina = recentes.filter((m) => m.from?.id === IG_ID || m.from?.id === PAGE_ID).length;
  const ehPagina = (m) => m.from?.id === IG_ID || m.from?.id === PAGE_ID;
  const iUltPagina = recentes.findIndex(ehPagina); // -1 = a Página ainda não respondeu em 24 h
  const pendentes = iUltPagina === -1 ? recentes : recentes.slice(0, iUltPagina); // mensagens do cliente ainda sem resposta
  const anteriores = iUltPagina === -1 ? [] : recentes.slice(iUltPagina);
  if (anteriores.some((m) => !ehPagina(m) && temTelefone(m.message))) { console.log('agente: pulou, lead já mandou telefone antes'); return; }

  if (temTelefone(texto) || pendentes.some((m) => temTelefone(m.message))) {
    await enviar(igsid, respostaTelefone({nome: perfil.name}));
    console.log('agente: respondeu telefone');
    const comTel = [texto, ...pendentes.map((m) => m.message)].find((t) => temTelefone(t));
    const aeronave = acharAeronave(...recentes.map((m) => m.message));
    await passarParaWhatsApp({telefone: comTel, nome: perfil.name, usuario: perfil.username, aeronave});
    return;
  }

  if (daPagina === 0) {
    // De onde veio: anúncio, story respondido ou a própria mensagem
    const ref = msg.referral || ev.referral;
    const anuncio = ref?.ad_id ? await tentar(() => graph(`${ref.ad_id}?fields=name`)) : null;
    const story = msg.reply_to?.story?.id ? await tentar(() => graph(`${msg.reply_to.story.id}?fields=caption`)) : null;
    const aeronave = acharAeronave(anuncio?.name, story?.caption, texto);
    await enviar(igsid, primeiraResposta({nome: perfil.name, aeronave}));
    console.log('agente: primeira resposta', aeronave ? (aeronave.modelo + ' ' + (aeronave.ano || '')) : 'sem aeronave');
    return;
  }
  if (daPagina === 1) { await enviar(igsid, respostaSeguinte({nome: perfil.name, texto})); console.log('agente: segunda resposta'); return; }
  console.log('agente: pulou, já houve', daPagina, 'respostas da Página em 24 h');
  // Já houve duas respostas da Página em 24 h: deixa a conversa para o Pedro
}

// Diagnóstico sem segredos: tipo do token, página, validade e permissões (nunca mostra o token)
async function diagnostico() {
  const tok = env('META_PAGE_TOKEN'), app = `974737002032120|${env('META_APP_SECRET')}`;
  const out = {token_configurado: !!tok, app_secret_configurado: !!env('META_APP_SECRET'), verify_configurado: !!env('META_VERIFY_TOKEN'), modo_teste: env('MODO_TESTE') === '1', usuarios_teste: env('TESTE_USUARIOS') ? env('TESTE_USUARIOS').split(',').length : 0};
  if (tok) {
    const me = await fetch(`${GRAPH}/me?fields=id,name&access_token=${encodeURIComponent(tok.trim())}`).then((x) => x.json()).catch(() => ({}));
    out.token_responde_como = me.name || null; out.token_erro = me.error?.message || null;
    out.tamanhos = {token: tok.length, token_sem_espacos: tok.trim().length, secret: env('META_APP_SECRET').length, secret_sem_espacos: env('META_APP_SECRET').trim().length};
  }
  if (tok && env('META_APP_SECRET')) {
    const r = await fetch(`${GRAPH}/debug_token?input_token=${encodeURIComponent(tok)}&access_token=${encodeURIComponent(app)}`).then((x) => x.json()).catch(() => ({}));
    const d = r.data || {};
    out.token = {valido: d.is_valid, tipo: d.type, pagina: d.profile_id, expira: d.expires_at === 0 ? 'nunca' : d.expires_at ? new Date(d.expires_at * 1000).toISOString() : null, permissoes: d.scopes, erro: r.error?.message || d.error?.message};
  }
  return out;
}

export async function GET(request) {
  const u = new URL(request.url);
  if (u.searchParams.get('diag') === '1') return Response.json(await diagnostico());
  if (u.searchParams.get('hub.mode') === 'subscribe' && env('META_VERIFY_TOKEN') && u.searchParams.get('hub.verify_token') === env('META_VERIFY_TOKEN')) {
    return new Response(u.searchParams.get('hub.challenge') || '', {status: 200});
  }
  return new Response('ok', {status: 200});
}

export async function POST(request) {
  const bruto = await request.text();
  if (!assinaturaValida(bruto, request.headers.get('x-hub-signature-256'))) return new Response('assinatura inválida', {status: 401});
  if (env('AGENTE_ATIVO', '1') === '0') return new Response('ok', {status: 200});
  let corpo;
  try { corpo = JSON.parse(bruto); } catch { return new Response('ok', {status: 200}); }
  if (corpo.object !== 'instagram') return new Response('ok', {status: 200});
  const eventos = (corpo.entry || []).flatMap((e) => e.messaging || []);
  waitUntil(Promise.all(eventos.map((ev) => tratar(ev).catch((e) => console.error('agente:', e.message)))));
  return new Response('ok', {status: 200});
}

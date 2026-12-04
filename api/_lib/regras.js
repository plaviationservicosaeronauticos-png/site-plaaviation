// Regras do agente de atendimento do Direct da P.L.A Aviation (sem IA).
// Nunca informa preço, matrícula ou CVA: o objetivo é pegar o WhatsApp do cliente.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const estoque = require('./estoque.json');

const AERONAVES = estoque.aeronaves;

// ---------- nome: "Comandante Carlos" ou só "Comandante" ----------
const PALAVRAS_RUINS = /aviation|aero|avia|oficial|store|loja|ltda|eireli|official|shop|club|clube|br$/i;
export function tratamento(nomePerfil) {
  if (!nomePerfil) return 'Comandante';
  const primeiro = String(nomePerfil).trim().split(/\s+/)[0] || '';
  const limpo = primeiro.normalize('NFC');
  const soLetras = /^[A-Za-zÀ-ÖØ-öø-ÿ]{2,15}$/.test(limpo);
  if (!soLetras || PALAVRAS_RUINS.test(limpo)) return 'Comandante';
  const nome = limpo.charAt(0).toUpperCase() + limpo.slice(1).toLowerCase();
  return `Comandante ${nome}`;
}

// ---------- achar a aeronave num texto (nome do anúncio, legenda do story ou mensagem) ----------
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function acharAeronave(...textos) {
  const t = sem(textos.filter(Boolean).join(' '));
  if (!t) return null;
  let melhor = null;
  for (const a of AERONAVES) {
    const modelo = sem(a.modelo);
    if (!t.includes(modelo)) continue;
    const comAno = t.includes(String(a.ano));
    const pontos = modelo.length + (comAno ? 10 : 0);
    if (!melhor || pontos > melhor.pontos) melhor = {a, pontos, comAno};
  }
  if (!melhor) {
    // apelidos curtos usados pelos clientes ("o R44", "o Phenom", "o King Air")
    const APELIDOS = ['r44', 'phenom', 'seneca', 'baron', 'king air', 'bonanza', 'malibu', 'lancair', 'kit fox', 'kitfox', 'kolb', 'paturi', 'patriot', 'amazon', 'tecnam', 'conquest', 'bravo', 'rv-7', 'rv7', '310', '180', '172'];
    const ap = APELIDOS.find((x) => new RegExp(`(^|[^a-z0-9])${x.replace('-', '-?')}([^a-z0-9]|$)`).test(t));
    if (!ap) return null;
    const alvo = ap.replace('kitfox', 'kit fox').replace('rv7', 'rv-7');
    const cands = AERONAVES.filter((x) => sem(x.modelo).includes(alvo));
    if (!cands.length) return null;
    const porAno = cands.filter((x) => t.includes(String(x.ano)));
    if (porAno.length === 1) return porAno[0];
    if (cands.length === 1) return cands[0];
    const mesmos = new Set(cands.map((x) => x.modelo));
    return {modelo: mesmos.size === 1 ? cands[0].modelo : cands[0].modelo.split(' ').slice(0, 2).join(' '), ambiguo: true};
  }
  // mesmo modelo em anos diferentes (ex.: R44 2018 e 2024) sem ano no texto: não chuta
  const mesmoModelo = AERONAVES.filter((x) => sem(x.modelo) === sem(melhor.a.modelo));
  if (mesmoModelo.length > 1 && !melhor.comAno) return {modelo: melhor.a.modelo, ambiguo: true};
  return melhor.a;
}

function resumo(a) {
  const partes = [];
  const jaTem = (txt) => { const n = String(txt).match(/[\d.,]+/); return n && sem(a.destaque).includes(n[0]); };
  if (a.horas && !jaTem(a.horas)) partes.push(`${a.horas} totais`);
  if (a.painel && !sem(a.destaque).includes(sem(a.painel.split(';')[0].trim()).split(' ')[1] || '#')) partes.push(a.painel.split(';')[0].replace(/\s*\(.*\)/, '').trim());
  if (a.horas_motor) partes.push(`${a.horas_motor} disponíveis no motor`);
  return partes.length ? partes.join(' · ') : null;
}

// ---------- detectar telefone e assuntos ----------
export function temTelefone(texto) {
  const dig = String(texto || '').replace(/\D/g, '');
  return /(\d{2})?9?\d{8}/.test(dig) && dig.length >= 10 && dig.length <= 13;
}
const PRECO = /\b(valor|valores|pre[cç]o|quanto|custa|r\$|tabela|or[cç]amento)\b/i;
const TROCA = /\b(troca|permuta|aceita\s+carro|aceita\s+ve[ií]culo)\b/i;
const FINANC = /\b(financ|parcel|cons[oó]rcio|leasing)/i;

// ---------- textos ----------
const PEDIDO_WPP = 'Me passa seu WhatsApp com DDD que te chamo por lá. 👍';

export function primeiraResposta({nome, aeronave}) {
  const t = tratamento(nome);
  let meio = 'Vi que você entrou em contato sobre uma das nossas aeronaves.';
  if (aeronave && !aeronave.ambiguo) {
    const r = resumo(aeronave);
    meio = `Vi que você se interessou pelo ${aeronave.modelo} ${aeronave.ano}: ${aeronave.destaque}${r ? ` (${r})` : ''}`;
  } else if (aeronave && aeronave.ambiguo) {
    meio = `Vi que você se interessou pelo ${aeronave.modelo}.`;
  }
  return `Olá, ${t}! ✈️ Seja bem-vindo à P.L.A Aviation, obrigado pelo contato.\n\n${meio}\n\nPosso te encaminhar fotos, ficha completa e valores pelo WhatsApp ou prefere por aqui mesmo? Se for pelo WhatsApp, é só mandar seu número com DDD que já te chamo. 👍`;
}

export function respostaSeguinte({nome, texto}) {
  const t = tratamento(nome);
  const oi = `Olá, ${t}! ✈️ Obrigado pelo contato com a P.L.A Aviation.`;
  if (PRECO.test(texto)) return `${oi}\n\nOs valores eu te passo pelo WhatsApp junto com a ficha completa e as fotos. ${PEDIDO_WPP}`;
  if (TROCA.test(texto)) return `${oi}\n\nAlgumas aeronaves aceitam troca e cada caso é avaliado. Me conta o que você tem para a troca e ${PEDIDO_WPP.charAt(0).toLowerCase() + PEDIDO_WPP.slice(1)}`;
  if (FINANC.test(texto)) return `${oi}\n\nSobre condições de pagamento a gente conversa direitinho pelo WhatsApp. ${PEDIDO_WPP}`;
  return `${oi}\n\nPara te atender melhor e mandar tudo certinho, ${PEDIDO_WPP.charAt(0).toLowerCase() + PEDIDO_WPP.slice(1)} Se preferir seguir por aqui, o Pedro te responde em breve.`;
}

export function respostaTelefone({nome}) {
  return `Perfeito, ${tratamento(nome)}! Anotado. Em instantes te chamo no WhatsApp. ✈️`;
}

// ---------- perguntas prontas (Ice Breakers) ----------
export const PERGUNTAS_PRONTAS = [
  {question: '✈️ Quais aeronaves estão à venda?', payload: 'ESTOQUE'},
  {question: '💰 Quero saber valores', payload: 'VALORES'},
  {question: '🔄 Vocês aceitam troca?', payload: 'TROCA'},
  {question: '📲 Prefiro falar no WhatsApp', payload: 'WHATSAPP'},
];

export function respostaPergunta(payload, nome) {
  const t = tratamento(nome);
  switch (payload) {
    case 'ESTOQUE':
      return `Olá, ${t}! ✈️ Temos jatos, turboélices, bimotores, monomotores, experimentais e helicópteros. Você vê o estoque completo em plaaviation.com.br.\n\nQual tipo de aeronave você procura? Se quiser, ${PEDIDO_WPP.charAt(0).toLowerCase() + PEDIDO_WPP.slice(1)}`;
    case 'VALORES':
      return `Olá, ${t}! Os valores eu te passo pelo WhatsApp junto com fotos e ficha completa. Qual aeronave te interessou? ${PEDIDO_WPP}`;
    case 'TROCA':
      return `Olá, ${t}! Algumas aeronaves aceitam troca e cada caso é avaliado. Me conta qual aeronave te interessou e o que você tem para a troca. ${PEDIDO_WPP}`;
    case 'WHATSAPP':
      return `Claro, ${t}! ${PEDIDO_WPP}`;
    default:
      return null;
  }
}

// Simulador de missão P.L.A Aviation.
// Desempenho e custos são VALORES DE REFERÊNCIA (manuais e dados públicos dos fabricantes,
// médias de mercado) para orientação, não constituem proposta. Ajustáveis na tela.
// Aeronaves do estoque: preço e dados da Ficha das Aeronaves (nunca localização).
// Modelos fora do estoque: só desempenho de referência, sem preço, sem localização e sem
// citar anunciante; a P.L.A busca no mercado nacional e americano.

export type Categoria = 'experimental' | 'pistao-mono' | 'pistao-bi' | 'turboelice' | 'jato' | 'helicoptero';
export type Tipo = 'pistao' | 'turboelice' | 'jato' | 'helicoptero';

export const TIPO_DA_CATEGORIA: Record<Categoria, Tipo> = {
  experimental: 'pistao',
  'pistao-mono': 'pistao',
  'pistao-bi': 'pistao',
  turboelice: 'turboelice',
  jato: 'jato',
  helicoptero: 'helicoptero',
};

export const NOME_CATEGORIA: Record<Categoria, string> = {
  experimental: 'Experimental / leve',
  'pistao-mono': 'Monomotor a pistão',
  'pistao-bi': 'Bimotor a pistão',
  turboelice: 'Turboélice',
  jato: 'Jato executivo',
  helicoptero: 'Helicóptero',
};

export interface Modelo {
  id: string;
  nome: string;
  fabricante: string;
  categoria: Categoria;
  combustivel: 'AVGAS' | 'QAV';
  kt: number; // cruzeiro de referência (KTAS)
  gph: number; // consumo de referência em cruzeiro (galões/h)
  alcance: number; // alcance prático com reserva (NM)
  pax: number; // passageiros habituais além do piloto
  reservaMotorUSDh: number; // reserva de revisão (TBO/HSI) por hora, todos os motores
  manutUSDh: number; // manutenção variável por hora (peças e mão de obra)
}

export const MODELOS: Modelo[] = [
  // Experimentais e leves
  { id: 'tecnam-p92', nome: 'Tecnam P92 Echo', fabricante: 'Tecnam', categoria: 'experimental', combustivel: 'AVGAS', kt: 95, gph: 4.5, alcance: 450, pax: 1, reservaMotorUSDh: 12, manutUSDh: 15 },
  { id: 'aero-bravo-700', nome: 'Aero Bravo 700', fabricante: 'Aero Bravo', categoria: 'experimental', combustivel: 'AVGAS', kt: 95, gph: 4.5, alcance: 450, pax: 1, reservaMotorUSDh: 12, manutUSDh: 15 },
  { id: 'new-conquest', nome: 'New Conquest', fabricante: 'Inpaer', categoria: 'experimental', combustivel: 'AVGAS', kt: 110, gph: 5, alcance: 550, pax: 1, reservaMotorUSDh: 12, manutUSDh: 18 },
  { id: 'rv-7', nome: "Van's RV-7", fabricante: "Van's Aircraft", categoria: 'experimental', combustivel: 'AVGAS', kt: 175, gph: 9, alcance: 650, pax: 1, reservaMotorUSDh: 20, manutUSDh: 25 },
  { id: 'rv-10', nome: "Van's RV-10", fabricante: "Van's Aircraft", categoria: 'experimental', combustivel: 'AVGAS', kt: 160, gph: 12, alcance: 750, pax: 3, reservaMotorUSDh: 22, manutUSDh: 30 },
  { id: 'lancair-legacy', nome: 'Lancair Legacy FG', fabricante: 'Lancair', categoria: 'experimental', combustivel: 'AVGAS', kt: 220, gph: 11, alcance: 850, pax: 1, reservaMotorUSDh: 22, manutUSDh: 30 },
  // Monomotores a pistão
  { id: 'c172rg', nome: 'Cessna 172 RG', fabricante: 'Cessna', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 135, gph: 10, alcance: 650, pax: 3, reservaMotorUSDh: 20, manutUSDh: 45 },
  { id: 'c182t', nome: 'Cessna 182T Skylane', fabricante: 'Cessna', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 140, gph: 13, alcance: 800, pax: 3, reservaMotorUSDh: 26, manutUSDh: 45 },
  { id: 'c180', nome: 'Cessna 180', fabricante: 'Cessna', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 140, gph: 13, alcance: 700, pax: 3, reservaMotorUSDh: 26, manutUSDh: 50 },
  { id: 'c206', nome: 'Cessna 206 Stationair', fabricante: 'Cessna', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 145, gph: 15, alcance: 700, pax: 5, reservaMotorUSDh: 30, manutUSDh: 55 },
  { id: 'corisco', nome: 'Corisco Turbo (EMB-711ST)', fabricante: 'Embraer', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 155, gph: 14, alcance: 650, pax: 3, reservaMotorUSDh: 26, manutUSDh: 55 },
  { id: 'minuano', nome: 'Minuano (EMB-720D)', fabricante: 'Embraer', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 145, gph: 16, alcance: 700, pax: 5, reservaMotorUSDh: 26, manutUSDh: 55 },
  { id: 'bonanza-a35', nome: 'Bonanza A35', fabricante: 'Beechcraft', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 155, gph: 13, alcance: 600, pax: 3, reservaMotorUSDh: 26, manutUSDh: 55 },
  { id: 'bonanza-g36', nome: 'Bonanza G36', fabricante: 'Beechcraft', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 170, gph: 15, alcance: 900, pax: 5, reservaMotorUSDh: 35, manutUSDh: 60 },
  { id: 'sr22t', nome: 'Cirrus SR22T', fabricante: 'Cirrus', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 200, gph: 18, alcance: 1000, pax: 3, reservaMotorUSDh: 35, manutUSDh: 60 },
  { id: 'saratoga-tc', nome: 'Piper Saratoga II TC', fabricante: 'Piper', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 170, gph: 20, alcance: 800, pax: 5, reservaMotorUSDh: 35, manutUSDh: 70 },
  { id: 'malibu-matrix', nome: 'Piper Malibu Matrix', fabricante: 'Piper', categoria: 'pistao-mono', combustivel: 'AVGAS', kt: 195, gph: 20, alcance: 1000, pax: 5, reservaMotorUSDh: 35, manutUSDh: 80 },
  // Bimotores a pistão
  { id: 'seneca-ii-iii', nome: 'Piper Seneca II / III', fabricante: 'Piper', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 175, gph: 25, alcance: 700, pax: 5, reservaMotorUSDh: 61, manutUSDh: 100 },
  { id: 'seneca-v', nome: 'Piper Seneca V', fabricante: 'Piper', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 185, gph: 26, alcance: 720, pax: 5, reservaMotorUSDh: 61, manutUSDh: 100 },
  { id: 'c310', nome: 'Cessna 310', fabricante: 'Cessna', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 180, gph: 28, alcance: 700, pax: 5, reservaMotorUSDh: 73, manutUSDh: 100 },
  { id: 'baron-58', nome: 'Beechcraft Baron 58', fabricante: 'Beechcraft', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 195, gph: 30, alcance: 1000, pax: 5, reservaMotorUSDh: 79, manutUSDh: 120 },
  { id: 'baron-g58', nome: 'Beechcraft Baron G58', fabricante: 'Beechcraft', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 200, gph: 30, alcance: 1000, pax: 5, reservaMotorUSDh: 79, manutUSDh: 120 },
  { id: 'navajo', nome: 'Piper PA-31 Navajo', fabricante: 'Piper', categoria: 'pistao-bi', combustivel: 'AVGAS', kt: 190, gph: 38, alcance: 850, pax: 6, reservaMotorUSDh: 75, manutUSDh: 150 },
  // Turboélices
  { id: 'caravan', nome: 'Cessna Grand Caravan', fabricante: 'Cessna', categoria: 'turboelice', combustivel: 'QAV', kt: 175, gph: 55, alcance: 900, pax: 9, reservaMotorUSDh: 110, manutUSDh: 150 },
  { id: 'meridian', nome: 'Piper Meridian', fabricante: 'Piper', categoria: 'turboelice', combustivel: 'QAV', kt: 260, gph: 36, alcance: 850, pax: 5, reservaMotorUSDh: 205, manutUSDh: 170 },
  { id: 'm500', nome: 'Piper M500', fabricante: 'Piper', categoria: 'turboelice', combustivel: 'QAV', kt: 260, gph: 38, alcance: 1000, pax: 5, reservaMotorUSDh: 175, manutUSDh: 180 },
  { id: 'm600', nome: 'Piper M600', fabricante: 'Piper', categoria: 'turboelice', combustivel: 'QAV', kt: 270, gph: 40, alcance: 1400, pax: 5, reservaMotorUSDh: 190, manutUSDh: 190 },
  { id: 'tbm960', nome: 'Daher TBM 960', fabricante: 'Daher', categoria: 'turboelice', combustivel: 'QAV', kt: 320, gph: 60, alcance: 1300, pax: 5, reservaMotorUSDh: 180, manutUSDh: 250 },
  { id: 'pc12', nome: 'Pilatus PC-12 NGX', fabricante: 'Pilatus', categoria: 'turboelice', combustivel: 'QAV', kt: 280, gph: 65, alcance: 1700, pax: 8, reservaMotorUSDh: 180, manutUSDh: 250 },
  { id: 'kingair-c90', nome: 'Beechcraft King Air C90', fabricante: 'Beechcraft', categoria: 'turboelice', combustivel: 'QAV', kt: 245, gph: 80, alcance: 1100, pax: 6, reservaMotorUSDh: 180, manutUSDh: 300 },
  { id: 'kingair-200', nome: 'Beechcraft King Air 200', fabricante: 'Beechcraft', categoria: 'turboelice', combustivel: 'QAV', kt: 285, gph: 100, alcance: 1500, pax: 8, reservaMotorUSDh: 220, manutUSDh: 350 },
  { id: 'kingair-250', nome: 'Beechcraft King Air 250', fabricante: 'Beechcraft', categoria: 'turboelice', combustivel: 'QAV', kt: 300, gph: 95, alcance: 1600, pax: 8, reservaMotorUSDh: 240, manutUSDh: 330 },
  { id: 'kingair-350', nome: 'Beechcraft King Air 350', fabricante: 'Beechcraft', categoria: 'turboelice', combustivel: 'QAV', kt: 310, gph: 110, alcance: 1800, pax: 9, reservaMotorUSDh: 260, manutUSDh: 380 },
  // Jatos
  { id: 'mustang', nome: 'Cessna Citation Mustang', fabricante: 'Cessna', categoria: 'jato', combustivel: 'QAV', kt: 320, gph: 90, alcance: 720, pax: 4, reservaMotorUSDh: 329, manutUSDh: 400 },
  { id: 'phenom100', nome: 'Embraer Phenom 100', fabricante: 'Embraer', categoria: 'jato', combustivel: 'QAV', kt: 390, gph: 100, alcance: 1150, pax: 5, reservaMotorUSDh: 360, manutUSDh: 450 },
  { id: 'm2', nome: 'Cessna Citation M2', fabricante: 'Cessna', categoria: 'jato', combustivel: 'QAV', kt: 400, gph: 105, alcance: 1300, pax: 6, reservaMotorUSDh: 400, manutUSDh: 450 },
  { id: 'cj3', nome: 'Cessna Citation CJ3+', fabricante: 'Cessna', categoria: 'jato', combustivel: 'QAV', kt: 415, gph: 140, alcance: 1900, pax: 7, reservaMotorUSDh: 460, manutUSDh: 550 },
  { id: 'phenom300', nome: 'Embraer Phenom 300E', fabricante: 'Embraer', categoria: 'jato', combustivel: 'QAV', kt: 450, gph: 160, alcance: 1900, pax: 7, reservaMotorUSDh: 520, manutUSDh: 600 },
  { id: 'pc24', nome: 'Pilatus PC-24', fabricante: 'Pilatus', categoria: 'jato', combustivel: 'QAV', kt: 430, gph: 190, alcance: 1900, pax: 8, reservaMotorUSDh: 600, manutUSDh: 700 },
  // Helicópteros
  { id: 'r44', nome: 'Robinson R44 Raven II', fabricante: 'Robinson', categoria: 'helicoptero', combustivel: 'AVGAS', kt: 110, gph: 15, alcance: 300, pax: 3, reservaMotorUSDh: 160, manutUSDh: 60 },
  { id: 'r66', nome: 'Robinson R66', fabricante: 'Robinson', categoria: 'helicoptero', combustivel: 'QAV', kt: 110, gph: 23, alcance: 300, pax: 4, reservaMotorUSDh: 180, manutUSDh: 90 },
];

export interface ItemEstoque {
  slug: string; // id do catálogo do WhatsApp (imagem em /wa-catalogo/<slug>.jpg)
  titulo: string;
  modelo: string; // id em MODELOS
  preco: number; // valor
  moeda: 'BRL' | 'USD';
  siteId?: number; // página /aircraft/:id
}

// Estoque com preço (Ficha das Aeronaves, 18/12/2026). Fora: aeronaves em espera,
// somente internas, agrícola monoposto e itens sem dado de desempenho.
export const ESTOQUE: ItemEstoque[] = [
  { slug: 'phenom-100ev-2018', titulo: 'Phenom 100EV 2018', modelo: 'phenom100', preco: 30500000, moeda: 'BRL', siteId: 125 },
  { slug: 'king-air-200-1980', titulo: 'King Air 200 1980', modelo: 'kingair-200', preco: 15000000, moeda: 'BRL', siteId: 124 },
  { slug: 'king-air-c90a-1999', titulo: 'King Air C90A 1999', modelo: 'kingair-c90', preco: 2280000, moeda: 'USD', siteId: 130 },
  { slug: 'king-air-c90a-1990', titulo: 'King Air C90A 1990', modelo: 'kingair-c90', preco: 2500000, moeda: 'USD', siteId: 123 },
  { slug: 'baron-g58-2008', titulo: 'Baron G58 2008', modelo: 'baron-g58', preco: 6200000, moeda: 'BRL', siteId: 119 },
  { slug: 'baron-g58-2011', titulo: 'Baron G58 2011', modelo: 'baron-g58', preco: 6680000, moeda: 'BRL', siteId: 129 },
  { slug: 'baron-58-jaguar-2000', titulo: 'Baron 58 2000', modelo: 'baron-58', preco: 4500000, moeda: 'BRL', siteId: 120 },
  { slug: 'seneca-v-2011', titulo: 'Seneca V 2011', modelo: 'seneca-v', preco: 5300000, moeda: 'BRL', siteId: 122 },
  { slug: 'seneca-v-2009', titulo: 'Seneca V 2009', modelo: 'seneca-v', preco: 5150000, moeda: 'BRL', siteId: 131 },
  { slug: 'seneca-v-2008', titulo: 'Seneca V 2008', modelo: 'seneca-v', preco: 4300000, moeda: 'BRL', siteId: 132 },
  { slug: 'seneca-v-2003-painel-convencional', titulo: 'Seneca V 2003', modelo: 'seneca-v', preco: 4000000, moeda: 'BRL' },
  { slug: 'seneca-v-2003-aspen', titulo: 'Seneca V 2003 (Aspen)', modelo: 'seneca-v', preco: 3500000, moeda: 'BRL' },
  { slug: 'seneca-v-2001', titulo: 'Seneca V 2001', modelo: 'seneca-v', preco: 3500000, moeda: 'BRL' },
  { slug: 'seneca-ii-1980', titulo: 'Seneca II 1980', modelo: 'seneca-ii-iii', preco: 1700000, moeda: 'BRL' },
  { slug: 'piper-navajo-1973', titulo: 'Piper Navajo 1973', modelo: 'navajo', preco: 2500000, moeda: 'BRL' },
  { slug: 'piper-navajo-1972', titulo: 'Piper Navajo 1972', modelo: 'navajo', preco: 2500000, moeda: 'BRL' },
  { slug: 'cessna-310q-1970', titulo: 'Cessna 310Q 1970', modelo: 'c310', preco: 2000000, moeda: 'BRL', siteId: 121 },
  { slug: 'malibu-matrix-2008', titulo: 'Malibu Matrix 2008', modelo: 'malibu-matrix', preco: 1450000, moeda: 'USD', siteId: 118 },
  { slug: 'saratoga-ii-tc-2007', titulo: 'Saratoga II TC 2007', modelo: 'saratoga-tc', preco: 3700000, moeda: 'BRL', siteId: 128 },
  { slug: 'minuano-1989', titulo: 'Minuano 1989', modelo: 'minuano', preco: 1800000, moeda: 'BRL' },
  { slug: 'corisco-turbo-1980', titulo: 'Corisco Turbo 1980', modelo: 'corisco', preco: 1350000, moeda: 'BRL' },
  { slug: 'cessna-180a-1957', titulo: 'Cessna 180A 1957', modelo: 'c180', preco: 1700000, moeda: 'BRL', siteId: 117 },
  { slug: 'cessna-172-rg-1980', titulo: 'Cessna 172 RG 1980', modelo: 'c172rg', preco: 1200000, moeda: 'BRL', siteId: 116 },
  { slug: 'bonanza-a35-1948', titulo: 'Bonanza A35 1948', modelo: 'bonanza-a35', preco: 950000, moeda: 'BRL', siteId: 115 },
  { slug: 'r44-raven-ii-2024', titulo: 'R44 Raven II 2024', modelo: 'r44', preco: 5500000, moeda: 'BRL', siteId: 127 },
  { slug: 'r44-raven-ii-2018', titulo: 'R44 Raven II 2018', modelo: 'r44', preco: 4200000, moeda: 'BRL', siteId: 101 },
  { slug: 'flyer-rv-10-2011', titulo: 'Flyer RV-10 2011', modelo: 'rv-10', preco: 1880000, moeda: 'BRL' },
  { slug: 'rv-10-2009', titulo: 'RV-10 2009', modelo: 'rv-10', preco: 1800000, moeda: 'BRL' },
  { slug: 'flyer-rv-7-2013', titulo: 'Flyer RV-7 2013', modelo: 'rv-7', preco: 1250000, moeda: 'BRL', siteId: 105 },
  { slug: 'lancair-legacy-fg-2010', titulo: 'Lancair Legacy FG 2010', modelo: 'lancair-legacy', preco: 1250000, moeda: 'BRL', siteId: 126 },
  { slug: 'new-conquest-2015-g3x', titulo: 'New Conquest 2015', modelo: 'new-conquest', preco: 750000, moeda: 'BRL', siteId: 111 },
  { slug: 'tecnam-p92s-echo-super-2006', titulo: 'Tecnam P92S Echo Super 2006', modelo: 'tecnam-p92', preco: 530000, moeda: 'BRL' },
  { slug: 'tecnam-p92-echo-2000', titulo: 'Tecnam P92 Echo 2000', modelo: 'tecnam-p92', preco: 500000, moeda: 'BRL' },
  { slug: 'aero-bravo-700-2006', titulo: 'Aero Bravo 700 2006', modelo: 'aero-bravo-700', preco: 380000, moeda: 'BRL', siteId: 102 },
];

// Custos fixos anuais de referência por categoria (R$/ano). Estimativas de mercado: ajustáveis.
export interface Fixos { hangar: number; seguro: number; tripulacao: number; treinamento: number; gestao: number; inspecao: number }
export const FIXOS: Record<Categoria, Fixos> = {
  experimental: { hangar: 18000, seguro: 8000, tripulacao: 0, treinamento: 3000, gestao: 0, inspecao: 8000 },
  'pistao-mono': { hangar: 30000, seguro: 20000, tripulacao: 0, treinamento: 5000, gestao: 0, inspecao: 25000 },
  'pistao-bi': { hangar: 48000, seguro: 40000, tripulacao: 120000, treinamento: 8000, gestao: 24000, inspecao: 57500 },
  turboelice: { hangar: 72000, seguro: 90000, tripulacao: 180000, treinamento: 15000, gestao: 48000, inspecao: 120000 },
  jato: { hangar: 108000, seguro: 160000, tripulacao: 300000, treinamento: 40000, gestao: 60000, inspecao: 180000 },
  helicoptero: { hangar: 36000, seguro: 60000, tripulacao: 120000, treinamento: 10000, gestao: 24000, inspecao: 40000 },
};

export const PREMISSAS = {
  avgas: 13.75, // R$/L (dez/2026)
  qav: 12.5, // R$/L (dez/2026)
  dolar: 5.5,
  litrosPorGalao: 3.785,
  fatorRota: 1.05, // rota real ≈ 5% maior que a linha reta
  horasSoloSubida: 0.2, // táxi, subida e descida por perna (h)
  horasParada: 0.6, // parada técnica para reabastecer (h)
};

export const FREQUENCIAS = [
  { id: 'frequente', nome: 'Frequente (2 ida e volta por mês)', viagensAno: 24 },
  { id: 'mensal', nome: 'Mensal (1 ida e volta por mês)', viagensAno: 12 },
  { id: 'ocasional', nome: 'Ocasional (4 por ano)', viagensAno: 4 },
] as const;
export type FrequenciaId = (typeof FREQUENCIAS)[number]['id'];

export type Aeroporto = [icao: string, nome: string, cidade: string, uf: string, lat: number, lon: number, porte: number, apelidos: string];

export function distanciaNM(a: Aeroporto, b: Aeroporto) {
  const R = 3440.065;
  const rad = Math.PI / 180;
  const dLat = (b[4] - a[4]) * rad;
  const dLon = (b[5] - a[5]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[4] * rad) * Math.cos(b[4] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function custoHora(m: Modelo, p = PREMISSAS) {
  const litrosH = m.gph * p.litrosPorGalao;
  const combustivel = litrosH * (m.combustivel === 'QAV' ? p.qav : p.avgas);
  const reserva = m.reservaMotorUSDh * p.dolar;
  const manut = m.manutUSDh * p.dolar;
  return { litrosH, combustivel, reserva, manut, total: combustivel + reserva + manut };
}

export interface Perna { de: Aeroporto; para: Aeroporto; nm: number; paradas: number; horas: number; litros: number; custo: number; combustivel: number }

export function perna(m: Modelo, de: Aeroporto, para: Aeroporto, p = PREMISSAS): Perna {
  const nm = distanciaNM(de, para) * p.fatorRota;
  const paradas = Math.max(0, Math.ceil(nm / m.alcance) - 1);
  const horas = nm / m.kt + p.horasSoloSubida * (paradas + 1) + paradas * p.horasParada;
  const ch = custoHora(m, p);
  const litros = ch.litrosH * horas;
  return { de, para, nm, paradas, horas, litros, combustivel: ch.combustivel * horas, custo: ch.total * horas };
}

export function precoBRL(e: ItemEstoque, p = PREMISSAS) {
  return e.moeda === 'USD' ? e.preco * p.dolar : e.preco;
}

export function fmtBRL(v: number, casas = 0) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas });
}
export function fmtNum(v: number, casas = 0) {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
export function fmtHoras(h: number) {
  const min = Math.round(h * 60);
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
}
export function fmtPreco(e: ItemEstoque) {
  return e.moeda === 'USD'
    ? `US$ ${e.preco.toLocaleString('pt-BR')}`
    : e.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

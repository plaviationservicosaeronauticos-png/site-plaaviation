import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, X, Plane, Clock, Fuel, Route, Printer, MessageCircle, SlidersHorizontal, MapPin, Wand2 } from 'lucide-react';
import Footer from './Footer';
import {
  Aeroporto, ESTOQUE, FIXOS, FREQUENCIAS, FrequenciaId, ItemEstoque, MODELOS, Modelo, NOME_CATEGORIA, PREMISSAS,
  TIPO_DA_CATEGORIA, Tipo, custoHora, distanciaNM, fmtBRL, fmtHoras, fmtNum, fmtPreco, precoBRL,
} from '../data/simulador';
import { BRASIL, MAPA, VIZINHOS, proj } from '../data/mapa';

const WHATS = '5519999737700';
const VERMELHO = '#A62116';
const VERDE = '#1f7a4d';
const AZUL = '#1d5fa8';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

type Destino = { ap: Aeroporto | null; freq: FrequenciaId };
type Opcao = { modelo: Modelo; estoque?: ItemEstoque };
type Premissas = typeof PREMISSAS & { comPiloto: boolean };
type Ajustes = Record<string, { kt: number; gph: number }>;

const TIPOS: { id: Tipo | 'todos'; nome: string }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'pistao', nome: 'Pistão' },
  { id: 'turboelice', nome: 'Turboélice' },
  { id: 'jato', nome: 'Jato' },
  { id: 'helicoptero', nome: 'Helicóptero' },
];

const nomeFreq = (id: FrequenciaId) => FREQUENCIAS.find((f) => f.id === id)!.nome.split(' (')[0];
const viagensAno = (id: FrequenciaId) => FREQUENCIAS.find((f) => f.id === id)!.viagensAno;
const chaveOpcao = (o: Opcao) => (o.estoque ? `e:${o.estoque.slug}` : `m:${o.modelo.id}`);
const tituloOpcao = (o: Opcao) => (o.estoque ? o.estoque.titulo : o.modelo.nome);

// ---------- Rota: voo direto ou parada técnica sugerida ----------
type Trecho = {
  dest: Aeroporto;
  freq: FrequenciaId;
  nm: number; // linha reta × fator de rota
  direto: boolean;
  parada?: Aeroporto;
  semSolucao: boolean; // precisa de mais de uma parada
  nmVoado: number;
  horas: number;
  litros: number;
  combustivel: number;
  custo: number;
};

function buscarParada(de: Aeroporto, para: Aeroporto, alcance: number, lista: Aeroporto[], fator: number) {
  let melhor: Aeroporto | undefined;
  let menor = Infinity;
  for (const x of lista) {
    if (x[6] < 2 || x[0] === de[0] || x[0] === para[0]) continue;
    const a = distanciaNM(de, x) * fator;
    if (a > alcance) continue;
    const b = distanciaNM(x, para) * fator;
    if (b > alcance) continue;
    const total = a + b + (x[6] === 3 ? 0 : 15); // leve preferência por aeroportos maiores
    if (total < menor) { menor = total; melhor = x; }
  }
  return melhor;
}

function trechos(m: Modelo, base: Aeroporto, destinos: Destino[], p: Premissas, lista: Aeroporto[]): Trecho[] {
  const ch = custoHora(m, p);
  return destinos.filter((d) => d.ap).map((d) => {
    const dest = d.ap!;
    const nm = distanciaNM(base, dest) * p.fatorRota;
    let direto = nm <= m.alcance;
    let parada: Aeroporto | undefined;
    let nmVoado = nm;
    let paradas = 0;
    if (!direto) {
      parada = buscarParada(base, dest, m.alcance, lista, p.fatorRota);
      if (parada) {
        nmVoado = (distanciaNM(base, parada) + distanciaNM(parada, dest)) * p.fatorRota;
        paradas = 1;
      } else {
        paradas = Math.max(1, Math.ceil(nm / m.alcance) - 1);
      }
    }
    const horas = nmVoado / m.kt + p.horasSoloSubida * (paradas + 1) + paradas * p.horasParada;
    return {
      dest, freq: d.freq, nm, direto, parada, semSolucao: !direto && !parada, nmVoado, horas,
      litros: ch.litrosH * horas, combustivel: ch.combustivel * horas, custo: ch.total * horas,
    };
  });
}

function anual(m: Modelo, tr: Trecho[], p: Premissas) {
  const ch = custoHora(m, p);
  const horas = tr.reduce((s, t) => s + t.horas * 2 * viagensAno(t.freq), 0);
  const f = FIXOS[m.categoria];
  const fixos = { hangar: f.hangar, seguro: f.seguro, tripulacao: p.comPiloto ? f.tripulacao : 0, treinamento: f.treinamento, gestao: f.gestao, inspecao: f.inspecao };
  const totalFixos = Object.values(fixos).reduce((a, b) => a + b, 0);
  const variaveis = { combustivel: ch.combustivel * horas, reserva: ch.reserva * horas, manut: ch.manut * horas };
  const totalVar = variaveis.combustivel + variaveis.reserva + variaveis.manut;
  const total = totalFixos + totalVar;
  return { ch, horas, fixos, totalFixos, variaveis, totalVar, total, porHora: horas ? total / horas : 0 };
}

// ---------- Aeroportos ----------
function useAeroportos() {
  const [lista, setLista] = useState<Aeroporto[]>([]);
  useEffect(() => {
    fetch('/simulador/aeroportos.json')
      .then((r) => r.json())
      .then((d: Aeroporto[]) => setLista(d))
      .catch(() => setLista([]));
  }, []);
  return lista;
}

const nomeAp = (a: Aeroporto) => `${a[2] || a[1]}${a[3] ? `/${a[3]}` : ''}`;

function CampoAeroporto({ lista, valor, onChange, placeholder }: { lista: Aeroporto[]; valor: Aeroporto | null; onChange: (a: Aeroporto | null) => void; placeholder: string }) {
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fora = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, []);
  const sugestoes = useMemo(() => {
    const q = norm(texto.trim());
    if (q.length < 2) return [];
    const up = q.toUpperCase();
    const porIcao = lista.filter((a) => a[0].startsWith(up));
    const porNome = lista
      .filter((a) => !a[0].startsWith(up) && (norm(a[2]).includes(q) || norm(a[1]).includes(q) || norm(a[7]).includes(q)))
      .sort((a, b) => b[6] - a[6]);
    return [...porIcao, ...porNome].slice(0, 8);
  }, [texto, lista]);

  if (valor) {
    return (
      <div className="flex items-center justify-between gap-2 border border-neutral-300 rounded-md px-3 py-2.5 bg-white">
        <div className="min-w-0">
          <p className="font-semibold text-neutral-900 truncate">{valor[2] || valor[1]}{valor[3] ? ` · ${valor[3]}` : ''}</p>
          <p className="text-xs text-neutral-500 truncate">{valor[0]} · {valor[1]}</p>
        </div>
        <button type="button" onClick={() => { onChange(null); setTexto(''); }} className="text-neutral-400 hover:text-neutral-800" aria-label="Trocar aeroporto"><X className="w-4 h-4" /></button>
      </div>
    );
  }
  return (
    <div className="relative" ref={ref}>
      <input
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setAberto(true); }}
        onFocus={() => setAberto(true)}
        placeholder={placeholder}
        className="w-full border border-neutral-300 rounded-md px-3 py-2.5 text-neutral-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#A62116]/40"
      />
      {aberto && sugestoes.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full bg-white border border-neutral-200 rounded-md shadow-lg max-h-72 overflow-auto">
          {sugestoes.map((a) => (
            <li key={a[0]}>
              <button type="button" onClick={() => { onChange(a); setAberto(false); }} className="w-full text-left px-3 py-2 hover:bg-neutral-50">
                <span className="font-mono text-xs font-semibold text-[#A62116] mr-2">{a[0]}</span>
                <span className="text-neutral-900">{nomeAp(a)}</span>
                <span className="block text-xs text-neutral-500 truncate">{a[1]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {aberto && texto.trim().length >= 2 && sugestoes.length === 0 && lista.length > 0 && (
        <p className="absolute z-20 mt-1 w-full bg-white border border-neutral-200 rounded-md shadow px-3 py-2 text-sm text-neutral-500">Nenhum aeródromo encontrado. Tente o código ICAO (ex.: SBMT) ou a cidade.</p>
      )}
    </div>
  );
}

// ---------- Mapa da missão ----------
function circulo(lat: number, lon: number, nm: number) {
  const R = 3440.065;
  const d = nm / R;
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 96; i++) {
    const b = (i / 96) * 2 * Math.PI;
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
    const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    pts.push(proj((la2 * 180) / Math.PI, (lo2 * 180) / Math.PI));
  }
  return pts;
}

function MapaMissao({ base, tr, alcance }: { base: Aeroporto; tr: Trecho[]; alcance: number }) {
  const [foco, setFoco] = useState<string | null>(null);
  const b = proj(base[4], base[5]);
  const circ = circulo(base[4], base[5], alcance);
  const pontos: [number, number][] = [b];
  tr.forEach((t) => { pontos.push(proj(t.dest[4], t.dest[5])); if (t.parada) pontos.push(proj(t.parada[4], t.parada[5])); });
  const alvo = foco ? tr.find((t) => t.dest[0] === foco) : null;
  const caixaPts = alvo ? [b, proj(alvo.dest[4], alvo.dest[5]), ...(alvo.parada ? [proj(alvo.parada[4], alvo.parada[5])] : [])] : [...pontos, ...circ];
  let x0 = Math.max(0, Math.min(...caixaPts.map((p) => p[0])) - 25);
  let y0 = Math.max(0, Math.min(...caixaPts.map((p) => p[1])) - 25);
  let x1 = Math.min(MAPA.w, Math.max(...caixaPts.map((p) => p[0])) + 25);
  let y1 = Math.min(MAPA.h, Math.max(...caixaPts.map((p) => p[1])) + 25);
  const min = alvo ? 90 : 220;
  if (x1 - x0 < min) { const c = (x0 + x1) / 2; x0 = c - min / 2; x1 = c + min / 2; }
  if (y1 - y0 < min) { const c = (y0 + y1) / 2; y0 = c - min / 2; y1 = c + min / 2; }
  const k = (x1 - x0) / 420; // escala dos traços
  return (
    <div>
      <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="w-full h-72 md:h-80 rounded-lg bg-[#dde9ee]" role="img" aria-label="Mapa da missão">
        <path d={VIZINHOS} fill="#ece9e2" stroke="#b9b3a7" strokeWidth={0.6 * k} />
        <path d={BRASIL} fill="#f7f1e6" stroke="#8f877a" strokeWidth={0.9 * k} />
        <polygon points={circ.map((p) => p.join(',')).join(' ')} fill={`${VERMELHO}10`} stroke={VERMELHO} strokeWidth={1.4 * k} strokeDasharray={`${5 * k} ${4 * k}`} />
        {tr.map((t) => {
          const d = proj(t.dest[4], t.dest[5]);
          const cor = t.direto ? VERDE : t.parada ? AZUL : VERMELHO;
          const via = t.parada ? proj(t.parada[4], t.parada[5]) : null;
          return (
            <g key={t.dest[0]} opacity={foco && foco !== t.dest[0] ? 0.3 : 1}>
              <polyline points={[b, ...(via ? [via] : []), d].map((p) => p.join(',')).join(' ')} fill="none" stroke={cor} strokeWidth={2 * k} strokeDasharray={t.semSolucao ? `${4 * k} ${3 * k}` : undefined} />
              {via && <circle cx={via[0]} cy={via[1]} r={3.5 * k} fill={AZUL} stroke="#fff" strokeWidth={k} />}
              <circle cx={d[0]} cy={d[1]} r={4 * k} fill={cor} stroke="#fff" strokeWidth={k} />
              <text x={d[0] + 6 * k} y={d[1] - 6 * k} fontSize={11 * k} fontWeight={700} fill="#1c1c1c" stroke="#fff" strokeWidth={3 * k} paintOrder="stroke">{t.dest[0]}</text>
              {via && <text x={via[0] + 6 * k} y={via[1] + 12 * k} fontSize={10 * k} fill={AZUL} stroke="#fff" strokeWidth={3 * k} paintOrder="stroke">{t.parada![0]}</text>}
            </g>
          );
        })}
        <circle cx={b[0]} cy={b[1]} r={5 * k} fill={VERMELHO} stroke="#fff" strokeWidth={1.2 * k} />
        <text x={b[0] + 7 * k} y={b[1] + 14 * k} fontSize={11 * k} fontWeight={700} fill={VERMELHO} stroke="#fff" strokeWidth={3 * k} paintOrder="stroke">{base[0]}</text>
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mt-2">
        <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full" style={{ background: VERMELHO }} />Base</span>
        <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full" style={{ background: VERDE }} />Direto, dentro do raio</span>
        <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full" style={{ background: AZUL }} />Parada técnica sugerida</span>
        <span className="flex items-center gap-1 text-neutral-600"><i className="w-4 border-t-2 border-dashed" style={{ borderColor: VERMELHO }} />Raio de {fmtNum(alcance)} NM</span>
      </div>
      <div className="flex flex-wrap gap-2 mt-3 no-print">
        <button type="button" onClick={() => setFoco(null)} className={`text-xs font-semibold rounded-full px-3 py-1 border ${!foco ? 'bg-neutral-900 text-white border-neutral-900' : 'border-neutral-300 text-neutral-700'}`}>Ver tudo</button>
        {tr.map((t) => (
          <button key={t.dest[0]} type="button" onClick={() => setFoco(t.dest[0])} className={`text-xs font-semibold rounded-full px-3 py-1 border ${foco === t.dest[0] ? 'bg-neutral-900 text-white border-neutral-900' : 'border-neutral-300 text-neutral-700'}`}>{t.dest[0]} · {fmtNum(t.nm)} NM</button>
        ))}
      </div>
    </div>
  );
}

function Etapa({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-neutral-200 p-5 md:p-6">
      <div className="flex items-center gap-3 mb-4">
        <span className="w-7 h-7 rounded-full text-white text-sm font-bold flex items-center justify-center" style={{ background: VERMELHO }}>{n}</span>
        <h2 className="text-lg font-bold text-neutral-900">{titulo}</h2>
      </div>
      {children}
    </section>
  );
}

const difMin = (h: number) => `${fmtNum(Math.abs(h) * 60)} min`;

export default function Simulador() {
  const lista = useAeroportos();
  const [base, setBase] = useState<Aeroporto | null>(null);
  const [destinos, setDestinos] = useState<Destino[]>([{ ap: null, freq: 'frequente' }]);
  const [moeda, setMoeda] = useState<'BRL' | 'USD'>('BRL');
  const [investimento, setInvestimento] = useState('');
  const [pax, setPax] = useState('');
  const [tipo, setTipo] = useState<Tipo | 'todos'>('todos');
  const [sel, setSel] = useState<Opcao | null>(null);
  const [comp, setComp] = useState<string[]>(['', '', '']);
  const [p, setP] = useState<Premissas>({ ...PREMISSAS, comPiloto: true });
  const [ajustes, setAjustes] = useState<Ajustes>({});
  const [verPremissas, setVerPremissas] = useState(false);
  const [verMais, setVerMais] = useState(false);
  const [lead, setLead] = useState({ nome: '', whats: '', email: '', horas: '', prazo: '', obs: '', ok: false });
  const [enviado, setEnviado] = useState(false);
  const detalheRef = useRef<HTMLDivElement>(null);

  const ajustado = (m: Modelo): Modelo => (ajustes[m.id] ? { ...m, ...ajustes[m.id] } : m);
  const rotaOk = !!base && destinos.some((d) => d.ap);
  const prioritarios = (tr: Trecho[]) => {
    const f = tr.filter((t) => t.freq === 'frequente');
    return f.length ? f : tr;
  };

  const preencherExemplo = () => {
    const ach = (icao: string) => lista.find((a) => a[0] === icao) || null;
    setBase(ach('SDJV'));
    setDestinos([{ ap: ach('SBMT'), freq: 'frequente' }, { ap: ach('SBTV'), freq: 'ocasional' }]);
    setMoeda('BRL');
    setInvestimento((5000000).toLocaleString('pt-BR'));
    setPax('4');
    setTipo('todos');
    setSel(null);
  };

  const orcamentoBRL = useMemo(() => {
    const v = Number(investimento.replace(/\D/g, ''));
    if (!v) return 0;
    return moeda === 'USD' ? v * p.dolar : v;
  }, [investimento, moeda, p.dolar]);
  const nPax = Number(pax) || 0;

  // Avaliação de cada opção para a rota
  const avaliar = (o: Opcao) => {
    const m = ajustado(o.modelo);
    const tr = base ? trechos(m, base, destinos, p, lista) : [];
    const pr = prioritarios(tr);
    return {
      tr,
      horasPrior: pr.reduce((s, t) => s + t.horas, 0),
      combPrior: pr.reduce((s, t) => s + t.combustivel, 0),
      diretosPrior: pr.filter((t) => t.direto).length,
      totalPrior: pr.length,
      paradas: tr.filter((t) => !t.direto).length,
      semSolucao: tr.some((t) => t.semSolucao),
      chHora: custoHora(m, p).total,
    };
  };

  const resultado = useMemo(() => {
    if (!rotaOk) return null;
    const serve = (m: Modelo) => (tipo === 'todos' || TIPO_DA_CATEGORIA[m.categoria] === tipo) && m.pax >= nPax;
    const ordenar = (a: { av: ReturnType<typeof avaliar> }, b: { av: ReturnType<typeof avaliar> }) =>
      Number(a.av.semSolucao) - Number(b.av.semSolucao) ||
      (b.av.diretosPrior - b.av.totalPrior) - (a.av.diretosPrior - a.av.totalPrior) ||
      a.av.horasPrior - b.av.horasPrior;
    const estoque = ESTOQUE
      .map((e) => ({ modelo: MODELOS.find((m) => m.id === e.modelo)!, estoque: e }))
      .filter((o) => o.modelo && serve(o.modelo))
      .map((o) => ({ o: o as Opcao, av: avaliar(o) }));
    const dentro = estoque.filter((x) => !orcamentoBRL || precoBRL(x.o.estoque!, p) <= orcamentoBRL).sort(ordenar);
    const acima = estoque
      .filter((x) => orcamentoBRL && precoBRL(x.o.estoque!, p) > orcamentoBRL && precoBRL(x.o.estoque!, p) <= orcamentoBRL * 1.3)
      .sort((a, b) => precoBRL(a.o.estoque!, p) - precoBRL(b.o.estoque!, p));
    const noEstoque = new Set(dentro.map((x) => x.o.modelo.id));
    const mercado = MODELOS.filter((m) => serve(m) && !noEstoque.has(m.id))
      .map((m) => ({ o: { modelo: m } as Opcao, av: avaliar({ modelo: m }) }))
      .sort(ordenar);
    // Estoque tem preferência em condições equivalentes (mesma cobertura direta e sem rota a planejar).
    const melhorMercado = mercado[0];
    const equivalente = (a?: { av: ReturnType<typeof avaliar> }, b?: { av: ReturnType<typeof avaliar> }) =>
      !!a && (!b || (!a.av.semSolucao && a.av.diretosPrior >= b.av.diretosPrior) || (a.av.semSolucao === b.av.semSolucao && a.av.diretosPrior === b.av.diretosPrior));
    const principal = equivalente(dentro[0], melhorMercado) ? dentro[0] : melhorMercado || dentro[0];
    const resto = [...dentro, ...mercado].filter((x) => x !== principal && !x.av.semSolucao);
    const economia = resto.length ? resto.reduce((a, b) => (b.av.chHora < a.av.chHora ? b : a)) : undefined;
    return { dentro, acima, mercado, principal, economia };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotaOk, base, destinos, tipo, nPax, orcamentoBRL, p, lista, ajustes]);

  useEffect(() => {
    if (!resultado || comp.some(Boolean)) return;
    const top = [resultado.principal, ...resultado.dentro, ...resultado.mercado]
      .filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 3).map((x) => chaveOpcao(x!.o));
    setComp([top[0] || '', top[1] || '', top[2] || '']);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado]);

  const todasOpcoes: Opcao[] = useMemo(() => [
    ...ESTOQUE.map((e) => ({ modelo: MODELOS.find((m) => m.id === e.modelo)!, estoque: e })).filter((o) => o.modelo),
    ...MODELOS.map((m) => ({ modelo: m })),
  ], []);
  const porChave = (k: string) => todasOpcoes.find((o) => chaveOpcao(o) === k);

  const selM = sel ? ajustado(sel.modelo) : null;
  const trSel = sel && base && selM ? trechos(selM, base, destinos, p, lista) : [];
  const res = selM ? anual(selM, trSel, p) : null;

  const escolher = (o: Opcao) => {
    setSel(o);
    setEnviado(false);
    const princ = resultado?.principal?.o;
    const outros = [princ, resultado?.economia?.o].filter((x): x is Opcao => !!x && chaveOpcao(x) !== chaveOpcao(o));
    setComp([chaveOpcao(o), outros[0] ? chaveOpcao(outros[0]) : '', outros[1] ? chaveOpcao(outros[1]) : '']);
    setTimeout(() => detalheRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const resumoTexto = () => {
    if (!sel || !base || !res) return '';
    const rotas = trSel.map((t) => `${base[0]} → ${t.dest[0]} (${nomeFreq(t.freq).toLowerCase()})`).join('; ');
    const prazo = { ate3: 'até 3 meses', '3a6': 'entre 3 e 6 meses', mais6: 'mais de 6 meses', pesquisa: 'estou pesquisando' }[lead.prazo] || '';
    return [
      'Olá! Fiz uma simulação no site da P.L.A Aviation e quero o relatório completo da missão.',
      `Nome: ${lead.nome}`,
      lead.email ? `E-mail: ${lead.email}` : '',
      `Rotas: ${rotas}`,
      `Passageiros: ${nPax || 'não informado'} · Tipo: ${TIPOS.find((t) => t.id === tipo)!.nome}`,
      orcamentoBRL ? `Investimento máximo: ${moeda === 'USD' ? 'US$ ' + Number(investimento.replace(/\D/g, '')).toLocaleString('pt-BR') : fmtBRL(orcamentoBRL)}` : '',
      `Aeronave simulada: ${sel.estoque ? sel.estoque.titulo + ' (estoque P.L.A)' : sel.modelo.nome + ' (busca no mercado)'}`,
      `Custo anual estimado: ${fmtBRL(res.total)} (${fmtNum(res.horas)} h/ano)`,
      lead.horas ? `Horas de voo por ano: ${lead.horas}` : '',
      prazo ? `Prazo de compra: ${prazo}` : '',
      lead.obs ? `Observações: ${lead.obs}` : '',
    ].filter(Boolean).join('\n');
  };

  const pedirRelatorio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead.nome.trim() || lead.whats.replace(/\D/g, '').length < 10 || !lead.ok) return;
    const w = window as unknown as { fbq?: (...a: unknown[]) => void };
    w.fbq?.('track', 'Lead', { content_name: 'Simulador de missão' });
    window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(resumoTexto())}`, '_blank');
    setEnviado(true);
  };

  const Card = ({ x, selo }: { x: { o: Opcao; av: ReturnType<typeof avaliar> }; selo?: string }) => {
    const { o, av } = x;
    const m = ajustado(o.modelo);
    const princ = resultado?.principal;
    const ativo = sel && chaveOpcao(sel) === chaveOpcao(o);
    const itens: string[] = [];
    itens.push(av.diretosPrior === av.totalPrior
      ? `Cobre ${av.totalPrior} de ${av.totalPrior} trecho${av.totalPrior > 1 ? 's' : ''} prioritário${av.totalPrior > 1 ? 's' : ''} sem parada`
      : `Parada técnica em ${av.totalPrior - av.diretosPrior} de ${av.totalPrior} trecho${av.totalPrior > 1 ? 's' : ''} prioritário${av.totalPrior > 1 ? 's' : ''}`);
    av.tr.filter((t) => !t.direto).forEach((t) => itens.push(t.parada ? `Parada sugerida em ${nomeAp(t.parada)} (${t.parada[0]}) a caminho de ${t.dest[0]}` : `${t.dest[0]}: mais de uma parada, rota a planejar`));
    if (o.estoque) itens.push('Disponível no estoque da P.L.A');
    if (princ && princ !== x) {
      if (o.estoque && princ.o.estoque) {
        const d = precoBRL(o.estoque, p) - precoBRL(princ.o.estoque, p);
        if (Math.abs(d) > 1000) itens.push(`${fmtBRL(Math.abs(d))} ${d < 0 ? 'a menos' : 'a mais'} no preço de compra`);
      }
      const dh = av.horasPrior - princ.av.horasPrior;
      if (Math.abs(dh) * 60 >= 5) itens.push(`${difMin(dh)} ${dh < 0 ? 'a menos' : 'a mais'} nos trechos prioritários`);
      const dc = av.combPrior - princ.av.combPrior;
      if (Math.abs(dc) >= 50) itens.push(`${fmtBRL(Math.abs(dc))} ${dc < 0 ? 'a menos' : 'a mais'} em combustível nesses trechos`);
    }
    const t1 = av.tr[0];
    return (
      <div className={`bg-white rounded-xl border overflow-hidden flex flex-col ${ativo ? 'border-[#A62116] ring-2 ring-[#A62116]/30' : 'border-neutral-200'}`}>
        {o.estoque ? (
          <img src={`/wa-catalogo/${o.estoque.slug}.jpg`} alt={o.estoque.titulo} className="w-full aspect-[4/3] object-cover" loading="lazy" />
        ) : (
          <div className="w-full aspect-[4/3] bg-neutral-900 flex flex-col items-center justify-center text-center px-4">
            <Plane className="w-10 h-10 text-white/70 mb-2" />
            <p className="text-white/80 text-sm">Fora do nosso estoque hoje</p>
            <p className="text-white text-sm font-semibold">A P.L.A busca no Brasil e nos EUA</p>
          </div>
        )}
        <div className="p-4 flex-1 flex flex-col">
          <p className="text-[11px] uppercase tracking-wider font-bold" style={{ color: VERMELHO }}>{selo ? `${selo} · ` : ''}{o.estoque ? 'Estoque P.L.A' : 'Busca no mercado'}</p>
          <h3 className="font-bold text-neutral-900 text-lg leading-tight mt-1">{tituloOpcao(o)}</h3>
          <p className="text-sm text-neutral-600 mt-1">{NOME_CATEGORIA[m.categoria]} · até {m.pax} passageiros · {fmtNum(m.alcance)} NM</p>
          <p className="text-sm mt-1">{o.estoque ? <><span className="text-neutral-600">Valor </span><b style={{ color: VERMELHO }}>{fmtPreco(o.estoque)}</b></> : <span className="text-neutral-600">Valor sob consulta</span>}</p>
          {t1 && <p className="flex items-center gap-1.5 text-sm text-neutral-700 mt-2"><Clock className="w-4 h-4 text-neutral-400" />{fmtHoras(t1.horas)} até {t1.dest[0]} · {fmtBRL(t1.combustivel)} de combustível</p>}
          <ul className="mt-2 space-y-1 text-sm text-neutral-700 list-disc pl-5">
            {itens.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <div className="mt-auto pt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => escolher(o)} className="flex-1 min-w-[8rem] text-white text-sm font-semibold rounded-md px-3 py-2" style={{ background: VERMELHO }}>Simular este modelo</button>
            {o.estoque?.siteId && <Link to={`/aircraft/${o.estoque.siteId}`} className="text-sm font-semibold rounded-md px-3 py-2 border border-neutral-300 text-neutral-800 hover:bg-neutral-50">Ver anúncio</Link>}
          </div>
        </div>
      </div>
    );
  };

  const statusOpcao = (o: Opcao) => {
    if (!base || !rotaOk) return '';
    const av = avaliar(o);
    if (o.estoque && orcamentoBRL && precoBRL(o.estoque, p) > orcamentoBRL) return ' · acima do orçamento';
    if (av.semSolucao) return ' · rota a planejar';
    if (av.paradas) return ' · com parada';
    return '';
  };

  const linha = (rot: string, vals: number[]) => (
    <tr className="border-b border-neutral-100">
      <td className="py-2 pr-2 text-neutral-600">{rot}</td>
      {vals.map((v, i) => <td key={i} className="py-2 px-2 text-right font-semibold text-neutral-900 whitespace-nowrap">{fmtBRL(v)}</td>)}
    </tr>
  );

  const compOpcoes = comp.map(porChave).filter((o): o is Opcao => !!o);
  const compDados = base ? compOpcoes.map((o) => { const m = ajustado(o.modelo); const tr = trechos(m, base, destinos, p, lista); return { o, m, tr, an: anual(m, tr, p) }; }) : [];

  const listaPrincipal = resultado ? (() => {
    const itens = [...resultado.dentro, ...resultado.mercado];
    const inicio = resultado.principal ? [resultado.principal] : [];
    const demais = itens.filter((x) => x !== resultado.principal);
    return [...inicio, ...demais];
  })() : [];
  const visiveis = verMais ? listaPrincipal.slice(0, 18) : listaPrincipal.slice(0, 6);

  return (
    <div className="min-h-screen bg-neutral-100">
      <style>{`@media print{nav,footer,.no-print{display:none!important}body{background:#fff}}`}</style>
      <header className="bg-neutral-950 text-white pt-32 md:pt-36 pb-12">
        <div className="container mx-auto px-4 md:px-6">
          <Link to="/" className="no-print inline-flex items-center gap-2 text-white/70 hover:text-white text-sm mb-6"><ArrowLeft className="w-4 h-4" />Voltar</Link>
          <p className="uppercase tracking-[0.3em] text-xs text-white/60 flex items-center gap-3"><span className="w-10 h-0.5" style={{ background: VERMELHO }} />Simulador de missão</p>
          <h1 className="text-3xl md:text-5xl font-bold mt-3 max-w-3xl">Encontre a aeronave certa para as <span style={{ color: VERMELHO }}>suas</span> rotas.</h1>
          <p className="text-white/70 mt-4 max-w-2xl">Informe de onde você voa, para onde e com quantas pessoas. O simulador indica as aeronaves do nosso estoque e as que buscamos no Brasil e nos EUA, com mapa da missão, tempo de voo, combustível e custo anual estimado. Grátis.</p>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-6 py-8 grid gap-6 max-w-5xl">
        <div className="grid lg:grid-cols-2 gap-6">
          <Etapa n={1} titulo="Seu itinerário">
            <div className="grid gap-4">
              <div>
                <label className="text-sm font-semibold text-neutral-700">Base da aeronave</label>
                <p className="text-xs text-neutral-500 mb-1">Digite a cidade ou o código ICAO do aeródromo (ex.: São Paulo ou SBMT).</p>
                <CampoAeroporto lista={lista} valor={base} onChange={setBase} placeholder="Cidade ou ICAO" />
              </div>
              {destinos.map((d, i) => (
                <div key={i} className="grid sm:grid-cols-[1fr_10rem_auto] gap-2 items-end">
                  <div>
                    <label className="text-sm font-semibold text-neutral-700">{i === 0 ? 'Destino' : `Destino adicional ${i}`}</label>
                    <CampoAeroporto lista={lista} valor={d.ap} onChange={(ap) => setDestinos(destinos.map((x, j) => (j === i ? { ...x, ap } : x)))} placeholder="Cidade ou ICAO (ex.: Trancoso ou SBTV)" />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-neutral-700">Frequência</label>
                    <select value={d.freq} onChange={(e) => setDestinos(destinos.map((x, j) => (j === i ? { ...x, freq: e.target.value as FrequenciaId } : x)))} className="w-full border border-neutral-300 rounded-md px-3 py-2.5 bg-white text-neutral-900">
                      {FREQUENCIAS.map((f) => <option key={f.id} value={f.id}>{f.nome.split(' (')[0]}</option>)}
                    </select>
                  </div>
                  {destinos.length > 1 && <button type="button" onClick={() => setDestinos(destinos.filter((_, j) => j !== i))} className="h-11 px-2 text-neutral-400 hover:text-neutral-800" aria-label="Remover destino"><X className="w-5 h-5" /></button>}
                </div>
              ))}
              <p className="text-xs text-neutral-500 -mt-2">Frequente = 2 idas e voltas por mês · Mensal = 1 · Ocasional = 4 por ano. Os destinos frequentes são os trechos prioritários.</p>
              {destinos.length < 5 && <button type="button" onClick={() => setDestinos([...destinos, { ap: null, freq: 'ocasional' }])} className="inline-flex items-center gap-1 text-sm font-semibold w-fit" style={{ color: VERMELHO }}><Plus className="w-4 h-4" />Adicionar destino</button>}
            </div>
          </Etapa>

          <Etapa n={2} titulo="Perfil de compra">
            <div className="grid gap-4">
              <div>
                <label className="text-sm font-semibold text-neutral-700">Investimento máximo para compra</label>
                <div className="flex gap-2 mt-1">
                  <select value={moeda} onChange={(e) => setMoeda(e.target.value as 'BRL' | 'USD')} className="border border-neutral-300 rounded-md px-2 bg-white text-neutral-900"><option value="BRL">R$</option><option value="USD">US$</option></select>
                  <input inputMode="numeric" value={investimento} onChange={(e) => setInvestimento(e.target.value.replace(/\D/g, '') ? Number(e.target.value.replace(/\D/g, '')).toLocaleString('pt-BR') : '')} placeholder="Ex.: 3.500.000" className="w-full border border-neutral-300 rounded-md px-3 py-2.5 bg-white text-neutral-900" />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-neutral-700">Passageiros habituais</label>
                <input inputMode="numeric" value={pax} onChange={(e) => setPax(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="Ex.: 4" className="w-full mt-1 border border-neutral-300 rounded-md px-3 py-2.5 bg-white text-neutral-900" />
              </div>
              <div>
                <label className="text-sm font-semibold text-neutral-700">Tipo de aeronave</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {TIPOS.map((t) => (
                    <button key={t.id} type="button" onClick={() => setTipo(t.id)} className={`px-3 py-1.5 rounded-full text-sm border ${tipo === t.id ? 'text-white border-transparent bg-neutral-900' : 'border-neutral-300 text-neutral-700 bg-white'}`}>{t.nome}</button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={preencherExemplo} className="no-print inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 text-neutral-700 w-fit"><Wand2 className="w-4 h-4" />Preencher um exemplo</button>
            </div>
          </Etapa>
        </div>

        <Etapa n={3} titulo="Sugestões para sua missão">
          {!resultado ? (
            <p className="text-neutral-500">Escolha a base e pelo menos um destino para ver as aeronaves indicadas.</p>
          ) : (
            <div className="grid gap-5">
              <p className="text-sm text-neutral-600">
                {resultado.dentro.length} aeronave{resultado.dentro.length === 1 ? '' : 's'} do nosso estoque {resultado.dentro.length === 1 ? 'atende' : 'atendem'} ao seu perfil{orcamentoBRL ? ' dentro do orçamento' : ''}, e {resultado.mercado.length} modelo{resultado.mercado.length === 1 ? '' : 's'} podem ser buscados no mercado. A ordem considera voo direto nos trechos prioritários, paradas e tempo de voo; o estoque da P.L.A tem preferência.
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visiveis.map((x) => (
                  <Card key={chaveOpcao(x.o)} x={x} selo={x === resultado.principal ? 'Recomendação principal' : x === resultado.economia ? 'Opção para economizar' : undefined} />
                ))}
              </div>
              {listaPrincipal.length > 6 && (
                <button type="button" onClick={() => setVerMais(!verMais)} className="no-print text-sm font-semibold w-fit" style={{ color: VERMELHO }}>{verMais ? 'Mostrar menos' : `Ver mais opções (${Math.min(listaPrincipal.length, 18) - 6})`}</button>
              )}
              {resultado.acima.length > 0 && (
                <details className="border border-neutral-200 rounded-lg p-3">
                  <summary className="cursor-pointer text-sm font-semibold" style={{ color: VERMELHO }}>Opções do estoque um pouco acima do orçamento ({resultado.acima.length})</summary>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">{resultado.acima.map((x) => <Card key={chaveOpcao(x.o)} x={x} />)}</div>
                </details>
              )}
            </div>
          )}
        </Etapa>

        {compDados.length > 0 && base && (
          <section className="bg-white rounded-xl border border-neutral-200 p-5 md:p-6">
            <h2 className="text-lg font-bold text-neutral-900">Comparar aeronaves lado a lado</h2>
            <p className="text-sm text-neutral-500">Escolha até três modelos. Tempo inclui táxi, subida e descida; custo da viagem inclui combustível, reserva de motor e manutenção.</p>
            <div className="grid sm:grid-cols-3 gap-3 mt-4 no-print">
              {[0, 1, 2].map((i) => (
                <label key={i} className="grid gap-1 min-w-0 text-sm font-semibold text-neutral-700">Aeronave {i + 1}
                  <select value={comp[i]} onChange={(e) => setComp(comp.map((c, j) => (j === i ? e.target.value : c)))} className="w-full min-w-0 border border-neutral-300 rounded-md px-2 py-2 text-sm font-normal bg-white text-neutral-900">
                    <option value="">Selecione um modelo</option>
                    <optgroup label="Estoque P.L.A">
                      {todasOpcoes.filter((o) => o.estoque).map((o) => <option key={chaveOpcao(o)} value={chaveOpcao(o)}>{tituloOpcao(o)}{statusOpcao(o)}</option>)}
                    </optgroup>
                    <optgroup label="Busca no mercado">
                      {todasOpcoes.filter((o) => !o.estoque).map((o) => <option key={chaveOpcao(o)} value={chaveOpcao(o)}>{tituloOpcao(o)}{statusOpcao(o)}</option>)}
                    </optgroup>
                  </select>
                </label>
              ))}
            </div>
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-sm min-w-[40rem] border border-neutral-200">
                <thead>
                  <tr className="bg-neutral-50 text-left">
                    <th className="p-2 w-40">Critério</th>
                    {compDados.map((c) => <th key={chaveOpcao(c.o)} className="p-2">{tituloOpcao(c.o)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-neutral-200 align-top">
                    <td className="p-2 font-semibold">Compra</td>
                    {compDados.map((c) => (
                      <td key={chaveOpcao(c.o)} className="p-2">
                        {c.o.estoque ? <><b>{fmtPreco(c.o.estoque)}</b> · estoque P.L.A{orcamentoBRL ? <span className="block text-xs text-neutral-500">{(() => { const d = orcamentoBRL - precoBRL(c.o.estoque, p); return `${fmtBRL(Math.abs(d))} ${d >= 0 ? 'abaixo' : 'acima'} do orçamento`; })()}</span> : null}</> : <>Sob consulta · busca no mercado</>}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-neutral-200 align-top">
                    <td className="p-2 font-semibold">Perfil</td>
                    {compDados.map((c) => <td key={chaveOpcao(c.o)} className="p-2">{NOME_CATEGORIA[c.m.categoria]} · {c.m.pax} pax · {c.m.kt} kt · {fmtNum(c.m.alcance)} NM</td>)}
                  </tr>
                  {compDados[0].tr.map((t, ti) => (
                    <tr key={t.dest[0]} className="border-t border-neutral-200 align-top">
                      <td className="p-2"><b>{nomeAp(t.dest)} ({t.dest[0]})</b><span className="block text-xs text-neutral-500">{nomeFreq(t.freq)}</span></td>
                      {compDados.map((c) => {
                        const x = c.tr[ti];
                        return (
                          <td key={chaveOpcao(c.o)} className="p-2">
                            <span className={x.direto ? 'text-[#1f7a4d]' : x.parada ? 'text-[#1d5fa8]' : 'text-[#A62116]'}>{x.direto ? 'Direto pelo alcance de referência' : x.parada ? `Parada sugerida em ${nomeAp(x.parada)} (${x.parada[0]})` : 'Mais de uma parada'}</span>
                            <span className="block">{fmtHoras(x.horas)} · {fmtNum(x.litros)} L</span>
                            <span className="block text-neutral-600">{fmtBRL(x.combustivel)} combustível · {fmtBRL(x.custo)} total</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr className="border-t border-neutral-200">
                    <td className="p-2 font-semibold">Custo variável por hora</td>
                    {compDados.map((c) => <td key={chaveOpcao(c.o)} className="p-2">{fmtBRL(c.an.ch.total)}</td>)}
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="p-2 font-semibold">Custo anual estimado</td>
                    {compDados.map((c) => <td key={chaveOpcao(c.o)} className="p-2"><b style={{ color: VERMELHO }}>{fmtBRL(c.an.total)}</b><span className="block text-xs text-neutral-500">{fmtNum(c.an.horas)} h/ano · {fmtBRL(c.an.porHora)}/h na média</span></td>)}
                  </tr>
                  <tr className="border-t border-neutral-200 no-print">
                    <td className="p-2 font-semibold">Detalhes</td>
                    {compDados.map((c) => (
                      <td key={chaveOpcao(c.o)} className="p-2">
                        <button type="button" onClick={() => escolher(c.o)} className="underline underline-offset-4 font-semibold" style={{ color: VERMELHO }}>Simular</button>
                        {c.o.estoque?.siteId && <> · <Link to={`/aircraft/${c.o.estoque.siteId}`} className="underline underline-offset-4">Ver anúncio</Link></>}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {sel && selM && base && res && (
          <div ref={detalheRef} className="grid gap-6 scroll-mt-24">
            <section className="bg-white rounded-xl border border-neutral-200 p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-neutral-500">Simulação</p>
                  <h2 className="text-2xl font-bold text-neutral-900">{tituloOpcao(sel)}</h2>
                  <p className="text-sm text-neutral-500">{NOME_CATEGORIA[selM.categoria]} · até {selM.pax} passageiros com 1 piloto · {fmtNum(selM.alcance)} NM de alcance de referência</p>
                </div>
                <span className={`text-xs font-semibold rounded-full px-3 py-1 border ${trSel.every((t) => t.direto) ? 'text-[#1f7a4d] border-[#1f7a4d]/40' : trSel.some((t) => t.semSolucao) ? 'text-[#A62116] border-[#A62116]/40' : 'text-[#1d5fa8] border-[#1d5fa8]/40'}`}>
                  {trSel.every((t) => t.direto) ? 'Todos os trechos diretos' : trSel.some((t) => t.semSolucao) ? 'Rota a planejar' : 'Atende com parada técnica'}
                </span>
              </div>

              <div className="grid lg:grid-cols-[1.2fr_1fr] gap-5 mt-5">
                <div className="border border-neutral-200 rounded-xl p-4">
                  <h3 className="font-semibold text-neutral-900 flex items-center gap-2"><MapPin className="w-4 h-4" />Mapa da missão</h3>
                  <p className="text-xs text-neutral-500 mb-3">Base: {nomeAp(base)} ({base[0]}). Raio de referência: {fmtNum(selM.alcance)} NM.</p>
                  <MapaMissao base={base} tr={trSel} alcance={selM.alcance} />
                  <p className="text-xs text-neutral-500 mt-3">Um trecho por vez, com origem na base. Raio sujeito a carga, vento e pista. Cartografia: Natural Earth.</p>
                </div>
                <div className="border border-neutral-200 rounded-xl p-4">
                  <h3 className="font-semibold text-neutral-900 flex items-center gap-2"><Fuel className="w-4 h-4" />Tempo e combustível</h3>
                  <p className="text-sm text-neutral-700 mt-2"><b>{selM.combustivel === 'QAV' ? 'QAV / Jet A' : 'AVGAS'} · {fmtBRL(selM.combustivel === 'QAV' ? p.qav : p.avgas, 2)}/L</b></p>
                  <p className="text-xs text-neutral-500">Preço de referência no aeroporto (dez/2026). Ajustável abaixo.</p>
                  <div className="rounded-lg bg-neutral-100 p-3 mt-3">
                    <p className="text-sm text-neutral-600">Combustível por hora · {fmtNum(res.ch.litrosH)} L/h</p>
                    <p className="text-xl font-bold" style={{ color: VERMELHO }}>{fmtBRL(res.ch.combustivel)}</p>
                  </div>
                  <div className="grid gap-2 mt-2">
                    {trSel.map((t) => (
                      <div key={t.dest[0]} className="rounded-lg bg-neutral-100 p-3 text-sm">
                        <p className="font-semibold text-neutral-900">{base[0]} → {t.parada ? `${t.parada[0]} → ` : ''}{t.dest[0]} · {fmtNum(t.nmVoado)} NM</p>
                        <p className="text-neutral-700">{fmtHoras(t.horas)} · {fmtNum(t.litros)} L · {fmtBRL(t.combustivel)}</p>
                        <p className={t.direto ? 'text-[#1f7a4d]' : t.parada ? 'text-[#1d5fa8]' : 'text-[#A62116]'}>{t.direto ? 'Voo direto pelo alcance de referência' : t.parada ? `Parada técnica sugerida em ${nomeAp(t.parada)} (${t.parada[0]})` : 'Mais de uma parada: rota a planejar com a P.L.A'}</p>
                      </div>
                    ))}
                  </div>
                  <details className="mt-3 no-print">
                    <summary className="cursor-pointer text-sm font-semibold" style={{ color: VERMELHO }}>Ajustar hipóteses de cruzeiro</summary>
                    <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                      <label className="grid gap-1 text-neutral-600">Velocidade (kt)
                        <input type="number" value={selM.kt} onChange={(e) => setAjustes({ ...ajustes, [selM.id]: { kt: Number(e.target.value) || 1, gph: selM.gph } })} className="border border-neutral-300 rounded-md px-2 py-1.5 text-neutral-900" />
                      </label>
                      <label className="grid gap-1 text-neutral-600">Consumo (gal/h)
                        <input type="number" step="0.5" value={selM.gph} onChange={(e) => setAjustes({ ...ajustes, [selM.id]: { kt: selM.kt, gph: Number(e.target.value) || 0 } })} className="border border-neutral-300 rounded-md px-2 py-1.5 text-neutral-900" />
                      </label>
                    </div>
                    {ajustes[selM.id] && <button type="button" onClick={() => { const a = { ...ajustes }; delete a[selM.id]; setAjustes(a); }} className="text-xs underline mt-2 text-neutral-600">Voltar à referência do fabricante</button>}
                  </details>
                  <p className="text-xs text-neutral-500 mt-3">Sem vento. Rota 5% maior que a linha reta, mais táxi, subida e descida. Aeroporto de escala, combustível disponível, carga, pista e reservas precisam de validação operacional.</p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3 mt-6">
                <div className="rounded-lg bg-neutral-950 text-white p-4"><p className="text-xs uppercase tracking-wider text-white/60">Custo anual estimado</p><p className="text-2xl font-bold mt-1">{fmtBRL(res.total)}</p><p className="text-xs text-white/60 mt-1">{fmtNum(res.horas)} horas de voo por ano</p></div>
                <div className="rounded-lg bg-neutral-100 p-4"><p className="text-xs uppercase tracking-wider text-neutral-500">Média por hora de voo</p><p className="text-2xl font-bold text-neutral-900 mt-1">{fmtBRL(res.porHora)}</p><p className="text-xs text-neutral-500 mt-1">fixos + variáveis ÷ horas</p></div>
                <div className="rounded-lg bg-neutral-100 p-4"><p className="text-xs uppercase tracking-wider text-neutral-500">Custo variável por hora</p><p className="text-2xl font-bold text-neutral-900 mt-1">{fmtBRL(res.ch.total)}</p><p className="text-xs text-neutral-500 mt-1">combustível, motor e manutenção</p></div>
              </div>

              <h3 className="font-semibold text-neutral-900 mt-6 mb-2">Custos de operação no ano</h3>
              <div className="grid md:grid-cols-[1fr_16rem] gap-6 items-start">
                <table className="w-full text-sm">
                  <tbody>
                    {linha('Hangar', [res.fixos.hangar])}
                    {linha('Seguro', [res.fixos.seguro])}
                    {linha(`Tripulação${p.comPiloto ? '' : ' (piloto proprietário)'}`, [res.fixos.tripulacao])}
                    {linha('Treinamento', [res.fixos.treinamento])}
                    {linha('Gestão', [res.fixos.gestao])}
                    {linha('Inspeção anual + CVA', [res.fixos.inspecao])}
                    {linha('Combustível', [res.variaveis.combustivel])}
                    {linha('Reserva de revisão do motor', [res.variaveis.reserva])}
                    {linha('Manutenção por hora', [res.variaveis.manut])}
                    <tr><td className="py-2 font-bold text-neutral-900">Total no ano</td><td className="py-2 px-2 text-right font-bold" style={{ color: VERMELHO }}>{fmtBRL(res.total)}</td></tr>
                  </tbody>
                </table>
                <div>
                  {(() => {
                    const partes = [
                      { n: 'Fixos', v: res.totalFixos, c: '#1c1c1c' },
                      { n: 'Combustível', v: res.variaveis.combustivel, c: VERMELHO },
                      { n: 'Motor', v: res.variaveis.reserva, c: '#c9786f' },
                      { n: 'Manutenção', v: res.variaveis.manut, c: '#9a9a9a' },
                    ];
                    return (
                      <>
                        <div className="flex h-4 rounded-full overflow-hidden">
                          {partes.map((x) => <div key={x.n} style={{ width: `${(x.v / res.total) * 100}%`, background: x.c }} title={`${x.n}: ${fmtBRL(x.v)}`} />)}
                        </div>
                        <ul className="mt-3 space-y-1 text-sm">
                          {partes.map((x) => <li key={x.n} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: x.c }} />{x.n}</span><span className="font-semibold">{fmtNum((x.v / res.total) * 100)}%</span></li>)}
                        </ul>
                      </>
                    );
                  })()}
                </div>
              </div>

              <button type="button" onClick={() => setVerPremissas(!verPremissas)} className="no-print mt-4 inline-flex items-center gap-2 text-sm font-semibold" style={{ color: VERMELHO }}><SlidersHorizontal className="w-4 h-4" />Ajustar premissas</button>
              {verPremissas && (
                <div className="no-print grid sm:grid-cols-4 gap-3 mt-3 text-sm">
                  {([['avgas', 'AVGAS (R$/L)'], ['qav', 'QAV (R$/L)'], ['dolar', 'Dólar (R$)']] as const).map(([k, rot]) => (
                    <label key={k} className="grid gap-1 text-neutral-600">{rot}<input type="number" step="0.01" value={p[k]} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) || 0 })} className="border border-neutral-300 rounded-md px-2 py-1.5 text-neutral-900" /></label>
                  ))}
                  <label className="flex items-center gap-2 text-neutral-700 mt-5"><input type="checkbox" checked={p.comPiloto} onChange={(e) => setP({ ...p, comPiloto: e.target.checked })} />Com piloto contratado</label>
                </div>
              )}
              <p className="text-xs text-neutral-500 mt-4">Valores de referência para orientação, não constituem proposta. Desempenho conforme dados públicos do fabricante; custos fixos e de manutenção são médias de mercado e variam com a aeronave, o uso e a oficina. Combustível: AVGAS {fmtBRL(p.avgas, 2)}/L e QAV {fmtBRL(p.qav, 2)}/L; dólar {fmtBRL(p.dolar, 2)}.</p>
            </section>

            <section className="no-print bg-neutral-950 text-white rounded-xl p-5 md:p-6">
              <h2 className="text-xl font-bold">Solicitar relatório completo da missão</h2>
              <p className="text-white/70 text-sm mt-1">Um consultor da P.L.A revisa a simulação com os dados reais da aeronave e te envia a análise de custos de operação e as opções do estoque e do mercado que atendem às suas rotas. Modelo em análise: <b className="text-white">{tituloOpcao(sel)}</b>.</p>
              {enviado ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p className="text-white">Pronto! Abrimos o WhatsApp com o resumo da sua simulação. É só enviar a mensagem.</p>
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 bg-white text-neutral-900 rounded-md px-3 py-2 text-sm font-semibold"><Printer className="w-4 h-4" />Salvar esta simulação em PDF</button>
                </div>
              ) : (
                <form onSubmit={pedirRelatorio} className="grid md:grid-cols-2 gap-3 mt-4">
                  <input required value={lead.nome} onChange={(e) => setLead({ ...lead, nome: e.target.value })} placeholder="Nome ou empresa" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <input required inputMode="tel" value={lead.whats} onChange={(e) => setLead({ ...lead, whats: e.target.value })} placeholder="WhatsApp com DDD" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <input type="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} placeholder="E-mail (opcional)" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <input inputMode="numeric" value={lead.horas} onChange={(e) => setLead({ ...lead, horas: e.target.value.replace(/\D/g, '') })} placeholder="Horas de voo por ano (opcional)" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <select value={lead.prazo} onChange={(e) => setLead({ ...lead, prazo: e.target.value })} className="rounded-md px-3 py-2.5 text-neutral-900">
                    <option value="">Prazo de compra (opcional)</option>
                    <option value="ate3">Até 3 meses</option>
                    <option value="3a6">Entre 3 e 6 meses</option>
                    <option value="mais6">Mais de 6 meses</option>
                    <option value="pesquisa">Estou pesquisando</option>
                  </select>
                  <input value={lead.obs} onChange={(e) => setLead({ ...lead, obs: e.target.value })} placeholder="O que mais precisamos saber? (opcional)" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <label className="md:col-span-2 flex items-start gap-2 text-sm text-white/80"><input type="checkbox" required checked={lead.ok} onChange={(e) => setLead({ ...lead, ok: e.target.checked })} className="mt-1" />Quero enviar estes dados à P.L.A Aviation para receber retorno sobre esta simulação.</label>
                  <button type="submit" className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-md px-4 py-3 font-semibold" style={{ background: VERMELHO }}><MessageCircle className="w-4 h-4" />Enviar pelo WhatsApp</button>
                </form>
              )}
            </section>
          </div>
        )}

        {rotaOk && base && !sel && (
          <p className="text-sm text-neutral-500 flex items-center gap-2"><Route className="w-4 h-4" />Clique em "Simular este modelo" para ver o mapa da missão, o tempo de voo por trecho e o custo anual.</p>
        )}
      </main>
      <Footer />
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, X, Plane, Clock, Fuel, Route, Printer, MessageCircle, SlidersHorizontal } from 'lucide-react';
import Footer from './Footer';
import {
  Aeroporto, ESTOQUE, FIXOS, FREQUENCIAS, FrequenciaId, ItemEstoque, MODELOS, Modelo, NOME_CATEGORIA, PREMISSAS,
  TIPO_DA_CATEGORIA, Tipo, custoHora, fmtBRL, fmtHoras, fmtNum, fmtPreco, perna, precoBRL,
} from '../data/simulador';

const WHATS = '5519999737700';
const VERMELHO = '#A62116';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

type Destino = { ap: Aeroporto | null; freq: FrequenciaId };
type Opcao = { modelo: Modelo; estoque?: ItemEstoque };
type Premissas = typeof PREMISSAS & { comPiloto: boolean };

const TIPOS: { id: Tipo | 'todos'; nome: string }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'pistao', nome: 'Pistão' },
  { id: 'turboelice', nome: 'Turboélice' },
  { id: 'jato', nome: 'Jato' },
  { id: 'helicoptero', nome: 'Helicóptero' },
];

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

function rotulo(a: Aeroporto) {
  return `${a[0]} · ${a[2] || a[1]}${a[3] ? `/${a[3]}` : ''}`;
}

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
    const porNome = lista.filter((a) => !a[0].startsWith(up) && (norm(a[2]).includes(q) || norm(a[1]).includes(q) || norm(a[7]).includes(q)));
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
                <span className="text-neutral-900">{a[2] || a[1]}{a[3] ? `/${a[3]}` : ''}</span>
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

function anual(m: Modelo, base: Aeroporto, destinos: Destino[], p: Premissas) {
  const ch = custoHora(m, p);
  let horas = 0;
  const viagens = destinos.filter((d) => d.ap).map((d) => {
    const ida = perna(m, base, d.ap!, p);
    const volta = perna(m, d.ap!, base, p);
    const n = FREQUENCIAS.find((f) => f.id === d.freq)!.viagensAno;
    horas += (ida.horas + volta.horas) * n;
    return { ida, volta, n };
  });
  const f = FIXOS[m.categoria];
  const fixos = { hangar: f.hangar, seguro: f.seguro, tripulacao: p.comPiloto ? f.tripulacao : 0, treinamento: f.treinamento, gestao: f.gestao, inspecao: f.inspecao };
  const totalFixos = Object.values(fixos).reduce((a, b) => a + b, 0);
  const variaveis = { combustivel: ch.combustivel * horas, reserva: ch.reserva * horas, manut: ch.manut * horas };
  const totalVar = variaveis.combustivel + variaveis.reserva + variaveis.manut;
  const total = totalFixos + totalVar;
  return { ch, horas, viagens, fixos, totalFixos, variaveis, totalVar, total, porHora: horas ? total / horas : 0 };
}

export default function Simulador() {
  const lista = useAeroportos();
  const [base, setBase] = useState<Aeroporto | null>(null);
  const [destinos, setDestinos] = useState<Destino[]>([{ ap: null, freq: 'frequente' }]);
  const [moeda, setMoeda] = useState<'BRL' | 'USD'>('BRL');
  const [investimento, setInvestimento] = useState('');
  const [pax, setPax] = useState('');
  const [tipo, setTipo] = useState<Tipo | 'todos'>('todos');
  const [sel, setSel] = useState<Opcao | null>(null);
  const [comp, setComp] = useState<string>('');
  const [p, setP] = useState<Premissas>({ ...PREMISSAS, comPiloto: true });
  const [verPremissas, setVerPremissas] = useState(false);
  const [lead, setLead] = useState({ nome: '', whats: '', email: '' });
  const [enviado, setEnviado] = useState(false);
  const detalheRef = useRef<HTMLDivElement>(null);

  const rotaOk = !!base && destinos.some((d) => d.ap);
  const maiorPerna = useMemo(() => {
    if (!base) return 0;
    return Math.max(0, ...destinos.filter((d) => d.ap).map((d) => perna(MODELOS[0], base, d.ap!, p).nm));
  }, [base, destinos, p]);

  const orcamentoBRL = useMemo(() => {
    const v = Number(investimento.replace(/\D/g, ''));
    if (!v) return 0;
    return moeda === 'USD' ? v * p.dolar : v;
  }, [investimento, moeda, p.dolar]);
  const nPax = Number(pax) || 0;

  const { doEstoque, doMercado } = useMemo(() => {
    const serve = (m: Modelo) => (tipo === 'todos' || TIPO_DA_CATEGORIA[m.categoria] === tipo) && m.pax >= nPax;
    const doEstoque: Opcao[] = ESTOQUE
      .map((e) => ({ modelo: MODELOS.find((m) => m.id === e.modelo)!, estoque: e }))
      .filter((o) => o.modelo && serve(o.modelo) && (!orcamentoBRL || precoBRL(o.estoque, p) <= orcamentoBRL))
      .sort((a, b) => {
        const pa = maiorPerna && a.modelo.alcance < maiorPerna ? 1 : 0;
        const pb = maiorPerna && b.modelo.alcance < maiorPerna ? 1 : 0;
        return pa - pb || precoBRL(b.estoque!, p) - precoBRL(a.estoque!, p);
      });
    const noEstoque = new Set(doEstoque.map((o) => o.modelo.id));
    const doMercado: Opcao[] = MODELOS
      .filter((m) => serve(m) && !noEstoque.has(m.id))
      .sort((a, b) => {
        const pa = maiorPerna && a.alcance < maiorPerna ? 1 : 0;
        const pb = maiorPerna && b.alcance < maiorPerna ? 1 : 0;
        return pa - pb || custoHora(a, p).total - custoHora(b, p).total;
      })
      .map((modelo) => ({ modelo }));
    return { doEstoque, doMercado };
  }, [tipo, nPax, orcamentoBRL, maiorPerna, p]);

  const res = sel && base ? anual(sel.modelo, base, destinos, p) : null;
  const compModelo = MODELOS.find((m) => m.id === comp && m.id !== sel?.modelo.id);
  const resComp = compModelo && base ? anual(compModelo, base, destinos, p) : null;

  const escolher = (o: Opcao) => {
    setSel(o);
    setComp('');
    setEnviado(false);
    setTimeout(() => detalheRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const resumoTexto = () => {
    if (!sel || !base || !res) return '';
    const rotas = destinos.filter((d) => d.ap).map((d) => `${base[0]} → ${d.ap![0]} (${FREQUENCIAS.find((f) => f.id === d.freq)!.nome.split(' (')[0].toLowerCase()})`).join('; ');
    return [
      `${'Olá'}! Fiz uma simulação no site da P.L.A Aviation e quero o relatório completo.`,
      `Nome: ${lead.nome}`,
      lead.email ? `E-mail: ${lead.email}` : '',
      `Rotas: ${rotas}`,
      `Passageiros: ${nPax || 'não informado'} · Tipo: ${TIPOS.find((t) => t.id === tipo)!.nome}`,
      orcamentoBRL ? `Investimento máximo: ${moeda === 'USD' ? 'US$ ' + Number(investimento.replace(/\D/g, '')).toLocaleString('pt-BR') : fmtBRL(orcamentoBRL)}` : '',
      `Aeronave simulada: ${sel.estoque ? sel.estoque.titulo + ' (estoque P.L.A)' : sel.modelo.nome + ' (busca no mercado)'}`,
      compModelo ? `Comparando com: ${compModelo.nome}` : '',
      `Custo anual estimado: ${fmtBRL(res.total)} (${fmtNum(res.horas)} h/ano)`,
    ].filter(Boolean).join('\n');
  };

  const pedirRelatorio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead.nome.trim() || lead.whats.replace(/\D/g, '').length < 10) return;
    const w = window as unknown as { fbq?: (...a: unknown[]) => void };
    w.fbq?.('track', 'Lead', { content_name: 'Simulador de missão' });
    window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(resumoTexto())}`, '_blank');
    setEnviado(true);
  };

  const Card = ({ o }: { o: Opcao }) => {
    const m = o.modelo;
    const ch = custoHora(m, p);
    const ida = base && destinos.find((d) => d.ap) ? perna(m, base, destinos.find((d) => d.ap)!.ap!, p) : null;
    const ativo = sel?.modelo.id === m.id && sel?.estoque?.slug === o.estoque?.slug;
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
          <p className="text-xs uppercase tracking-wider text-neutral-500">{NOME_CATEGORIA[m.categoria]}{o.estoque ? ' · estoque P.L.A' : ''}</p>
          <h3 className="font-bold text-neutral-900 text-lg leading-tight">{o.estoque ? o.estoque.titulo : m.nome}</h3>
          {o.estoque && <p className="font-bold mt-1" style={{ color: VERMELHO }}>{fmtPreco(o.estoque)}</p>}
          <ul className="mt-3 space-y-1 text-sm text-neutral-700">
            <li className="flex items-center gap-2"><Plane className="w-4 h-4 text-neutral-400" />{m.kt} kt · {m.pax} passageiros · {m.combustivel}</li>
            {ida && <li className="flex items-center gap-2"><Clock className="w-4 h-4 text-neutral-400" />{fmtHoras(ida.horas)} até {ida.para[0]}{ida.paradas ? ` · ${ida.paradas} parada${ida.paradas > 1 ? 's' : ''}` : ' · direto'}</li>}
            <li className="flex items-center gap-2"><Fuel className="w-4 h-4 text-neutral-400" />{fmtBRL(ch.total)} por hora de voo</li>
          </ul>
          <div className="mt-auto pt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => escolher(o)} className="flex-1 min-w-[8rem] text-white text-sm font-semibold rounded-md px-3 py-2" style={{ background: VERMELHO }}>Simular este modelo</button>
            {o.estoque?.siteId && <Link to={`/aircraft/${o.estoque.siteId}`} className="text-sm font-semibold rounded-md px-3 py-2 border border-neutral-300 text-neutral-800 hover:bg-neutral-50">Ver anúncio</Link>}
          </div>
        </div>
      </div>
    );
  };

  const linha = (rot: string, v: number, v2?: number) => (
    <tr className="border-b border-neutral-100">
      <td className="py-2 text-neutral-600">{rot}</td>
      <td className="py-2 text-right font-semibold text-neutral-900">{fmtBRL(v)}</td>
      {v2 !== undefined && <td className="py-2 text-right font-semibold text-neutral-900">{fmtBRL(v2)}</td>}
    </tr>
  );

  return (
    <div className="min-h-screen bg-neutral-100">
      <style>{`@media print{nav,footer,.no-print{display:none!important}body{background:#fff}.print-only{display:block!important}}`}</style>
      <header className="bg-neutral-950 text-white pt-32 md:pt-36 pb-12">
        <div className="container mx-auto px-4 md:px-6">
          <Link to="/" className="no-print inline-flex items-center gap-2 text-white/70 hover:text-white text-sm mb-6"><ArrowLeft className="w-4 h-4" />Voltar</Link>
          <p className="uppercase tracking-[0.3em] text-xs text-white/60 flex items-center gap-3"><span className="w-10 h-0.5" style={{ background: VERMELHO }} />Simulador de missão</p>
          <h1 className="text-3xl md:text-5xl font-bold mt-3 max-w-3xl">Quanto custa, de verdade, voar o <span style={{ color: VERMELHO }}>seu</span> avião?</h1>
          <p className="text-white/70 mt-4 max-w-2xl">Informe sua rota e seu perfil. O simulador indica as aeronaves certas para a sua missão, do nosso estoque e do mercado no Brasil e nos EUA, com tempo de voo, combustível e custo anual estimado. Grátis.</p>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-6 py-8 grid gap-6 max-w-5xl">
        <Etapa n={1} titulo="Sua rota">
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-semibold text-neutral-700">Base da aeronave</label>
              <p className="text-xs text-neutral-500 mb-1">Digite a cidade ou o código ICAO do aeródromo (ex.: São Paulo ou SBMT).</p>
              <CampoAeroporto lista={lista} valor={base} onChange={setBase} placeholder="Cidade ou ICAO" />
            </div>
            {destinos.map((d, i) => (
              <div key={i} className="grid md:grid-cols-[1fr_16rem_auto] gap-2 items-end">
                <div>
                  <label className="text-sm font-semibold text-neutral-700">Destino {destinos.length > 1 ? i + 1 : ''}</label>
                  <CampoAeroporto lista={lista} valor={d.ap} onChange={(ap) => setDestinos(destinos.map((x, j) => (j === i ? { ...x, ap } : x)))} placeholder="Cidade ou ICAO (ex.: Trancoso ou SBTV)" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-neutral-700">Frequência</label>
                  <select value={d.freq} onChange={(e) => setDestinos(destinos.map((x, j) => (j === i ? { ...x, freq: e.target.value as FrequenciaId } : x)))} className="w-full border border-neutral-300 rounded-md px-3 py-2.5 bg-white text-neutral-900">
                    {FREQUENCIAS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                  </select>
                </div>
                {destinos.length > 1 && <button type="button" onClick={() => setDestinos(destinos.filter((_, j) => j !== i))} className="h-11 px-3 text-neutral-400 hover:text-neutral-800" aria-label="Remover destino"><X className="w-5 h-5" /></button>}
              </div>
            ))}
            {destinos.length < 5 && <button type="button" onClick={() => setDestinos([...destinos, { ap: null, freq: 'mensal' }])} className="inline-flex items-center gap-1 text-sm font-semibold w-fit" style={{ color: VERMELHO }}><Plus className="w-4 h-4" />Adicionar destino</button>}
            {rotaOk && base && (
              <div className="flex flex-wrap gap-2 text-sm">
                {destinos.filter((d) => d.ap).map((d) => (
                  <span key={d.ap![0]} className="inline-flex items-center gap-1 bg-neutral-100 rounded-full px-3 py-1 text-neutral-700"><Route className="w-4 h-4" />{base[0]} → {d.ap![0]}: {fmtNum(perna(MODELOS[0], base, d.ap!, p).nm)} NM</span>
                ))}
              </div>
            )}
          </div>
        </Etapa>

        <Etapa n={2} titulo="Perfil de compra">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-semibold text-neutral-700">Investimento máximo</label>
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
                  <button key={t.id} type="button" onClick={() => setTipo(t.id)} className={`px-3 py-1.5 rounded-full text-sm border ${tipo === t.id ? 'text-white border-transparent' : 'border-neutral-300 text-neutral-700 bg-white'}`} style={tipo === t.id ? { background: '#111' } : undefined}>{t.nome}</button>
                ))}
              </div>
            </div>
          </div>
        </Etapa>

        <Etapa n={3} titulo="Aeronaves para a sua missão">
          {!rotaOk ? (
            <p className="text-neutral-500">Escolha a base e pelo menos um destino para ver as aeronaves indicadas.</p>
          ) : (
            <div className="grid gap-8">
              <div>
                <h3 className="font-semibold text-neutral-900 mb-3">Do nosso estoque</h3>
                {doEstoque.length ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{doEstoque.slice(0, 6).map((o) => <Card key={o.estoque!.slug} o={o} />)}</div>
                ) : (
                  <p className="text-neutral-500 text-sm">Nenhuma aeronave do estoque atende a esse perfil hoje. Veja abaixo os modelos que a P.L.A pode buscar para você.</p>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 mb-1">Modelos que buscamos no mercado</h3>
                <p className="text-sm text-neutral-500 mb-3">Fora do nosso estoque hoje: a P.L.A localiza a aeronave no Brasil ou nos EUA e cuida da compra e da importação.</p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{doMercado.slice(0, 6).map((o) => <Card key={o.modelo.id} o={o} />)}</div>
              </div>
              {maiorPerna > 0 && <p className="text-xs text-neutral-500">Modelos cujo alcance não cobre a maior perna ({fmtNum(maiorPerna)} NM) aparecem por último e com parada técnica.</p>}
            </div>
          )}
        </Etapa>

        {sel && base && res && (
          <div ref={detalheRef} className="grid gap-6 scroll-mt-24">
            <section className="bg-white rounded-xl border border-neutral-200 p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-neutral-500">Simulação</p>
                  <h2 className="text-2xl font-bold text-neutral-900">{sel.estoque ? sel.estoque.titulo : sel.modelo.nome}</h2>
                  <p className="text-sm text-neutral-500">{NOME_CATEGORIA[sel.modelo.categoria]} · {sel.modelo.kt} kt · {fmtNum(sel.modelo.gph)} gal/h ({fmtNum(sel.modelo.gph * p.litrosPorGalao)} L/h) de {sel.modelo.combustivel} · alcance de referência {fmtNum(sel.modelo.alcance)} NM</p>
                </div>
                <div className="no-print flex items-center gap-2">
                  <label className="text-sm text-neutral-600">Comparar com</label>
                  <select value={comp} onChange={(e) => setComp(e.target.value)} className="border border-neutral-300 rounded-md px-2 py-1.5 text-sm bg-white text-neutral-900 max-w-[14rem]">
                    <option value="">nenhum</option>
                    {MODELOS.filter((m) => m.id !== sel.modelo.id).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                  </select>
                </div>
              </div>

              <h3 className="font-semibold text-neutral-900 mt-6 mb-2">Tempo e combustível por trecho (só ida)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[34rem]">
                  <thead><tr className="text-left text-xs uppercase tracking-wider text-neutral-500 border-b border-neutral-200"><th className="py-2">Trecho</th><th className="py-2">Distância</th><th className="py-2">Tempo</th><th className="py-2">Combustível</th><th className="py-2 text-right">Custo da viagem*</th></tr></thead>
                  <tbody>
                    {res.viagens.map(({ ida }) => (
                      <tr key={ida.para[0]} className="border-b border-neutral-100">
                        <td className="py-2 font-semibold text-neutral-900">{ida.de[0]} → {ida.para[0]}</td>
                        <td className="py-2 text-neutral-700">{fmtNum(ida.nm)} NM</td>
                        <td className="py-2 text-neutral-700">{fmtHoras(ida.horas)}{ida.paradas ? ` (${ida.paradas} parada${ida.paradas > 1 ? 's' : ''})` : ''}</td>
                        <td className="py-2 text-neutral-700">{fmtNum(ida.litros)} L · {fmtBRL(ida.combustivel)}</td>
                        <td className="py-2 text-right font-semibold text-neutral-900">{fmtBRL(ida.custo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-neutral-500 mt-2">* Combustível + reserva de revisão do motor + manutenção por hora. Rota real estimada 5% maior que a linha reta, mais táxi, subida e descida; sem vento. Paradas técnicas quando o trecho passa do alcance de referência.</p>

              <div className="grid md:grid-cols-3 gap-3 mt-6">
                <div className="rounded-lg bg-neutral-950 text-white p-4"><p className="text-xs uppercase tracking-wider text-white/60">Custo anual estimado</p><p className="text-2xl font-bold mt-1">{fmtBRL(res.total)}</p><p className="text-xs text-white/60 mt-1">{fmtNum(res.horas)} horas de voo por ano</p></div>
                <div className="rounded-lg bg-neutral-100 p-4"><p className="text-xs uppercase tracking-wider text-neutral-500">Média por hora de voo</p><p className="text-2xl font-bold text-neutral-900 mt-1">{fmtBRL(res.porHora)}</p><p className="text-xs text-neutral-500 mt-1">fixos + variáveis ÷ horas</p></div>
                <div className="rounded-lg bg-neutral-100 p-4"><p className="text-xs uppercase tracking-wider text-neutral-500">Custo variável por hora</p><p className="text-2xl font-bold text-neutral-900 mt-1">{fmtBRL(res.ch.total)}</p><p className="text-xs text-neutral-500 mt-1">combustível, motor e manutenção</p></div>
              </div>

              <h3 className="font-semibold text-neutral-900 mt-6 mb-2">Detalhamento do ano{resComp ? ` · ${sel.modelo.nome} × ${compModelo!.nome}` : ''}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  {resComp && <thead><tr className="text-xs uppercase tracking-wider text-neutral-500 border-b border-neutral-200"><th></th><th className="py-2 text-right">{sel.modelo.nome}</th><th className="py-2 text-right">{compModelo!.nome}</th></tr></thead>}
                  <tbody>
                    {linha('Hangar', res.fixos.hangar, resComp?.fixos.hangar)}
                    {linha('Seguro', res.fixos.seguro, resComp?.fixos.seguro)}
                    {linha('Tripulação', res.fixos.tripulacao, resComp?.fixos.tripulacao)}
                    {linha('Treinamento', res.fixos.treinamento, resComp?.fixos.treinamento)}
                    {linha('Gestão', res.fixos.gestao, resComp?.fixos.gestao)}
                    {linha('Inspeção anual + CVA', res.fixos.inspecao, resComp?.fixos.inspecao)}
                    {linha('Combustível', res.variaveis.combustivel, resComp?.variaveis.combustivel)}
                    {linha('Reserva de revisão do motor', res.variaveis.reserva, resComp?.variaveis.reserva)}
                    {linha('Manutenção por hora', res.variaveis.manut, resComp?.variaveis.manut)}
                    <tr><td className="py-2 font-bold text-neutral-900">Total no ano</td><td className="py-2 text-right font-bold" style={{ color: VERMELHO }}>{fmtBRL(res.total)}</td>{resComp && <td className="py-2 text-right font-bold" style={{ color: VERMELHO }}>{fmtBRL(resComp.total)}</td>}</tr>
                    {resComp && <tr><td className="py-1 text-neutral-500">Horas de voo no ano</td><td className="py-1 text-right text-neutral-700">{fmtNum(res.horas)} h</td><td className="py-1 text-right text-neutral-700">{fmtNum(resComp.horas)} h</td></tr>}
                  </tbody>
                </table>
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
              <p className="text-xs text-neutral-500 mt-4">Valores de referência para orientação, não constituem proposta. Desempenho conforme dados públicos do fabricante; custos fixos e de manutenção são médias de mercado e variam com a aeronave, o uso e a oficina. Preços de combustível: AVGAS {fmtBRL(p.avgas, 2)}/L e QAV {fmtBRL(p.qav, 2)}/L (dez/2026); dólar {fmtBRL(p.dolar, 2)}.</p>
            </section>

            <section className="no-print bg-neutral-950 text-white rounded-xl p-5 md:p-6">
              <h2 className="text-xl font-bold">Receba o relatório completo da sua missão</h2>
              <p className="text-white/70 text-sm mt-1">Um consultor da P.L.A revisa a simulação com os dados reais da aeronave e te envia o relatório pelo WhatsApp, com as opções do estoque e do mercado que atendem a sua rota.</p>
              {enviado ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p className="text-white">Pronto! Abrimos o WhatsApp com o resumo da sua simulação. É só enviar a mensagem.</p>
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 bg-white text-neutral-900 rounded-md px-3 py-2 text-sm font-semibold"><Printer className="w-4 h-4" />Salvar esta simulação em PDF</button>
                </div>
              ) : (
                <form onSubmit={pedirRelatorio} className="grid md:grid-cols-[1fr_1fr_1fr_auto] gap-3 mt-4">
                  <input required value={lead.nome} onChange={(e) => setLead({ ...lead, nome: e.target.value })} placeholder="Nome ou empresa" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <input required inputMode="tel" value={lead.whats} onChange={(e) => setLead({ ...lead, whats: e.target.value })} placeholder="WhatsApp com DDD" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <input type="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} placeholder="E-mail (opcional)" className="rounded-md px-3 py-2.5 text-neutral-900" />
                  <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 font-semibold" style={{ background: VERMELHO }}><MessageCircle className="w-4 h-4" />Pedir relatório</button>
                </form>
              )}
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

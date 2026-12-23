import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, ShieldCheck, AlertTriangle, XCircle, CheckCircle2, Printer, FileSearch, MessageCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Footer from './Footer';

type Reg = {
  mo: string; fa: string; an: string; se: string; ti: string; po: string; mt: string; qm: string;
  as: string; pm: string; ca: string; cat: string; cva: string; in: string; cn: boolean; mc: string; gv: number; op: string;
};
type Shard = { a: Record<string, Reg>; da: Record<string, [string, string, string][]> };
type Nivel = 'ok' | 'atencao' | 'alerta';
type Ponto = { nivel: Nivel; titulo: string; texto: string };

const WHATS = '5519999737700';
const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const fmtData = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—');
const cap = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

function analisar(r: Reg, das: number): Ponto[] {
  const p: Ponto[] = [];
  const hoje = new Date();
  const codigo = r.in || '';

  if (r.cn || codigo.startsWith('M')) {
    p.push({ nivel: 'alerta', titulo: 'Matrícula cancelada no RAB', texto: r.mc ? `Motivo informado: ${cap(r.mc)}.` : 'Esta matrícula não está ativa.' });
  } else if (codigo === 'R') {
    p.push({ nivel: 'alerta', titulo: 'Marcas apenas reservadas', texto: 'A matrícula está reservada e ainda não corresponde a uma aeronave registrada e ativa.' });
  } else if (codigo && codigo !== 'N' && codigo !== 'Z') {
    p.push({ nivel: 'alerta', titulo: `Consta restrição ou interdição no RAB (código ${codigo})`, texto: 'A aeronave não pode voar até a pendência ser resolvida. Peça ao vendedor o motivo e o documento de baixa.' });
  } else {
    p.push({ nivel: 'ok', titulo: 'Situação no RAB sem interdição', texto: codigo === 'Z' ? 'Registro ativo (aeronave experimental / CAVE).' : 'Registro ativo e sem interdição.' });
  }

  if (!r.cn && codigo !== 'R') {
    if (!r.cva) {
      p.push({ nivel: 'atencao', titulo: 'CVA não informado', texto: 'Não há data de validade do Certificado de Verificação de Aeronavegabilidade no registro público.' });
    } else {
      const venc = new Date(r.cva + 'T12:00:00');
      const dias = Math.round((venc.getTime() - hoje.getTime()) / 86400000);
      if (dias < 0) p.push({ nivel: 'alerta', titulo: `CVA vencido em ${fmtData(r.cva)}`, texto: 'Para voar, a aeronave precisa de nova inspeção anual e CVA válido. Inclua esse custo na negociação.' });
      else if (dias <= 90) p.push({ nivel: 'atencao', titulo: `CVA vence em ${dias} dias (${fmtData(r.cva)})`, texto: 'Combine quem paga a próxima inspeção anual antes de fechar.' });
      else p.push({ nivel: 'ok', titulo: `CVA válido até ${fmtData(r.cva)}`, texto: 'Validade do Certificado de Verificação de Aeronavegabilidade em dia.' });
    }
  }

  if (r.gv) p.push({ nivel: 'atencao', titulo: 'Há gravame registrado', texto: 'Existe ônus no registro (por exemplo alienação fiduciária ou arrendamento). A baixa ou a anuência do credor é necessária para transferir a propriedade.' });

  const ano = parseInt(r.an, 10);
  if (ano && hoje.getFullYear() - ano >= 40) p.push({ nivel: 'atencao', titulo: `Aeronave com ${hoje.getFullYear() - ano} anos`, texto: 'Em aeronaves mais antigas, a inspeção de corrosão, estrutura e histórico de reparos pesa mais na pré-compra.' });

  if (das > 0) p.push({ nivel: 'atencao', titulo: `${das} Diretriz${das > 1 ? 'es' : ''} de Aeronavegabilidade da ANAC em vigor para o modelo`, texto: 'O cumprimento de cada uma precisa estar registrado nas cadernetas. As diretrizes do fabricante e da FAA também se aplicam.' });

  return p;
}

const cor: Record<Nivel, string> = { ok: 'text-emerald-600', atencao: 'text-amber-600', alerta: 'text-[#A62116]' };
const Icone = ({ n }: { n: Nivel }) => (n === 'ok' ? <CheckCircle2 className={`w-5 h-5 ${cor[n]}`} /> : n === 'atencao' ? <AlertTriangle className={`w-5 h-5 ${cor[n]}`} /> : <XCircle className={`w-5 h-5 ${cor[n]}`} />);

export default function Dossie() {
  const [params, setParams] = useSearchParams();
  const [entrada, setEntrada] = useState(params.get('m') || '');
  const [estado, setEstado] = useState<'idle' | 'carregando' | 'ok' | 'nao' | 'erro'>('idle');
  const [marca, setMarca] = useState('');
  const [reg, setReg] = useState<Reg | null>(null);
  const [das, setDas] = useState<[string, string, string][]>([]);
  const [info, setInfo] = useState<{ rab: string } | null>(null);
  const [verDas, setVerDas] = useState(false);

  useEffect(() => { fetch('/dossie/info.json').then((r) => r.json()).then(setInfo).catch(() => {}); }, []);
  useEffect(() => { if (params.get('m')) consultar(params.get('m')!); /* eslint-disable-next-line */ }, []);

  async function consultar(valor: string) {
    const m = norm(valor);
    if (!/^P[PRSTU][A-Z0-9]{3}$/.test(m)) { setEstado('nao'); setMarca(valor.toUpperCase()); setReg(null); return; }
    setEstado('carregando'); setMarca(m); setVerDas(false);
    setParams({ m }, { replace: true });
    try {
      const res = await fetch(`/dossie/rab/${m.slice(0, 3)}.json`);
      if (!res.ok) throw new Error('sem arquivo');
      const s: Shard = await res.json();
      const r = s.a[m];
      if (!r) { setReg(null); setEstado('nao'); return; }
      setReg(r); setDas(s.da[norm(r.mo)] || []); setEstado('ok');
    } catch {
      setReg(null); setEstado(m ? 'nao' : 'erro');
    }
  }

  const pontos = reg ? analisar(reg, das.length) : [];
  const veredito: Nivel = pontos.some((p) => p.nivel === 'alerta') ? 'alerta' : pontos.some((p) => p.nivel === 'atencao') ? 'atencao' : 'ok';
  const vTexto = { ok: 'Sem alertas no registro público', atencao: 'Pontos de atenção antes de seguir', alerta: 'Não recomendada sem revisão' }[veredito];
  const vBorda = { ok: 'border-emerald-500', atencao: 'border-amber-500', alerta: 'border-[#A62116]' }[veredito];
  const fmtMarca = marca.length === 5 ? `${marca.slice(0, 2)}-${marca.slice(2)}` : marca;
  const msg = encodeURIComponent(`Olá! Consultei a matrícula ${fmtMarca} no Dossiê P.L.A e quero falar sobre o acompanhamento técnico da pré-compra.`);

  return (
    <div className="min-h-screen bg-black">
      <section className="pt-32 pb-12 px-6 text-white print:pt-6">
        <div className="max-w-3xl mx-auto text-center">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="uppercase tracking-[0.3em] text-sm text-[#e05a4a] mb-4 print:hidden">Consulta gratuita</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl md:text-6xl font-bold mb-4">Dossiê P.L.A</motion.h1>
          <p className="text-lg text-gray-300 mb-10 print:hidden">Antes de gastar com a pré-compra, consulte. Digite a matrícula e veja os sinais de alerta do registro público da aeronave.</p>
          <form onSubmit={(e) => { e.preventDefault(); consultar(entrada); }} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto print:hidden">
            <input value={entrada} onChange={(e) => setEntrada(e.target.value)} placeholder="Digite a matrícula" aria-label="Matrícula da aeronave"
              className="flex-1 rounded-full px-6 py-4 text-black text-lg font-semibold tracking-wider uppercase outline-none focus:ring-4 focus:ring-[#A62116]/40" />
            <button type="submit" className="rounded-full px-8 py-4 bg-[#A62116] hover:bg-[#8a1b12] font-bold flex items-center justify-center gap-2 transition-colors">
              <Search className="w-5 h-5" /> Montar dossiê
            </button>
          </form>
        </div>
      </section>

      <section className="px-6 pb-24">
        <div className="max-w-3xl mx-auto">
          {estado === 'carregando' && <p className="text-center text-gray-400">Consultando o RAB…</p>}
          {estado === 'nao' && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <FileSearch className="w-10 h-10 mx-auto mb-3 text-gray-400" />
              <p className="font-bold text-xl mb-2">Matrícula {fmtMarca} não encontrada</p>
              <p className="text-gray-600">Confira as letras (matrículas brasileiras começam com PP, PR, PS, PT ou PU). Se a aeronave for estrangeira, fale com a gente.</p>
            </div>
          )}
          {estado === 'erro' && <p className="text-center text-gray-400">Não foi possível consultar agora. Tente de novo em instantes.</p>}

          {estado === 'ok' && reg && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl overflow-hidden shadow-xl">
              <div className="bg-black text-white px-8 py-6 flex items-center justify-between gap-4 border-b-4 border-[#A62116]">
                <div>
                  <p className="text-sm text-gray-400">Dossiê da aeronave</p>
                  <p className="text-3xl font-bold tracking-wider">{fmtMarca}</p>
                </div>
                <img src="/logos/pla.png" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} alt="P.L.A Aviation" className="h-12" />
              </div>

              <div className="p-8">
                <p className="text-gray-700 mb-6">{cap(reg.fa)} {reg.mo}{reg.an ? `, ano ${reg.an}` : ''}{reg.se ? `, nº de série ${reg.se}` : ''}.</p>

                <div className={`border-2 ${vBorda} rounded-xl p-6 mb-8`}>
                  <p className="text-xs uppercase tracking-widest text-gray-500 mb-1">Veredito da pré-análise</p>
                  <p className={`text-2xl font-bold ${cor[veredito]}`}>{vTexto}</p>
                </div>

                <h2 className="text-lg font-bold mb-4">Pontos analisados</h2>
                <ul className="space-y-4 mb-8">
                  {pontos.map((p, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-0.5 shrink-0"><Icone n={p.nivel} /></span>
                      <div><p className="font-semibold">{p.titulo}</p><p className="text-gray-600 text-sm">{p.texto}</p></div>
                    </li>
                  ))}
                </ul>

                {das.length > 0 && (
                  <div className="mb-8">
                    <button onClick={() => setVerDas(!verDas)} className="text-sm font-semibold text-[#A62116] print:hidden">{verDas ? 'Ocultar' : 'Ver'} as diretrizes da ANAC para o modelo</button>
                    {(verDas) && (
                      <table className="w-full text-sm mt-3">
                        <thead><tr className="text-left text-gray-500 border-b"><th className="py-2">Número</th><th>Sistema</th><th>Efetividade</th></tr></thead>
                        <tbody>{das.map((d, i) => <tr key={i} className="border-b last:border-0"><td className="py-2 pr-3 font-mono">{d[0]}</td><td className="pr-3">{d[1]}</td><td>{d[2]}</td></tr>)}</tbody>
                      </table>
                    )}
                  </div>
                )}

                <h2 className="text-lg font-bold mb-3">Dados do registro</h2>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mb-8">
                  {[
                    ['Fabricante', cap(reg.fa)], ['Modelo', reg.mo], ['Ano de fabricação', reg.an], ['Nº de série', reg.se],
                    ['Tipo', cap(reg.po)], ['Motor', reg.mt ? `${reg.qm} × ${cap(reg.mt)}` : ''], ['Assentos', reg.as.replace(/^0+/, '')],
                    ['PMD', reg.pm ? `${parseInt(reg.pm, 10).toLocaleString('pt-BR')} kg` : ''], ['Categoria', cap(reg.cat)],
                    ['Certificado', reg.ca], ['Validade do CVA', fmtData(reg.cva)], ['Operação', cap(reg.op)],
                  ].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k}><dt className="text-gray-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
                  ))}
                </dl>

                <div className="bg-black text-white rounded-xl p-6 mb-6 print:hidden">
                  <div className="flex items-start gap-3 mb-4">
                    <ShieldCheck className="w-6 h-6 text-[#e05a4a] shrink-0" />
                    <p>O registro público é só o começo. Na pré-compra, a P.L.A faz o <b>acompanhamento técnico</b> de toda a inspeção da oficina homologada, para que não sejam cobrados serviços ou peças desnecessários e os problemas reais apareçam com clareza, protegendo comprador e vendedor. E cuidamos da transferência no RAB.</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a href={`https://wa.me/${WHATS}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-full bg-[#25B45A] hover:bg-[#1f9a4d] py-3 px-6 font-bold flex items-center justify-center gap-2"><MessageCircle className="w-5 h-5" /> Falar sobre a pré-compra</a>
                    <button onClick={() => window.print()} className="rounded-full bg-white text-black py-3 px-6 font-bold flex items-center justify-center gap-2"><Printer className="w-5 h-5" /> Imprimir</button>
                  </div>
                </div>

                <p className="text-xs text-gray-500 leading-relaxed">
                  Pré-análise automática feita com dados abertos da ANAC (Registro Aeronáutico Brasileiro{info?.rab ? `, atualizado em ${fmtData(info.rab)}` : ''}, e Diretrizes de Aeronavegabilidade). Não substitui a inspeção de pré-compra por oficina homologada, a conferência das cadernetas nem a certidão do RAB. Esta versão não inclui ocorrências do CENIPA nem histórico de voo. Dados de proprietário e operador não são exibidos.
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </section>
      <div className="print:hidden"><Footer /></div>
    </div>
  );
}

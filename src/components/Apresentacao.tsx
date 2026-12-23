import React, { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  animate,
  useMotionTemplate,
} from "framer-motion";
import { ArrowLeft, ChevronDown, FileText, MessageCircle, Volume2, VolumeX } from "lucide-react";
import { categories } from "../data/aircraft";
import Footer from "./Footer";

// Apresentação em rolagem de uma aeronave (estilo "scrollytelling").
// Usa só os dados e as fotos que já estão no site (aircraft.ts):
// images[0] = externa, images[1] = painel, images[2] = interior.

const allAircraft = categories.flatMap((cat) => cat.aircraft);
const WHATS = "5519999737700";

const FABRICANTES: [RegExp, string][] = [
  [/piper|seneca|malibu|meridian|navajo|saratoga/i, "piper"],
  [/cessna/i, "cessna"],
  [/beech|baron|king air|bonanza/i, "beechcraft"],
  [/embraer|phenom|minuano|corisco/i, "embraer"],
  [/robinson|r44/i, "robinson"],
  [/tecnam/i, "tecnam"],
  [/\bRV-?\d/i, "vans"],
];

function logoDe(nome: string) {
  const f = FABRICANTES.find(([re]) => re.test(nome));
  return f ? `/logos/${f[1]}.png` : null;
}

function numero(txt?: string) {
  if (!txt) return null;
  const m = txt.match(/(\d{1,3}(?:\.\d{3})+|\d+)/);
  return m ? Number(m[1].replace(/\./g, "")) : null;
}

function Contador({ valor, sufixo, fixo }: { valor: number; sufixo?: string; fixo?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, margin: "-20% 0px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!visto) return;
    if (fixo) { setV(valor); return; }
    const c = animate(0, valor, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (x) => setV(Math.round(x)),
    });
    return () => c.stop();
  }, [visto, valor]);
  return (
    <span ref={ref}>
      {fixo ? valor : v.toLocaleString("pt-BR")}
      {sufixo}
    </span>
  );
}

function Rotulo({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block text-xs tracking-[0.35em] uppercase text-red-500 font-semibold">
      {children}
    </span>
  );
}

export default function Apresentacao() {
  const { id } = useParams();
  const a = allAircraft.find((x) => x.id === Number(id));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Trilha de fundo: o navegador só deixa tocar som depois de um toque/clique.
  const musica = useRef<HTMLAudioElement | null>(null);
  const whoosh = useRef<HTMLAudioElement | null>(null);
  const [som, setSom] = useState(false);
  const somRef = useRef(false);
  const ligarSom = (ligar: boolean) => {
    if (!musica.current) {
      musica.current = new Audio("/audio/trilha_pla_executivo.mp3");
      musica.current.loop = true;
      musica.current.volume = 0.45;
      whoosh.current = new Audio("/audio/whoosh.mp3");
      whoosh.current.volume = 0.5;
    }
    somRef.current = ligar;
    setSom(ligar);
    if (ligar) musica.current.play().catch(() => setSom(false));
    else musica.current.pause();
  };
  useEffect(() => {
    const primeiro = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-som]")) return;
      if (!musica.current) ligarSom(true);
    };
    window.addEventListener("pointerdown", primeiro);
    window.addEventListener("keydown", primeiro);
    return () => {
      window.removeEventListener("pointerdown", primeiro);
      window.removeEventListener("keydown", primeiro);
      musica.current?.pause();
    };
  }, []);

  const heroRef = useRef<HTMLDivElement>(null);
  const janelaRef = useRef<HTMLDivElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: pHero } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroEscala = useTransform(pHero, [0, 1], [1, 1.45]);
  const heroTexto = useTransform(pHero, [0, 0.45], [1, 0]);
  const heroSobe = useTransform(pHero, [0, 0.45], [0, -80]);
  const heroEscuro = useTransform(pHero, [0, 1], [0.15, 0.85]);

  const { scrollYProgress: pJanela } = useScroll({
    target: janelaRef,
    offset: ["start start", "end end"],
  });
  const raio = useTransform(pJanela, [0.02, 0.6], [11, 110]);
  const clip = useMotionTemplate`ellipse(${raio}% ${useTransform(raio, (r) => r * 1.35)}% at 50% 50%)`;
  const molduraOp = useTransform(pJanela, [0.02, 0.15], [1, 0]);
  const fundoEscala = useTransform(pJanela, [0, 0.75], [1, 1.25]);
  const textoJanela = useTransform(pJanela, [0.45, 0.65], [0, 1]);

  const jaPassou = useRef(false);
  useEffect(
    () =>
      pJanela.on("change", (v) => {
        if (v > 0.03 && !jaPassou.current) {
          jaPassou.current = true;
          if (somRef.current && whoosh.current) {
            whoosh.current.currentTime = 0;
            whoosh.current.play().catch(() => {});
          }
        }
        if (v < 0.01) jaPassou.current = false;
      }),
    [pJanela]
  );

  const { scrollYProgress: pPainel } = useScroll({
    target: painelRef,
    offset: ["start end", "end start"],
  });
  const painelEscala = useTransform(pPainel, [0, 0.5, 1], [1.2, 1, 1.08]);

  if (!a) return <div className="pt-32 text-center">Aeronave não encontrada</div>;

  const [externa, painel, interior] = a.images as string[];
  const logo = logoDe(a.name);
  const horas = numero(a.specs.hour);
  const dispTxt = a.characteristics.find((c) => /h disponíveis/i.test(c));
  const disp = dispTxt ? numero(dispTxt.match(/([\d.]+) h disponíveis/i)?.[1]) : null;
  const lugares = numero(a.specs.passengers);
  const ano = numero(a.specs.year);
  const titulo = a.name.replace(/\s(19|20)\d{2}$/, "");

  const msg = (t: string) =>
    `https://wa.me/${WHATS}?text=${encodeURIComponent(t)}`;

  const numeros = [
    ano && { valor: ano, rotulo: "Ano de fabricação", fixo: true },
    horas && { valor: horas, sufixo: " h", rotulo: "Horas totais" },
    disp && { valor: disp, sufixo: " h", rotulo: "Disponíveis nos motores" },
    lugares && { valor: lugares, rotulo: "Lugares" },
  ].filter(Boolean) as { valor: number; sufixo?: string; rotulo: string; fixo?: boolean }[];

  return (
    <div className="bg-black text-white">
      <button
        data-som
        onClick={(e) => {
          e.stopPropagation();
          ligarSom(!som);
        }}
        aria-label={som ? "Desligar som" : "Ligar som"}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-4 py-3 text-sm hover:bg-white/20"
      >
        {som ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        <span className="hidden sm:inline">{som ? "Som ligado" : "Ligar som"}</span>
      </button>
      {/* 1. Abertura: foto externa que aproxima com a rolagem */}
      <section ref={heroRef} className="relative h-[150vh]">
        <div className="sticky top-0 h-screen overflow-hidden">
          <motion.img
            src={externa}
            alt={`${a.name} — externa`}
            style={{ scale: heroEscala }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <motion.div
            style={{ opacity: heroEscuro }}
            className="absolute inset-0 bg-black"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
          <motion.div
            style={{ opacity: heroTexto, y: heroSobe }}
            className="relative z-10 h-full flex flex-col justify-end pb-24 px-6 md:px-16"
          >
            <Link
              to={`/aircraft/${a.id}`}
              className="absolute top-24 left-6 md:left-16 inline-flex items-center gap-2 text-white/70 hover:text-white text-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </Link>
            {logo && (
              <span className="inline-flex w-fit bg-white rounded-md px-3 py-2 mb-6">
                <img src={logo} alt="" className="h-7 md:h-9 w-auto" />
              </span>
            )}
            <Rotulo>P.L.A Aviation apresenta</Rotulo>
            <h1 className="mt-3 text-5xl md:text-8xl font-bold leading-[0.95] tracking-tight">
              {titulo}
            </h1>
            {ano && (
              <span className="mt-2 text-3xl md:text-5xl font-light text-white/60">
                {ano}
              </span>
            )}
            <span className="mt-10 inline-flex items-center gap-2 text-white/60 text-sm">
              <ChevronDown className="w-4 h-4 animate-bounce" /> Role para conhecer · toque para ouvir
            </span>
          </motion.div>
        </div>
      </section>

      {/* 2. Números */}
      <section className="relative px-6 md:px-16 py-28 md:py-40">
        <Rotulo>Em números</Rotulo>
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-14">
          {numeros.map((n) => (
            <motion.div
              key={n.rotulo}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-15% 0px" }}
              transition={{ duration: 0.45 }}
              className="border-t border-white/15 pt-6"
            >
              <div className="text-4xl sm:text-5xl md:text-7xl font-bold tabular-nums whitespace-nowrap">
                <Contador valor={n.valor} sufixo={n.sufixo} fixo={n.fixo} />
              </div>
              <div className="mt-3 text-white/55 text-sm md:text-base">{n.rotulo}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Interior: entra pela "janela" */}
      {interior && (
        <section ref={janelaRef} className="relative h-[190vh]">
          <div className="sticky top-0 h-screen overflow-hidden">
            <motion.img
              src={externa}
              alt=""
              style={{ scale: fundoEscala }}
              className="absolute inset-0 w-full h-full object-cover opacity-30 blur-sm"
            />
            <motion.div
              style={{ clipPath: clip }}
              className="absolute inset-0"
            >
              <img
                src={interior}
                alt={`${a.name} — interior`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            </motion.div>
            <motion.div
              style={{ opacity: molduraOp }}
              className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
            >
              <div className="w-[24vw] min-w-[150px] aspect-[1/1.35] rounded-[45%] border-[10px] border-white/80 shadow-[0_0_80px_rgba(0,0,0,0.6)]" />
              <p className="mt-8 text-white/80 text-lg">Entre e conheça o interior</p>
            </motion.div>
            <motion.div
              style={{ opacity: textoJanela }}
              className="absolute bottom-16 left-6 md:left-16 right-6 max-w-xl"
            >
              <Rotulo>Interior</Rotulo>
              <p className="mt-3 text-2xl md:text-4xl font-semibold leading-tight">
                {a.characteristics.find((c) => /interior|couro|assento|banco/i.test(c)) ??
                  `${a.specs.passengers} lugares`}
              </p>
            </motion.div>
          </div>
        </section>
      )}

      {/* 4. Painel e aviônicos */}
      {painel && (
        <section ref={painelRef} className="relative py-24 md:py-32 px-6 md:px-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="overflow-hidden rounded-2xl">
              <motion.img
                src={painel}
                alt={`${a.name} — painel`}
                style={{ scale: painelEscala }}
                className="w-full h-[50vh] md:h-[70vh] object-cover"
              />
            </div>
            <div>
              <Rotulo>Painel</Rotulo>
              <h2 className="mt-3 text-4xl md:text-6xl font-bold leading-tight">
                Aviônicos
              </h2>
              <ul className="mt-8 space-y-1">
                {a.itens.map((it: string, i: number) => (
                  <motion.li
                    key={it}
                    initial={{ opacity: 0, x: 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-10% 0px" }}
                    transition={{ duration: 0.35, delay: i * 0.04 }}
                    className="flex items-baseline gap-4 py-3 border-b border-white/10 text-lg md:text-xl"
                  >
                    <span className="text-red-500 text-sm tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {it}
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 5. Destaques */}
      {a.characteristics.length > 0 && (
        <section className="px-6 md:px-16 py-24 md:py-32 bg-neutral-950">
          <Rotulo>Destaques</Rotulo>
          <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {a.characteristics.map((c, i) => (
              <motion.div
                key={c}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.04 }}
                className="rounded-2xl bg-white/[0.04] border border-white/10 p-7 text-lg leading-snug"
              >
                {c}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Contato */}
      <section className="relative overflow-hidden">
        <img
          src={externa}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="relative px-6 md:px-16 py-32 md:py-44 text-center">
          <Rotulo>{a.price}</Rotulo>
          <h2 className="mt-4 text-4xl md:text-7xl font-bold">
            Vamos conversar sobre o {titulo}?
          </h2>
          <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={msg(`Olá! Vi a apresentação do ${a.name} no site e quero mais informações.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 px-8 py-4 rounded-full font-semibold"
            >
              <MessageCircle className="w-5 h-5" /> Falar no WhatsApp
            </a>
            <a
              href={msg(`Olá! Pode me enviar a ficha técnica completa do ${a.name}?`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-white/40 hover:bg-white hover:text-black px-8 py-4 rounded-full font-semibold transition-colors"
            >
              <FileText className="w-5 h-5" /> Pedir a ficha técnica
            </a>
          </div>
          <Link
            to="/inventory"
            className="mt-10 inline-block text-white/60 hover:text-white text-sm"
          >
            Ver todas as aeronaves
          </Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}

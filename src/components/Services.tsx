import { motion } from 'framer-motion';
import { 
  Users,
  GraduationCap,
  ClipboardCheck,
  PlaneTakeoff,
  Play,
  FileSignature,
  BadgeCheck,
  ShieldCheck,
  Headset,
  FileSearch
} from 'lucide-react';
import servicoImg from '/image/servico.jpg';
import equipeImg from '/image/equipe.jpg';
import despachanteImg from '/image/despachante.jpg';
import docImg from '/image/doc.jpg';
import treinamentoImg from '/image/treinamento.jpg';
import preCompraImg from '/image/pre_compra.jpg';
import Footer from './Footer';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const services = [
  {
    icon: FileSignature,
    title: 'Agenciamento, intermediação e transferência de propriedade',
    description: 'Agenciamento e intermediação na compra e venda de aeronaves, do primeiro contato à entrega. Conduzimos a negociação, a conferência da documentação (CVA, situação no RAB/ANAC, cadernetas de célula, motor e hélice) e todo o processo de transferência de propriedade junto ao RAB, com segurança jurídica para comprador e vendedor.',
    image: docImg,
  },
  {
    icon: Users,
    title: 'Serviço de translado com pilotos profissionais',
    description: 'Nossa equipe de pilotos altamente qualificados oferece serviço de translado seguro e profissional para sua aeronave.',
    image: equipeImg,
  },
  {
    icon: GraduationCap,
    title: 'Treinamento na aeronave adquirida',
    description: 'Treinamento de adaptação no modelo adquirido com instrutores parceiros qualificados: procedimentos normais e de emergência, sistemas da aeronave, aviônicos e piloto automático, para o novo proprietário voar com segurança desde o primeiro dia.',
    image: treinamentoImg,
  },
  {
    icon: ClipboardCheck,
    title: 'Acompanhamento técnico da inspeção de pré-compra',
    description: 'Acompanhamos tecnicamente, ao lado do comprador, a inspeção de pré-compra feita por oficina homologada: análise das cadernetas e do histórico de manutenção, verificação do cumprimento de Diretrizes de Aeronavegabilidade e boletins de serviço, horas desde a revisão geral (TBO) de motor e hélice, acompanhamento do teste de compressão e das verificações de corrosão, estrutura e aviônicos, com relatório das pendências antes do fechamento do negócio.',
    image: preCompraImg,
  },
  {
    icon: PlaneTakeoff,
    title: 'Despachante de voo completo',
    description: 'Serviço completo de despacho de voo, incluindo documentação.',
    image: despachanteImg,
  },
];

export default function Services() {
  const [isPlaying, setIsPlaying] = useState(false);
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[50vh] flex items-center">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${servicoImg})`,
          }}
        >
          <div className="absolute inset-0 bg-black/50" />
        </div>
        
        <div className="container mx-auto px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl text-white"
          >
            <h1 className="text-5xl font-bold mb-4">Nossos Serviços</h1>
            <p className="text-xl text-gray-200">
              Oferecemos uma gama completa de serviços para atender todas as suas necessidades aeronáuticas.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-24 bg-black">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-8">
            {services.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all group"
              >
                <div className="relative h-64 overflow-hidden">
                  <img 
                    src={service.image} 
                    alt={service.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <service.icon className="w-16 h-16 text-[#A62116] " />
                  </div>
                </div>
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
                      <service.icon className="w-6 h-6 text-[#A62116] " />
                    </div>
                    <h3 className="text-xl font-bold">{service.title}</h3>
                  </div>
                  <p className="text-gray-600">{service.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Por que a P.L.A */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12">Por que a P.L.A</h2>
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {[
              { icon: BadgeCheck, t: 'Transparência e preço justo', d: 'Valores claros do início ao fim, sem sobrepreço escondido na intermediação.' },
              { icon: ShieldCheck, t: 'Segurança e credibilidade', d: 'Documentação conferida, acompanhamento técnico da inspeção de pré-compra e transferência no RAB conduzidos com rigor técnico.' },
              { icon: Headset, t: 'Atendimento do início à entrega', d: 'Uma equipe acompanhando cada etapa, para quem compra e para quem vende.' },
            ].map((x) => (
              <div key={x.t} className="text-center p-6">
                <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <x.icon className="w-8 h-8 text-[#A62116]" />
                </div>
                <h3 className="text-xl font-bold mb-2">{x.t}</h3>
                <p className="text-gray-600">{x.d}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="https://wa.me/5519999737700?text=Ol%C3%A1!%20Quero%20comprar%20uma%20aeronave." target="_blank" rel="noopener noreferrer" className="rounded-full bg-black text-white px-8 py-4 font-bold text-center hover:bg-gray-800">Quero comprar</a>
            <a href="https://wa.me/5519999737700?text=Ol%C3%A1!%20Quero%20vender%20minha%20aeronave." target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#A62116] text-white px-8 py-4 font-bold text-center hover:bg-[#8a1b12]">Quero vender</a>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="py-20 bg-black text-white">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12">Como funciona a compra</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-6 gap-6">
            {['Você nos conta a sua missão', 'Selecionamos as aeronaves', 'Acompanhamento técnico da pré-compra', 'Negociação e contrato', 'Transferência no RAB', 'Entrega e treinamento'].map((t, i) => (
              <li key={t} className="border border-white/15 rounded-2xl p-6">
                <span className="text-[#e05a4a] text-3xl font-bold">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 font-semibold">{t}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 text-center">
            <p className="text-gray-300 mb-4">Antes da pré-compra, consulte grátis o registro público da aeronave.</p>
            <Link to="/dossie" className="inline-flex items-center gap-2 rounded-full bg-white text-black px-8 py-4 font-bold hover:bg-gray-200"><FileSearch className="w-5 h-5" /> Abrir o Dossiê P.L.A</Link>
          </div>
        </div>
      </section>
      <section className="relative bg-black py-20">
      <div className="container px-6">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-4xl font-bold text-white text-center mb-8"
        >
          Assista ao nosso vídeo
        </motion.h2>

        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="relative overflow-hidden rounded-2xl shadow-lg max-w-3xl mx-auto"
        >
          {isPlaying ? (
            <video 
              className="w-full h-[50vh] rounded-2xl" 
              controls 
              autoPlay
              playsInline
            >
              <source src="/videos/video.mp4" type="video/mp4" />
              Seu navegador não suporta vídeo HTML5.
            </video>
          ) : (
            <div 
              className="relative cursor-pointer"
              onClick={() => setIsPlaying(true)}
            >
              <img 
                src="/image/video.png" 
                alt="Thumbnail" 
                className="w-full h-[50vh] object-cover rounded-2xl"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-white/80 p-4 rounded-full shadow-lg">
                  <Play className="w-10 h-10 text-black" />
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>


      <Footer />
      
    </div>
  );
}
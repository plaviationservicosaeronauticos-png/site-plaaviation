import React from 'react';
import { motion } from 'framer-motion';
import { Plane, CheckCircle2, ArrowRight } from 'lucide-react';

export default function Advertise() {
  const benefits = [
    'Alcance um público qualificado e interessado',
    'Exposição premium para sua aeronave',
    'Suporte especializado em todo o processo',
    'Fotos e vídeos profissionais inclusos',
    'Destaque nas redes sociais',
    'Relatórios detalhados de visualizações'
  ];

  return (
    <section className="py-24 bg-black text-white">
      <div className="container mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-6">Anuncie sua Aeronave</h2>
            <p className="text-gray-300 mb-8">
              Alcance compradores qualificados e venda sua aeronave mais rápido. 
              Nossa plataforma oferece exposição premium e suporte especializado em todo o processo.
            </p>
            
            <div className="space-y-4 mb-8">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span>{benefit}</span>
                </motion.div>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white text-black px-8 py-4 rounded-lg font-semibold flex items-center gap-2 hover:bg-gray-100 transition-colors"
            >
              <span>Anunciar Agora</span>
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-square rounded-2xl overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1474302770737-173ee21bab63?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80"
                alt="Aeronave Luxuosa"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
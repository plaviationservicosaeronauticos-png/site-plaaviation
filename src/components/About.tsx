import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Clock, Award } from 'lucide-react';

const features = [
  {
    icon: Shield,
    title: 'Segurança em Primeiro Lugar',
    description: 'Nossa frota mantém os mais altos padrões de segurança da indústria.'
  },
  {
    icon: Clock,
    title: 'Disponibilidade 24/7',
    description: 'Prontos para atendê-lo a qualquer momento, em qualquer lugar do mundo.'
  },
  {
    icon: Award,
    title: 'Serviço Premium',
    description: 'Experiências personalizadas com atenção incomparável aos detalhes.'
  }
];

export default function About() {
  return (
    <section id="about" className="py-24 bg-black">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-white mb-4">Por que Escolher a <span className="text-[#A62116]">P.L.A </span>Aviation</h2>
          <p className="text-white max-w-2xl mx-auto">
            Com uma vasta experiência em aviação, oferecemos 
            serviço excepcional e experiências inesquecíveis para nossos clientes distintos.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-12">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2 }}
              className="text-center"
            >
              <div className="mb-6 inline-block p-4 rounded-full">
                <feature.icon className="w-8 h-8 text-[#A62116]" />
              </div>
              <h3 className="text-xl text-white font-semibold mb-3">{feature.title}</h3>
              <p className="text-white">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
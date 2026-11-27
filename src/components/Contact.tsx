import React from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Clock, Building2, Plane } from 'lucide-react';

export default function Contact() {
  return (
    <section id="contact" className="py-24 bg-gray-50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold mb-4">Entre em Contato</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Estamos à disposição para atender suas necessidades e responder todas as suas dúvidas sobre nossas aeronaves.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-12 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            {/* <div className="flex items-start space-x-4">
              <div className="bg-black p-3 rounded-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Escritório Principal</h3>
                <p className="text-gray-600">
                  Av. Brigadeiro Faria Lima, 3477<br />
                  Torre Norte, 14º andar<br />
                  Itaim Bibi, São Paulo - SP<br />
                  CEP: 04538-133
                </p>
              </div>
            </div> */}

            <div className="flex items-start space-x-4">
              <div className="p-3 rounded-lg">
                <Plane className="w-6 h-6 text-[#A62116]" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Base de Operações</h3>
                <p className="text-gray-600">
                 São João da Boa Vista<br />
                  São Paulo - SP
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="p-3 rounded-lg">
                <Clock className="w-6 h-6 text-[#A62116]" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Horário de Atendimento</h3>
                <p className="text-gray-600">
                  Segunda a Sexta das 08:00 às 18:00 <br />
                  Sábado das 08:00 às 13:00
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="space-y-8"
          >
            <div className="flex items-start space-x-4">
              <div className="p-3 rounded-lg">
                <Phone className="w-6 h-6 text-[#A62116]" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Telefones</h3>
                <p className="text-gray-600">
                  WhatsApp: +55 19 99973-7700
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="p-3 rounded-lg">
                <Mail className="w-6 h-6 text-[#A62116]" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">E-mail</h3>
                <p className="text-gray-600">
                Plaviationservicosaeronauticos@gmail.com<br />
                </p>
              </div>
            </div>

            {/* <div className="flex items-start space-x-4">
              <div className="bg-black p-3 rounded-lg">
                <MapPin className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Atendimento Regional</h3>
                <p className="text-gray-600">
                  Rio de Janeiro - RJ<br />
                  Belo Horizonte - MG<br />
                  Curitiba - PR
                </p>
              </div>
            </div> */}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
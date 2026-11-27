import React from 'react';
import { motion } from 'framer-motion';
import { Plane } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categories } from '../data/aircraft';

function AircraftCard({ aircraft, index, category }: { aircraft: any; index: number; category: string }) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow"
    >
      <Link to={`/aircraft/${index}`}>
        <div
          className="h-48 bg-cover bg-center"
          style={{ backgroundImage: `url(${aircraft.images ? aircraft.images[0] : ''})` }}
        />
        <div className="p-6">
          <span className="text-sm text-gray-500 mb-2 block">{category}</span>
          <h3 className="text-xl font-bold mb-2">{aircraft.name}</h3>
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">{aircraft.description}</p>
          <div className="flex justify-between items-center">
            <span className="text-green-600 font-semibold">{aircraft.price}</span>
            <button className="bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-black/90 transition-colors">
              Ver Detalhes
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Fleet() {
  // Get first aircraft from each category
  const featuredAircraft = categories.map(category => ({
    ...category.aircraft[0],
    category: category.name
  }));

  return (
    <section id="fleet" className="py-24 bg-black">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-white mb-4">Aeronaves em Destaque</h2>
          <p className="text-white max-w-2xl mx-auto">
            Explore nossa seleção de aeronaves premium disponíveis para compra.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuredAircraft.slice(0, 3).map((aircraft, index) => (
            <AircraftCard 
              key={index} 
              aircraft={aircraft} 
              index={index} 
              category={aircraft.category}
            />
          ))}
        </div>

        <div className="text-center mt-12">
          <Link
            to="/inventory"
            className="inline-flex items-center gap-2 bg-[#A62116] text-white px-8 py-3 rounded-lg hover:bg-black/90 transition-colors"
          >
            Ver Estoque Completo
          </Link>
        </div>
      </div>
    </section>
  );
}
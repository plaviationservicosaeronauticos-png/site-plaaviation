import React, { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Filter, ArrowLeft } from "lucide-react";
import { categories } from "../data/aircraft";
import Footer from "./Footer";
import { Link, useSearchParams } from "react-router-dom";

const allAircraft = categories.flatMap((category) =>
  category.aircraft.map((aircraft) => ({
    ...aircraft,
    category: category.name,
  }))
);

export default function Inventory() {
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedAircraft, setSelectedAircraft] = useState<any>(null);

  // Set initial category from URL params
  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (categoryParam) {
      setSelectedCategory(decodeURIComponent(categoryParam));
    }
  }, [searchParams]);

  const filteredAircraft = useMemo(() => {
    return allAircraft.filter((aircraft) => {
      const matchesCategory =
        !selectedCategory || aircraft.category === selectedCategory;
      const matchesSearch = aircraft.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-black">
      <div className="pt-24 pb-32">
        <div className="container mx-auto px-6">
          <div className="flex items-center gap-4 mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-white hover:text-black transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Voltar para Home
            </Link>
          </div>

          <div className="mb-12">
            <h1 className="text-4xl font-bold text-white mb-4">Catálogo de Aeronaves</h1>
            <p className="text-white">
              Explore nossa coleção completa de aeronaves de luxo
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-8">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar aeronave..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-6 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-black focus:border-transparent"
            >
              <option value="">Todas as Categorias</option>
              {categories.map((category, index) => (
                <option key={index} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredAircraft.map((aircraft, index) => {
              const image = aircraft.images ? aircraft.images[0] : "";

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-2xl overflow-hidden shadow-lg cursor-pointer hover:shadow-xl transition-all"
                  onClick={() => setSelectedAircraft(aircraft)}
                >
                  <Link to={`/aircraft/${aircraft.id}`}>
                    <div
                      className="h-48 bg-cover bg-center"
                      style={{ backgroundImage: `url(${image})` }} // Usa a variável corretamente
                    />
                    <div className="p-6">
                      <div className="text-sm text-gray-500 mb-2">
                        {aircraft.category}
                      </div>
                      <h3 className="text-xl font-bold mb-2">
                        {aircraft.name}
                      </h3>
                      <div className="flex justify-between items-center">
                        <span className="text-green-600 font-semibold">
                          {aircraft.price}
                        </span>
                        <button className="bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-black/90 transition-colors">
                          Ver Detalhes
                        </button>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {filteredAircraft.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">
                Nenhuma aeronave encontrada com os critérios selecionados
              </p>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

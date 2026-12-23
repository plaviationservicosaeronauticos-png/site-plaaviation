import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Ruler,
  Clock,
  ArrowLeft,
  Calendar,
} from "lucide-react";
import { categories } from "../data/aircraft";
import Footer from "./Footer";
import Carousel from "./Carousel";

const allAircraft = categories.flatMap((cat) => cat.aircraft);

export default function AircraftDetails() {
  const { id } = useParams();
  const aircraft = allAircraft.find((a)=> a.id === Number(id));
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const images = aircraft?.images!;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleWhatsApp = () => {
    const message = `Olá, estou interessado na aeronave ${aircraft?.name}. Pode me fornecer mais informações?`;
    const whatsappUrl = `https://wa.me/5519999737700?text=${encodeURIComponent(
      message
    )}`;
    window.open(whatsappUrl, "_blank");
  };

  if (!aircraft) return <div>Aeronave não encontrada</div>;

  return (
    <div className="pt-20">
      {/* Back Button */}
      <div className="container mx-auto px-6 py-4">
        <Link
          to="/inventory"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-black transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar ao Estoque
        </Link>
      </div>

    <Carousel images={aircraft.images!} />

      {/* Details Section */}
      <div className="container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{aircraft.name}</h1>
          <div className="flex items-center justify-between mb-8">
            <span className="text-3xl font-bold text-green-600">
              {aircraft.price}
            </span>
            <div className="flex flex-wrap gap-3">
            <Link
              to={`/apresentacao/${aircraft.id}`}
              className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Ver apresentação
            </Link>
            <button
              onClick={handleWhatsApp}
              className="flex items-center gap-2 bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition-colors"
            >
              Contatar via WhatsApp
            </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="text-center p-6 bg-gray-50 rounded-xl">
              <Users className="w-8 h-8 mx-auto mb-2" />
              <span className="block font-semibold">Capacidade</span>
              <span className="text-gray-600">{aircraft.specs.passengers}</span>
            </div>
            <div className="text-center p-6 bg-gray-50 rounded-xl">
              <Calendar className="w-8 h-8 mx-auto mb-2" />
              <span className="block font-semibold">Ano</span>
              <span className="text-gray-600">{aircraft.specs.year}</span>
            </div>
            <div className="text-center p-6 bg-gray-50 rounded-xl">
              <Clock className="w-8 h-8 mx-auto mb-2" />
              <span className="block font-semibold">Horas Totais</span>
              <span className="text-gray-600">{aircraft.specs.hour}</span>
            </div>
          </div>

          <div className="prose max-w-none">
            {(aircraft.itens.length > 0 || aircraft.options.length > 0) && (
              <div className="flex flex-col md:flex-row gap-12">
                {aircraft.itens.length > 0 && (
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-4">Itens de Série</h2>
                    <ul className="list-disc pl-6 text-gray-600 mb-8">
                      {aircraft.itens.map((item: any, index: number) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {aircraft.options.length > 0 && (
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-4">Opcionais</h2>
                    <ul className="list-disc pl-6 text-gray-600 mb-8">
                      {aircraft.options.map((item: any, index: number) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {aircraft.characteristics.length > 1 && (
              <>
               <h2 className="text-2xl font-bold mb-4">Características</h2>
            <ul className="list-disc pl-6 text-gray-600 mb-8">
              {aircraft.characteristics.map((o) => {
                return <li>{o}</li>;
              })}
            </ul>
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

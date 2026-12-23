import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, ChevronDown, HeaterIcon as Helicopter, Wrench, Calculator, Menu, X, FileSearch } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { categories } from '../data/aircraft';

export default function Navbar() {
  const [showAircraftMenu, setShowAircraftMenu] = useState(false);
  const [showHelicopterMenu, setShowHelicopterMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleCategoryClick = (category: string) => {
    setMobileOpen(false);
    navigate(`/inventory?category=${encodeURIComponent(category)}`);
  };

  const aircraftCategories = categories.filter(cat => !cat.name.toLowerCase().includes('helicóptero'));
  const helicopterCategories = categories.filter(cat => cat.name.toLowerCase().includes('helicóptero'));

  return (
    <motion.nav 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="fixed w-full bg-black/10 backdrop-blur-md z-50"
    >
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/">
            <motion.div 
              className="flex items-center space-x-2 text-white"
              whileHover={{ scale: 1.05 }}
            >
              <Plane className="h-8 w-8" />
              <span className="text-2xl font-bold"><span className="text-[#A62116]">P.L.A{" "}</span>Aviation</span>
            </motion.div>
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            {/* Aircraft Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setShowAircraftMenu(true)}
              onMouseLeave={() => setShowAircraftMenu(false)}
            >
              <button className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors">
                <Plane className="w-5 h-5" />
                <span>Aviões à Venda</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {showAircraftMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg overflow-hidden"
                  >
                    {aircraftCategories.map((category, index) => (
                      <button
                        key={index}
                        onClick={() => handleCategoryClick(category.name)}
                        className="w-full px-4 py-3 text-left text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                      >
                        <Plane className="w-4 h-4" />
                        {category.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Helicopter Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setShowHelicopterMenu(true)}
              onMouseLeave={() => setShowHelicopterMenu(false)}
            >
              <button className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors">
                <Helicopter className="w-5 h-5" />
                <span>Helicópteros à Venda</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {showHelicopterMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg overflow-hidden"
                  >
                    {helicopterCategories.map((category, index) => (
                      <button
                        key={index}
                        onClick={() => handleCategoryClick(category.name)}
                        className="w-full px-4 py-3 text-left text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                      >
                        <Helicopter className="w-4 h-4" />
                        {category.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link 
              to="/services"
              className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
            >
              <Wrench className="w-5 h-5" />
              <span>Serviços</span>
            </Link>
            <Link
              to="/simulador"
              className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
            >
              <Calculator className="w-5 h-5" />
              <span>Simulador</span>
            </Link>
            <Link
              to="/dossie"
              className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
            >
              <FileSearch className="w-5 h-5" />
              <span>Dossiê</span>
            </Link>
            <NavLink href="/#about">Sobre</NavLink>
            <NavLink href="/#contact">Contato</NavLink>
          </div>

          <button
            type="button"
            className="md:hidden text-white p-2 -mr-2"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden overflow-hidden"
            >
              <div className="mt-4 rounded-xl bg-black/90 p-4 flex flex-col gap-1 text-white">
                <Link to="/simulador" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 font-semibold bg-[#A62116]">
                  <Calculator className="w-5 h-5" />Simulador de missão
                </Link>
                <p className="px-3 pt-3 pb-1 text-xs uppercase tracking-wider text-white/50">Aviões à venda</p>
                {aircraftCategories.map((category, index) => (
                  <button key={index} onClick={() => handleCategoryClick(category.name)} className="text-left px-3 py-2 rounded-lg hover:bg-white/10">{category.name}</button>
                ))}
                {helicopterCategories.length > 0 && <p className="px-3 pt-3 pb-1 text-xs uppercase tracking-wider text-white/50">Helicópteros à venda</p>}
                {helicopterCategories.map((category, index) => (
                  <button key={index} onClick={() => handleCategoryClick(category.name)} className="text-left px-3 py-2 rounded-lg hover:bg-white/10">{category.name}</button>
                ))}
                <div className="border-t border-white/10 my-2" />
                <Link to="/services" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10"><Wrench className="w-5 h-5" />Serviços</Link>
                <Link to="/dossie" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10"><FileSearch className="w-5 h-5" />Consultar aeronave</Link>
                <a href="/#about" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Sobre</a>
                <a href="/#contact" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Contato</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <motion.a
      href={href}
      className="text-white hover:text-gray-300 transition-colors"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.a>
  );
}
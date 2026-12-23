import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Fleet from './components/Fleet';
import Contact from './components/Contact';
import Footer from './components/Footer';
import AircraftDetails from './components/AircraftDetails';
import Inventory from './components/Inventory';
import Advertise from './components/Advertise';
import Admin from './components/Admin';
import Services from './components/Services';
import Simulador from './components/Simulador';
import ContadorVisitas from './components/ContadorVisitas';
import Apresentacao from './components/Apresentacao';
import Dossie from './components/Dossie';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen">
        <ContadorVisitas />
        <Navbar />
        <Routes>
          <Route path="/" element={
            <>
              <Hero />
              <About />
              <Fleet />
              {/* <Advertise /> */}
              <Contact />
              <Footer />
            </>
          } />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/aircraft/:id" element={<AircraftDetails />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/services" element={<Services />} />
          <Route path="/simulador" element={<Simulador />} />
          <Route path="/apresentacao/:id" element={<Apresentacao />} />
          <Route path="/dossie" element={<Dossie />} />
        </Routes>
      </div>
    </Router>
  );
}
import { motion } from 'framer-motion';
import { ArrowRight, Calculator } from 'lucide-react';
import homeImg from '/image/home.jpg';
import { useNavigate } from 'react-router-dom';

export default function Hero() {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/inventory"); // Navega para o /inventory
  };

  return (
    <section id="home" className="relative h-screen flex items-center">
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${homeImg})`,
        }}
      >
        <div className="absolute inset-0 bg-black/50" />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="max-w-3xl text-white"
        >
          <motion.h1 
            className="text-5xl md:text-7xl font-bold mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className='text-[#A62116]'>
              P.L.A{" "}
            </span>
            Aviation
          </motion.h1>
          
          <motion.p
            className="text-xl mb-8 text-gray-200"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            Descubra conforto e sofisticação inigualáveis ​​na aviação privada. Sua jornada começa conosco.
          </motion.p>
          
          <div className="flex flex-wrap gap-4">
          <motion.button
            className="bg-white text-black px-8 py-4 rounded-full font-semibold flex items-center space-x-2 hover:bg-gray-100 transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleClick}
          >
            <span>Veja nosso estoque</span>
            <ArrowRight className="w-5 h-5" />
          </motion.button>
          <motion.button
            className="bg-[#A62116] text-white px-8 py-4 rounded-full font-semibold flex items-center space-x-2 hover:bg-[#8c1b12] transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/simulador')}
          >
            <Calculator className="w-5 h-5" />
            <span>Simule sua missão</span>
          </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
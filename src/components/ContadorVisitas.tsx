import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Avisa o contador interno (/api/visitas) a cada página aberta. Não mostra nada na tela.
// Para não contar as visitas da própria equipe: abrir o site uma vez com ?interno=1 (vale para aquele navegador).
export default function ContadorVisitas() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    try {
      if (new URLSearchParams(search).get('interno') === '1') localStorage.setItem('pla_interno', '1');
      if (localStorage.getItem('pla_interno') === '1') return;
    } catch { /* navegador sem armazenamento: conta normalmente */ }

    let nova = false;
    try {
      nova = !sessionStorage.getItem('pla_sessao');
      sessionStorage.setItem('pla_sessao', '1');
    } catch { /* ignora */ }

    const corpo = JSON.stringify({ p: pathname, r: nova ? document.referrer : '', n: nova ? 1 : 0 });
    try {
      if (!navigator.sendBeacon?.('/api/visitas', new Blob([corpo], { type: 'application/json' }))) {
        fetch('/api/visitas', { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
      }
    } catch { /* ignora */ }
  }, [pathname, search]);

  return null;
}

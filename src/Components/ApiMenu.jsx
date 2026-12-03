import { useEffect, useState } from 'react';
import { solicitarApi } from './ApiBase';

export function useApiMenu() {
  const [platos, setPlatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activa = true;
    solicitarApi('/menu')
      .then((resultado) => {
        if (activa) setPlatos(resultado);
      })
      .catch((apiError) => {
        if (activa) {
          setPlatos([]);
          setError(apiError.message);
        }
      })
      .finally(() => {
        if (activa) setCargando(false);
      });

    return () => {
      activa = false;
    };
  }, []);

  return { platos, cargando, error };
}

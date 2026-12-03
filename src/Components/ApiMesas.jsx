import { useEffect, useState } from 'react';
import { solicitarApi } from './ApiBase';
import { toApiTime } from './ApiReservas';

export function useApiMesas({ fecha, hora, comensales, ambiente } = {}) {
  const [mesas, setMesas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activa = true;
    setCargando(true);
    setError('');
    const parametros = new URLSearchParams();
    if (fecha && hora) {
      parametros.set('date', fecha);
      parametros.set('time', toApiTime(hora));
    }
    if (comensales) parametros.set('guests', comensales);
    if (ambiente) parametros.set('zone', ambiente);
    const query = parametros.toString();

    solicitarApi(`/mesas${query ? `?${query}` : ''}`)
      .then((resultado) => {
        if (activa) setMesas(resultado);
      })
      .catch((apiError) => {
        if (activa) {
          setMesas([]);
          setError(apiError.message);
        }
      })
      .finally(() => {
        if (activa) setCargando(false);
      });

    return () => {
      activa = false;
    };
  }, [ambiente, comensales, fecha, hora]);

  return { mesas, cargando, error };
}

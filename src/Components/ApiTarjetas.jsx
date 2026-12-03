import { solicitarApi } from './ApiBase';

function convertirTarjeta(tarjeta) {
  return {
    id: String(tarjeta.id),
    titular: tarjeta.cardholder_name,
    ultimosDigitos: tarjeta.last_four,
    vencimiento: `${String(tarjeta.expiration_month).padStart(2, '0')}/${String(tarjeta.expiration_year).slice(-2)}`,
    marca: tarjeta.brand,
  };
}

export async function listarTarjetasApi() {
  return (await solicitarApi('/tarjetas')).map(convertirTarjeta);
}

export async function agregarTarjetaApi({ numero, titular, vencimiento }) {
  const [mes, anio] = vencimiento.split('/');
  const digitos = numero.replace(/\D/g, '');
  const marca = /^4/.test(digitos)
    ? 'Visa'
    : /^(5[1-5]|2)/.test(digitos)
      ? 'Mastercard'
      : /^3[47]/.test(digitos)
        ? 'American Express'
        : 'Otra';
  const tarjeta = await solicitarApi('/tarjetas', {
    method: 'POST',
    body: {
      cardholder_name: titular.trim(),
      brand: marca,
      last_four: digitos.slice(-4),
      expiration_month: Number(mes),
      expiration_year: 2000 + Number(anio),
    },
  });

  return convertirTarjeta(tarjeta);
}

export function eliminarTarjetaApi(id) {
  return solicitarApi(`/tarjetas/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

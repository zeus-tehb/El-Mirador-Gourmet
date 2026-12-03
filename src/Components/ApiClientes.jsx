import { quitarTokenApi, guardarTokenApi, solicitarApi } from './ApiBase';

function convertirTarjeta(tarjeta) {
  return {
    id: String(tarjeta.id),
    titular: tarjeta.cardholder_name,
    ultimosDigitos: tarjeta.last_four,
    vencimiento: `${String(tarjeta.expiration_month).padStart(2, '0')}/${String(tarjeta.expiration_year).slice(-2)}`,
    marca: tarjeta.brand,
  };
}

export function convertirCliente(cliente) {
  return {
    id: String(cliente.id),
    nombre: cliente.name,
    dni: cliente.dni,
    telefono: cliente.phone,
    correo: cliente.email,
    tarjetas: (cliente.saved_cards || cliente.savedCards || []).map(convertirTarjeta),
    preferencias: cliente.preferences || { correo: true, novedades: false },
    esAdmin: Boolean(cliente.is_admin),
  };
}

function guardarSesion(respuesta) {
  guardarTokenApi(respuesta.token);
  return convertirCliente(respuesta.user);
}

export async function registrarClienteApi(cliente) {
  const respuesta = await solicitarApi('/clientes', {
    method: 'POST',
    body: {
      name: cliente.nombre,
      email: cliente.correo,
      dni: cliente.dni,
      phone: cliente.telefono,
      password: cliente.clave,
    },
  });

  return guardarSesion(respuesta);
}

export async function iniciarSesionApi({ correo, clave }) {
  const respuesta = await solicitarApi('/login', {
    method: 'POST',
    body: { email: correo, password: clave },
  });

  return guardarSesion(respuesta);
}

export async function obtenerClienteApi() {
  const cliente = await solicitarApi('/cliente');
  return convertirCliente(cliente);
}

export async function actualizarClienteApi(cliente) {
  const respuesta = await solicitarApi('/cliente', {
    method: 'PUT',
    body: {
      name: cliente.nombre,
      email: cliente.correo,
      dni: cliente.dni,
      phone: cliente.telefono,
      preferences: cliente.preferencias,
    },
  });

  return convertirCliente(respuesta);
}

export async function cerrarSesionApi() {
  if (!window.sessionStorage.getItem('mirador-api-token')) return;

  try {
    await solicitarApi('/logout', { method: 'POST' });
  } finally {
    quitarTokenApi();
  }
}

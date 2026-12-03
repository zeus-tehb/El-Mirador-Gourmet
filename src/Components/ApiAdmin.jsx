import { solicitarApi } from './ApiBase';

export const listarResumenAdminApi = () => solicitarApi('/admin/dashboard');
export const listarClientesAdminApi = () => solicitarApi('/admin/clientes');
export const crearClienteAdminApi = (cliente) => solicitarApi('/admin/clientes', {
  method: 'POST',
  body: {
    name: cliente.nombre,
    email: cliente.correo,
    dni: cliente.dni,
    phone: cliente.telefono,
    password: cliente.clave,
  },
});
export const actualizarClienteAdminApi = (cliente) => solicitarApi(`/admin/clientes/${cliente.id}`, {
  method: 'PUT',
  body: {
    name: cliente.nombre,
    email: cliente.correo,
    dni: cliente.dni,
    phone: cliente.telefono,
  },
});
export const eliminarClienteAdminApi = (id) => solicitarApi(`/admin/clientes/${id}`, { method: 'DELETE' });

export const listarReservasAdminApi = () => solicitarApi('/admin/reservas');
export const crearReservaAdminApi = (reserva) => solicitarApi('/admin/reservas', {
  method: 'POST',
  body: reserva,
});
export const actualizarReservaAdminApi = (id, changes) => solicitarApi(`/admin/reservas/${id}`, {
  method: 'PUT',
  body: changes,
});

export const listarMesasAdminApi = () => solicitarApi('/admin/mesas');
export const crearMesaAdminApi = (mesa) => solicitarApi('/admin/mesas', {
  method: 'POST',
  body: mesa,
});
export const actualizarMesaAdminApi = (id, mesa) => solicitarApi(`/admin/mesas/${id}`, {
  method: 'PUT',
  body: mesa,
});

export const listarMenuAdminApi = () => solicitarApi('/admin/menu');
export const guardarPlatoAdminApi = (plato) => solicitarApi(
  plato.id ? `/admin/menu/${plato.id}` : '/admin/menu',
  {
    method: plato.id ? 'PUT' : 'POST',
    body: {
      name: plato.nombre,
      category: plato.categoria,
      price: Number(plato.precio),
      description: plato.descripcion || null,
      is_available: plato.disponible === 'Disponible',
      sort_order: Number(plato.orden || 0),
    },
  },
);
export const eliminarPlatoAdminApi = (id) => solicitarApi(`/admin/menu/${id}`, { method: 'DELETE' });

export const obtenerConfiguracionApi = () => solicitarApi('/horarios');
export const guardarConfiguracionAdminApi = (configuracion) => solicitarApi('/admin/horarios', {
  method: 'PUT',
  body: configuracion,
});

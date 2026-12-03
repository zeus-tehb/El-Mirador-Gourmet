import { solicitarApi } from './ApiBase';

export function toApiTime(time) {
  const match = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(time);
  if (!match) return time;

  const [, hourText, minutes, period] = match;
  const hour = Number(hourText) % 12 + (period.toLowerCase() === 'pm' ? 12 : 0);

  return `${String(hour).padStart(2, '0')}:${minutes}`;
}

export async function listarReservasApi() {
  const reservas = await solicitarApi('/reservas');

  return reservas.map((reserva) => ({
    id: String(reserva.id),
    table: reserva.restaurant_table?.number || '',
    guest: reserva.user?.name || '',
    dni: reserva.user?.dni || '',
    phone: reserva.user?.phone || '',
    email: reserva.user?.email || '',
    people: reserva.guests,
    time: reserva.reservation_time.slice(0, 5),
    space: reserva.zone,
    status: reserva.status,
    payment: reserva.payment_status,
    paymentReference: reserva.payment_reference || '',
    notes: reserva.notes || '',
    dishes: (reserva.dishes || []).map((dish) => `${dish.cantidad}× ${dish.nombre}`),
    fecha: reserva.reservation_date,
  }));
}

export function crearReservaApi(reserva) {
  return solicitarApi('/reservas', {
    method: 'POST',
    body: {
      reservation_date: reserva.fecha,
      reservation_time: toApiTime(reserva.hora),
      guests: Number(reserva.comensales),
      zone: reserva.ambiente,
      restaurant_table_id: Number(reserva.mesaId),
      payment_method: reserva.metodoPago,
      payment_plan: reserva.paymentPlan,
      payment_reference: reserva.paymentReference || null,
      notes: reserva.notas || null,
      dishes: reserva.platos,
    },
  });
}

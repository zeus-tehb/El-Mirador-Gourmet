import { fireEvent, render, screen } from '@testing-library/react';
import Admin from './Admin';

jest.mock('./ApiAdmin', () => ({
  listarResumenAdminApi: () => Promise.resolve({ customers: 2, pending_reservations: 2, paid_amount: 0 }),
  listarClientesAdminApi: () => Promise.resolve([]),
  listarReservasAdminApi: () => Promise.resolve([
    {
      id: '1',
      fecha: '2026-12-04',
      time: '17:00',
      space: 'Salón principal',
      status: 'Pendiente',
      guest: 'Cliente Uno',
      table: '12',
      people: 2,
      dni: '11111111',
      phone: '999999999',
      email: 'cliente1@example.test',
      notes: '',
      dishes: [],
      payment: 'Pendiente',
      payment_plan: 'total',
      total_amount: 40,
      amount_due: 40,
    },
    {
      id: '2',
      fecha: '2026-12-05',
      time: '14:00',
      space: 'Terraza',
      status: 'Pendiente',
      guest: 'Cliente Dos',
      table: '3',
      people: 4,
      dni: '22222222',
      phone: '988888888',
      email: 'cliente2@example.test',
      notes: '',
      dishes: [],
      payment: 'Pendiente',
      payment_plan: 'total',
      total_amount: 40,
      amount_due: 40,
    },
  ]),
  listarMesasAdminApi: () => Promise.resolve([]),
  listarMenuAdminApi: () => Promise.resolve([]),
}));

jest.mock('../businessHours', () => ({
  getScheduleForDate: () => ({ enabled: true }),
  useBusinessHours: () => ({ error: '' }),
}));

test('shows reservations from every date by default', async () => {
  render(<Admin onExit={() => {}} />);

  fireEvent.click(screen.getByRole('button', { name: /Reservas/ }));

  expect(await screen.findByText('2 reservas encontradas')).toBeTruthy();
  expect(screen.getByLabelText('Fecha (opcional)').value).toBe('');
  expect(screen.getByText('RESERVAS EN TOTAL')).toBeTruthy();
  expect(screen.getByText('2026-12-04 · Mesa 12 · 2 personas')).toBeTruthy();
  expect(screen.getByText('Cliente Uno')).toBeTruthy();
  expect(screen.getByText('Cliente Dos')).toBeTruthy();
});

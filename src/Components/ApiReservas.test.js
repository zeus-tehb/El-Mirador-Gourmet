import { crearReservaApi } from './ApiReservas';

const fetchOriginal = global.fetch;

describe('crearReservaApi', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 1 }),
    });
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  test.each([
    ['12:00 am', '00:00'],
    ['12:00 pm', '12:00'],
    ['8:30 pm', '20:30'],
    ['19:00', '19:00'],
  ])('sends %s as API time %s', async (hora, expectedTime) => {
    await crearReservaApi({
      fecha: '2026-12-05',
      hora,
      comensales: '2',
      ambiente: 'Terraza',
      mesaId: '1',
      metodoPago: 'efectivo',
      platos: [],
    });

    const [, options] = global.fetch.mock.calls[0];
    expect(JSON.parse(options.body).reservation_time).toBe(expectedTime);
  });

  test('persists the selected payment plan and menu item identifiers', async () => {
    await crearReservaApi({
      fecha: '2026-12-05',
      hora: '8:30 pm',
      comensales: '2',
      ambiente: 'Terraza',
      mesaId: '4',
      metodoPago: 'transferencia',
      paymentPlan: 'adelanto',
      paymentReference: 'TRX-123456',
      platos: [{ id: 12, cantidad: 2 }],
    });

    const [, options] = global.fetch.mock.calls[0];
    expect(JSON.parse(options.body)).toMatchObject({
      payment_plan: 'adelanto',
      payment_reference: 'TRX-123456',
      dishes: [{ id: 12, cantidad: 2 }],
    });
    expect(options.body).not.toContain('cvv');
  });
});

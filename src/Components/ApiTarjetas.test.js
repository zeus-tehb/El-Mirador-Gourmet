import { agregarTarjetaApi } from './ApiTarjetas';

const fetchOriginal = global.fetch;

describe('agregarTarjetaApi', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 8,
        cardholder_name: 'Luis Pérez',
        brand: 'Visa',
        last_four: '4242',
        expiration_month: 12,
        expiration_year: 2030,
      }),
    });
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  test('sends and returns only masked card details', async () => {
    const tarjeta = await agregarTarjetaApi({
      numero: '4242 4242 4242 4242',
      titular: 'Luis Pérez',
      vencimiento: '12/30',
    });

    const [, options] = global.fetch.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({
      cardholder_name: 'Luis Pérez',
      brand: 'Visa',
      last_four: '4242',
      expiration_month: 12,
      expiration_year: 2030,
    });
    expect(options.body).not.toContain('4242 4242 4242 4242');
    expect(tarjeta).toEqual({
      id: '8',
      titular: 'Luis Pérez',
      ultimosDigitos: '4242',
      vencimiento: '12/30',
      marca: 'Visa',
    });
  });
});

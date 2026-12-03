import { crearContenidoQrReserva } from './NuevaReserva';

describe('crearContenidoQrReserva', () => {
  test('includes reservation details and the amount to pay', () => {
    const contenido = crearContenidoQrReserva({
      fecha: '4 de diciembre de 2026',
      hora: '5:00 pm',
      comensales: '2',
      ambiente: 'Salón principal',
      mesa: '10',
      metodo: 'Yape',
      importe: 49,
      total: 98,
      platos: [{ cantidad: 1, nombre: 'Lomo fino al vino tinto' }],
    });

    expect(contenido).toContain('Monto a pagar: S/ 49.00');
    expect(contenido).toContain('Total de reserva: S/ 98.00');
    expect(contenido).toContain('Fecha: 4 de diciembre de 2026');
    expect(contenido).toContain('Ambiente: Salón principal');
    expect(contenido).toContain('Mesa: 10');
    expect(contenido).toContain('1 x Lomo fino al vino tinto');
  });
});

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  formatBusinessTime,
  getEnvironmentPrice,
  getLastReservationTime,
  getReservationSlots,
  getScheduleForDate,
  useBusinessHours,
} from '../businessHours';
import { crearReservaApi } from './ApiReservas';
import { agregarTarjetaApi } from './ApiTarjetas';
import { useApiMesas } from './ApiMesas';
import { useApiMenu } from './ApiMenu';
import '../NuevaReserva.css';

const ambientes = [
  { nombre: 'Terraza', detalle: 'Al aire libre, junto a la costa', icono: '☼' },
  { nombre: 'Salón principal', detalle: 'Un espacio cálido y elegante', icono: '⌂' },
  { nombre: 'Zona privada', detalle: 'Un espacio íntimo para compartir', icono: '◇' },
];

const posicionesMesas = {
  '01': { left: '16.5%', top: '29%' },
  '02': { left: '31.5%', top: '29%' },
  '03': { left: '16%', top: '43.5%' },
  '04': { left: '45%', top: '45.5%' },
  '05': { left: '53%', top: '57%' },
  '06': { left: '60.5%', top: '57%' },
  '07': { left: '68.5%', top: '57%' },
  '08': { left: '54%', top: '72.5%' },
  '09': { left: '61%', top: '76%' },
  '10': { left: '68%', top: '76%' },
  '11': { left: '55%', top: '87%' },
  '12': { left: '72%', top: '22%' },
  '13': { left: '16.5%', top: '60.5%' },
  '14': { left: '23.5%', top: '60.5%' },
  '15': { left: '31.5%', top: '60.5%' },
  '16': { left: '16.5%', top: '74%' },
  '17': { left: '24%', top: '74%' },
  '18': { left: '31.5%', top: '74%' },
  '19': { left: '38%', top: '74%' },
  '20': { left: '38%', top: '92%' },
  '21': { left: '45%', top: '92%' },
  '22': { left: '63.5%', top: '87%' },
};

const estadosMesa = {
  available: 'Libre',
  occupied: 'Ocupada',
  booked: 'Reservada',
  cleaning: 'En limpieza',
};

const metodosPago = [
  { id: 'tarjeta', nombre: 'Tarjeta', detalle: 'Crédito o débito' },
  { id: 'transferencia', nombre: 'Transferencia', detalle: 'Ingresa el número de operación' },
  { id: 'yape', nombre: 'Yape', detalle: 'Billetera móvil' },
  { id: 'plin', nombre: 'Plin', detalle: 'Billetera móvil' },
  { id: 'sip', nombre: 'SIP', detalle: 'Aplicativo móvil' },
  { id: 'efectivo', nombre: 'Efectivo', detalle: 'En el restaurante antes de recibir la mesa' },
];

function fechaLocal(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function crearContenidoQrReserva({
  fecha,
  hora,
  comensales,
  ambiente,
  mesa,
  metodo,
  importe,
  total,
  platos,
}) {
  return [
    'El Mirador Gourmet',
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    `Comensales: ${comensales}`,
    `Ambiente: ${ambiente}`,
    `Mesa: ${mesa}`,
    `Método: ${metodo}`,
    `Monto a pagar: S/ ${importe.toFixed(2)}`,
    `Total de reserva: S/ ${total.toFixed(2)}`,
    ...platos.map((plato) => `${plato.cantidad} x ${plato.nombre}`),
  ].join('\n');
}

export default function NuevaReserva({ cliente, onUpdate }) {
  const businessHours = useBusinessHours();
  const [fecha, setFecha] = useState('');
  const [comensales, setComensales] = useState('2');
  const [horario, setHorario] = useState('');
  const [ambiente, setAmbiente] = useState('Terraza');
  const [mesaSeleccionadaId, setMesaSeleccionadaId] = useState('');
  const [cantidades, setCantidades] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [errorApi, setErrorApi] = useState('');
  const [enviandoReserva, setEnviandoReserva] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [modalidadPago, setModalidadPago] = useState('adelanto');
  const [metodoPago, setMetodoPago] = useState('');
  const [numeroOperacion, setNumeroOperacion] = useState('');
  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [titularTarjeta, setTitularTarjeta] = useState('');
  const [vencimientoTarjeta, setVencimientoTarjeta] = useState('');
  const [cvvTarjeta, setCvvTarjeta] = useState('');
  const [guardarTarjeta, setGuardarTarjeta] = useState(false);
  const [tarjetaNueva, setTarjetaNueva] = useState(() => !cliente?.tarjetas?.length);
  const [tarjetaGuardadaId, setTarjetaGuardadaId] = useState(() => cliente?.tarjetas?.[0]?.id || '');
  const [tarjetasAdicionales, setTarjetasAdicionales] = useState([]);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const tarjetasGuardadas = [
    ...(cliente?.tarjetas || []),
    ...tarjetasAdicionales.filter((tarjeta) => !cliente?.tarjetas?.some((saved) => saved.id === tarjeta.id)),
  ];
  const tarjetaGuardada = tarjetasGuardadas.find((tarjeta) => tarjeta.id === tarjetaGuardadaId);
  const { mesas, cargando: cargandoMesas, error: errorMesas } = useApiMesas({
    fecha,
    hora: horario,
    comensales,
    ambiente,
  });
  const { platos: menu, cargando: cargandoMenu, error: errorMenu } = useApiMenu();
  const menuCategories = menu.reduce((categories, plato) => {
    const category = plato.category || 'Carta';
    if (!categories[category]) categories[category] = [];
    categories[category].push(plato);
    return categories;
  }, {});
  const platosSeleccionados = menu
    .filter((plato) => cantidades[plato.id])
    .map((plato) => ({
      id: plato.id,
      nombre: plato.name,
      precio: Number(plato.price),
      cantidad: cantidades[plato.id],
    }));
  const totalPlatos = platosSeleccionados.reduce((total, plato) => (
    total + plato.precio * plato.cantidad
  ), 0);
  const tarifaAmbiente = getEnvironmentPrice(businessHours.pricing, ambiente, Number(comensales));
  const totalReserva = Math.round((tarifaAmbiente + totalPlatos) * 100) / 100;
  const importePago = modalidadPago === 'adelanto'
    ? Math.round(totalReserva * 50) / 100
    : totalReserva;
  const saldoRestante = Math.round((totalReserva - importePago) * 100) / 100;
  const metodoPagoNombre = metodosPago.find((metodo) => metodo.id === metodoPago)?.nombre || '';
  const fechaReservaTexto = fecha
    ? new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    : '';
  const horarioDelDia = fecha ? getScheduleForDate(fecha, businessHours) : null;
  const horarios = getReservationSlots(horarioDelDia, fecha);
  const mesasDisponibles = mesas.filter((mesa) => (
    mesa.zone === ambiente
    && mesa.status === 'available'
    && mesa.seats >= Number(comensales)
  ));
  const mesasDelAmbiente = mesas.filter((mesa) => mesa.zone === ambiente);
  const mesaSeleccionada = mesas.find((mesa) => String(mesa.id) === mesaSeleccionadaId);
  const contenidoQrReserva = crearContenidoQrReserva({
    fecha: fechaReservaTexto,
    hora: horario,
    comensales,
    ambiente,
    mesa: mesaSeleccionada?.number || 'Por asignar',
    metodo: metodoPagoNombre,
    importe: importePago,
    total: totalReserva,
    platos: platosSeleccionados,
  });

  useEffect(() => {
    const seleccion = mesas.find((mesa) => String(mesa.id) === mesaSeleccionadaId);
    if (
      seleccion
      && (
        seleccion.zone !== ambiente
        || seleccion.status !== 'available'
        || seleccion.seats < Number(comensales)
      )
    ) {
      setMesaSeleccionadaId('');
    }
  }, [ambiente, comensales, mesas, mesaSeleccionadaId]);

  function cambiarCantidad(id, cantidad) {
    setCantidades((actuales) => ({ ...actuales, [id]: Math.max(0, cantidad) }));
  }

  function revisarReserva(event) {
    event.preventDefault();
    if (
      !cliente
      || businessHours.loading
      || businessHours.error
      || !horarioDelDia?.enabled
      || !fecha
      || !horario
      || !mesaSeleccionadaId
      || cargandoMesas
    ) return;
    setMensaje('');
    setErrorApi('');
    setSolicitudEnviada(false);
    setCheckoutAbierto(true);
  }

  async function registrarSolicitud(event) {
    event.preventDefault();
    if (!metodoPago) return;
    if (metodoPago === 'transferencia' && !numeroOperacion.trim()) {
      setErrorApi('Ingresa el número de operación de tu transferencia.');
      return;
    }
    if (metodoPago === 'tarjeta' && tarjetaNueva) {
      const digits = numeroTarjeta.replace(/\D/g, '');
      const expiry = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(vencimientoTarjeta);
      const validCvv = /^\d{3,4}$/.test(cvvTarjeta);
      const expiryMonth = expiry ? Number(expiry[1]) : 0;
      const expiryYear = expiry ? 2000 + Number(expiry[2]) : 0;
      const today = new Date();
      const isExpired = expiryYear < today.getFullYear()
        || (expiryYear === today.getFullYear() && expiryMonth < today.getMonth() + 1);

      if (digits.length < 12 || digits.length > 19) {
        setErrorApi('Ingresa un número de tarjeta de 12 a 19 dígitos.');
        return;
      }
      if (!expiry) {
        setErrorApi('Ingresa el vencimiento en formato MM/AA, por ejemplo 12/30.');
        return;
      }
      if (isExpired) {
        setErrorApi('La tarjeta está vencida. Ingresa una fecha futura, por ejemplo 12/30.');
        return;
      }
      if (!titularTarjeta.trim() || !validCvv) {
        setErrorApi('Revisa el nombre del titular y el código de seguridad.');
        return;
      }
      if (guardarTarjeta && !onUpdate) {
        setErrorApi('No se pudo conectar la cuenta para guardar la tarjeta.');
        return;
      }
    }
    if (metodoPago === 'tarjeta' && !tarjetaNueva && !tarjetaGuardada) {
      setErrorApi('Selecciona una tarjeta guardada o ingresa una nueva tarjeta.');
      return;
    }

    setEnviandoReserva(true);
    setErrorApi('');
    let tarjetaGuardadaDuranteEnvio = false;
    try {
      if (metodoPago === 'tarjeta' && tarjetaNueva && guardarTarjeta) {
        const tarjeta = await agregarTarjetaApi({
          numero: numeroTarjeta,
          titular: titularTarjeta,
          vencimiento: vencimientoTarjeta,
        });
        tarjetaGuardadaDuranteEnvio = true;
        setTarjetasAdicionales((current) => [...current, tarjeta]);
        setTarjetaGuardadaId(tarjeta.id);
        setTarjetaNueva(false);
        setGuardarTarjeta(false);
        setNumeroTarjeta('');
        setTitularTarjeta('');
        setVencimientoTarjeta('');
        setCvvTarjeta('');
        await onUpdate({
          ...cliente,
          tarjetas: [...tarjetasGuardadas, tarjeta],
        });
      }

      await crearReservaApi({
        fecha,
        hora: horario,
        comensales,
        ambiente,
        mesaId: mesaSeleccionadaId,
        metodoPago,
        paymentPlan: modalidadPago,
        paymentReference: metodoPago === 'transferencia' ? numeroOperacion.trim() : null,
        platos: platosSeleccionados.map(({ id, cantidad }) => ({ id, cantidad })),
      });
      setSolicitudEnviada(true);
      setMensaje('Solicitud de reserva recibida. El pago está pendiente de confirmación.');
    } catch (apiError) {
      setErrorApi(tarjetaGuardadaDuranteEnvio
        ? `La tarjeta quedó guardada, pero la reserva no se completó: ${apiError.message}`
        : apiError.message);
    } finally {
      setEnviandoReserva(false);
    }
  }

  return (
    <section className="nueva-reserva">
      <header className="nueva-reserva__portada">
        <img src={`${process.env.PUBLIC_URL}/img/reservas-el-mirador.jpg`} alt="" aria-hidden="true" />
        <div>
          <a className="nueva-reserva__volver" href="#inicio">← Volver a home</a>
          <p>EL MIRADOR GOURMET · MIRAFLORES</p>
          <h1>Tu mesa, frente al mar</h1>
          <span>Un momento especial comienza con una buena mesa.</span>
        </div>
      </header>

      <div className="nueva-reserva__contenido">
        <form className="reserva-formulario" onSubmit={revisarReserva}>
          <div className="reserva-formulario__encabezado">
            <div>
              <span className="reserva-etiqueta">RESERVACIONES</span>
              <h2>Planeemos tu visita</h2>
            </div>
            <span className="reserva-paso">1 — 3</span>
          </div>

          <section className="reserva-seccion">
            <div className="reserva-seccion__titulo">
              <span>01</span>
              <div><h3>Fecha y comensales</h3><p>Elige cuándo vienes y cuántos te acompañan.</p></div>
            </div>
            <div className="reserva-campos reserva-campos--dos">
              <label>
                Fecha de visita
                <input
                  type="date"
                  name="fecha"
                  min={fechaLocal(new Date())}
                  value={fecha}
                  onChange={(event) => {
                    setFecha(event.target.value);
                    setHorario('');
                    setMesaSeleccionadaId('');
                    setMensaje('');
                  }}
                  required
                />
              </label>
              <label>
                Número de comensales
                <select value={comensales} onChange={(event) => {
                  setComensales(event.target.value);
                  setMesaSeleccionadaId('');
                }}>
                  {Array.from({ length: 12 }, (_, indice) => indice + 1).map((numero) => (
                    <option key={numero} value={numero}>{numero} {numero === 1 ? 'persona' : 'personas'}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="reserva-seccion">
            <div className="reserva-seccion__titulo">
              <span>02</span>
              <div><h3>Elige tu horario</h3><p>Las mesas se reservan por 120 minutos.</p></div>
            </div>
            <div className="reserva-horarios" role="group" aria-label="Horarios disponibles">
              {fecha && horarioDelDia?.enabled && horarios.map((hora) => (
                <button
                  className={horario === hora ? 'is-seleccionado' : ''}
                  type="button"
                  key={hora}
                  aria-pressed={horario === hora}
                  onClick={() => {
                    setHorario(hora);
                    setMesaSeleccionadaId('');
                  }}
                >
                  {hora}
                </button>
              ))}
              {!fecha && <span className="reserva-ayuda">Selecciona una fecha para consultar los horarios.</span>}
            </div>
            <div className="reserva-horarios__nota">
              {businessHours.loading && <span className="reserva-ayuda">Consultando horarios y tarifas guardados…</span>}
              {businessHours.error && <span className="reserva-ayuda" role="alert">{businessHours.error}</span>}
              {fecha && horarioDelDia?.enabled && !horario && (
                <span className="reserva-ayuda">Selecciona un horario para continuar.</span>
              )}
              <span className="reserva-tolerancia">Tolerancia de llegada: 15 minutos.</span>
            </div>
            {fecha && horarioDelDia && !horarioDelDia.enabled && (
              <div className="reserva-cerrado" role="status">
                <strong>No es posible reservar para esta fecha.</strong>
                <span>{horarioDelDia.reason || horarioDelDia.closedReason || 'El restaurante permanecerá cerrado.'}</span>
              </div>
            )}
            {fecha && horarioDelDia?.enabled && (
              <p className="reserva-ayuda">
                Atención: {formatBusinessTime(horarioDelDia.opening)}–{formatBusinessTime(horarioDelDia.closing)}.
                {' '}Último horario disponible: {formatBusinessTime(getLastReservationTime(horarioDelDia))}.
                {horarioDelDia.reason ? ` ${horarioDelDia.reason}` : ''}
              </p>
            )}
          </section>

          <section className="reserva-seccion">
            <div className="reserva-seccion__titulo">
              <span>03</span>
              <div><h3>Escoge tu ambiente</h3><p>Cuéntanos dónde te gustaría disfrutar.</p></div>
            </div>
            <div className="reserva-ambientes">
              {ambientes.map((opcion) => (
                <button
                  className={ambiente === opcion.nombre ? 'is-seleccionado' : ''}
                  type="button"
                  key={opcion.nombre}
                  aria-pressed={ambiente === opcion.nombre}
                  onClick={() => {
                    setAmbiente(opcion.nombre);
                    setMesaSeleccionadaId('');
                  }}
                >
                  <span className="reserva-ambientes__icono" aria-hidden="true">{opcion.icono}</span>
                  <strong>{opcion.nombre}</strong>
                  <small>{opcion.detalle}</small>
                </button>
              ))}
            </div>
            {cargandoMesas ? (
              <p className="reserva-ayuda">Consultando disponibilidad de mesas…</p>
            ) : errorMesas ? (
              <p className="reserva-ayuda" role="alert">{errorMesas}</p>
            ) : (
              <section className="reserva-croquis" aria-label={`Croquis de mesas en ${ambiente}`}>
                <header className="reserva-croquis__encabezado">
                  <div>
                    <h4>Mesas en {ambiente}</h4>
                    <p>Selecciona una mesa libre con capacidad para {comensales} {comensales === '1' ? 'persona' : 'personas'}.</p>
                  </div>
                  <div className="reserva-croquis__leyenda" aria-label="Estados de mesas">
                    {Object.entries(estadosMesa).map(([estado, etiqueta]) => (
                      <span key={estado}><i className={`reserva-croquis__punto reserva-croquis__punto--${estado}`} />{etiqueta}</span>
                    ))}
                  </div>
                </header>
                <div className="reserva-croquis__desplazamiento">
                  <div className="reserva-croquis__plano">
                    <img
                      src={`${process.env.PUBLIC_URL}/img/plano-mesas-el-mirador.png`}
                      alt="Plano de los ambientes y mesas de El Mirador Gourmet"
                    />
                    {mesasDelAmbiente.map((mesa) => {
                      const posicion = posicionesMesas[mesa.number];
                      if (!posicion) return null;
                      const disponible = mesa.status === 'available' && mesa.seats >= Number(comensales);
                      const seleccionada = String(mesa.id) === mesaSeleccionadaId;
                      const estado = disponible ? 'available' : mesa.status;
                      const etiquetaEstado = mesa.seats < Number(comensales) && mesa.status === 'available'
                        ? 'Capacidad insuficiente'
                        : estadosMesa[mesa.status] || 'No disponible';

                      return (
                        <button
                          className={`reserva-croquis__mesa reserva-croquis__mesa--${estado}${seleccionada ? ' is-seleccionada' : ''}`}
                          type="button"
                          key={mesa.id}
                          style={posicion}
                          disabled={!disponible}
                          aria-pressed={seleccionada}
                          aria-label={`Mesa ${mesa.number}, ${etiquetaEstado}, ${mesa.seats} personas`}
                          title={`Mesa ${mesa.number} · ${etiquetaEstado} · ${mesa.seats} personas`}
                          onClick={() => setMesaSeleccionadaId(String(mesa.id))}
                        >
                          <strong>{mesa.number}</strong>
                          <small>{etiquetaEstado}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="reserva-croquis__nota">
                  {mesasDisponibles.length
                    ? `${mesasDisponibles.length} mesa${mesasDisponibles.length === 1 ? '' : 's'} disponible${mesasDisponibles.length === 1 ? '' : 's'} para ${comensales} comensales. La disponibilidad puede cambiar.`
                    : 'No hay mesas disponibles para esta cantidad de comensales en este ambiente.'}
                </p>
                {mesaSeleccionada && (
                  <p className="reserva-croquis__seleccion" role="status">
                    Mesa {mesaSeleccionada.number} seleccionada · {mesaSeleccionada.seats} personas.
                  </p>
                )}
              </section>
            )}
          </section>

          <section className="reserva-seccion">
            <div className="reserva-seccion__titulo">
              <span>04</span>
              <div><h3>Adelanta tu pedido <em>opcional</em></h3><p>Agrega platos para que todo esté listo a tu llegada.</p></div>
            </div>
            <div className="reserva-menu">
              {cargandoMenu ? (
                <p className="reserva-ayuda">Cargando la carta…</p>
              ) : errorMenu ? (
                <p className="reserva-ayuda" role="alert">{errorMenu}</p>
              ) : Object.entries(menuCategories).map(([categoria, dishes]) => (
                <div className="reserva-menu__categoria" key={categoria}>
                  <h4>{categoria}</h4>
                  {dishes.map((plato) => (
                    <div className="reserva-plato" key={plato.id}>
                      <div><strong>{plato.name}</strong><span>S/ {Number(plato.price).toFixed(2)}</span></div>
                      <div className="reserva-plato__cantidad">
                        <button
                          type="button"
                          aria-label={`Quitar ${plato.name}`}
                          onClick={() => cambiarCantidad(plato.id, (cantidades[plato.id] || 0) - 1)}
                        >−</button>
                        <span>{cantidades[plato.id] || 0}</span>
                        <button
                          type="button"
                          aria-label={`Agregar ${plato.name}`}
                          onClick={() => cambiarCantidad(plato.id, (cantidades[plato.id] || 0) + 1)}
                        >+</button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          <div className="reserva-envio">
            <p>
              {cliente
                ? `Reserva para ${cliente.nombre}. Usaremos el teléfono y correo asociados a tu cuenta.`
                : 'Inicia sesión o regístrate para solicitar esta reserva.'}
            </p>
            <button
              type="submit"
              disabled={
                !fecha
                || !horario
                || !mesaSeleccionadaId
                || !cliente
                || !horarioDelDia?.enabled
                || businessHours.loading
                || Boolean(businessHours.error)
                || cargandoMesas
              }
            >
              Confirmar pago <span aria-hidden="true">↗</span>
            </button>
            {mensaje && <div className="reserva-envio__mensaje" role="status">{mensaje}</div>}
          </div>
        </form>

        <aside className="reserva-resumen">
          <img src={`${process.env.PUBLIC_URL}/img/reservas-el-mirador.jpg`} alt="Terraza de El Mirador Gourmet con vista al mar al atardecer" />
          <div className="reserva-resumen__cuerpo">
            <span className="reserva-etiqueta">TU EXPERIENCIA</span>
            <h2>El Mirador Gourmet</h2>
            <p>Malecón Cisneros 1210, Miraflores</p>
            <dl>
              <div><dt>Fecha</dt><dd>{fecha || 'Por elegir'}</dd></div>
              <div><dt>Comensales</dt><dd>{comensales} {comensales === '1' ? 'persona' : 'personas'}</dd></div>
              <div><dt>Horario</dt><dd>{horario || 'Por elegir'}</dd></div>
              <div><dt>Ambiente</dt><dd>{ambiente}</dd></div>
              <div><dt>Tarifa de mesa ({comensales} {comensales === '1' ? 'persona' : 'personas'})</dt><dd>S/ {tarifaAmbiente.toFixed(2)}</dd></div>
            </dl>
            {platosSeleccionados.length > 0 && (
              <div className="reserva-resumen__platos">
                <h3>Tu selección</h3>
                {platosSeleccionados.map((plato) => (
                  <p key={plato.id}><span>{plato.cantidad} × {plato.nombre}</span><b>S/ {(plato.cantidad * plato.precio).toFixed(2)}</b></p>
                ))}
              </div>
            )}
            <div className="reserva-resumen__total">
              <strong>Total de la reserva</strong>
              <strong>S/ {totalReserva.toFixed(2)}</strong>
            </div>
            <div className="reserva-resumen__nota">El total incluye la tarifa del ambiente y los platos seleccionados. La reserva se confirma al validar el pago con el restaurante.</div>
          </div>
        </aside>
      </div>
      {checkoutAbierto && (
        <div
          className="checkout-reserva__fondo"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCheckoutAbierto(false);
          }}
        >
          <section
            className="checkout-reserva"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-reserva-titulo"
          >
            <header className="checkout-reserva__encabezado">
              <div>
                <span className="reserva-etiqueta">RESUMEN DE TU RESERVA</span>
                <h2 id="checkout-reserva-titulo">Revisa y elige cómo pagar</h2>
              </div>
              <button
                className="checkout-reserva__cerrar"
                type="button"
                aria-label="Cerrar resumen de pago"
                onClick={() => setCheckoutAbierto(false)}
              >×</button>
            </header>
            <div className="checkout-reserva__detalle">
              <div><span>Cliente</span><strong>{cliente?.nombre}</strong></div>
              <div>
                <span>Fecha y hora</span>
                <strong>
                  {new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })} · {horario}
                </strong>
              </div>
              <div><span>Comensales y ambiente</span><strong>{comensales} · {ambiente}</strong></div>
              <div><span>Mesa seleccionada</span><strong>{mesaSeleccionada?.number || 'Por elegir'}</strong></div>
              <div><span>Separación de mesa</span><strong>S/ {tarifaAmbiente.toFixed(2)}</strong></div>
              {platosSeleccionados.map((plato) => (
              <div key={plato.id}>
                  <span>{plato.cantidad} × {plato.nombre}</span>
                  <strong>
                  S/ {(plato.cantidad * plato.precio).toFixed(2)}
                  </strong>
                </div>
              ))}
              <div className="checkout-reserva__gran-total">
                <span>Total</span><strong>S/ {totalReserva.toFixed(2)}</strong>
              </div>
            </div>

            {solicitudEnviada ? (
              <div className="checkout-pago-exito" role="status">
                <span aria-hidden="true">✓</span>
                <p className="reserva-etiqueta">SOLICITUD RECIBIDA</p>
                <h3>¡Tu reserva fue solicitada!</h3>
                <p>
                  Monto pendiente: <strong>S/ {importePago.toFixed(2)}</strong> con {metodosPago.find((metodo) => metodo.id === metodoPago)?.nombre}.
                  El pago se confirmará cuando el restaurante valide tu solicitud.
                </p>
                {metodoPago === 'transferencia' && (
                  <p>Número de operación registrado: <strong>{numeroOperacion}</strong></p>
                )}
                <div><span>Estado de la reserva</span><strong>Pendiente de confirmación</strong></div>
                <button className="checkout-reserva__confirmar" type="button" onClick={() => setCheckoutAbierto(false)}>
                  Volver a mi reserva
                </button>
              </div>
            ) : (
              <form className="checkout-pasarela" onSubmit={registrarSolicitud}>
                {errorApi && <p className="reserva-ayuda" role="alert">{errorApi}</p>}
                <fieldset className="checkout-reserva__opciones">
                  <legend>¿Cuánto deseas pagar?</legend>
                  <label className={modalidadPago === 'adelanto' ? 'is-seleccionado' : ''}>
                    <input
                      type="radio"
                      name="modalidad-pago"
                      value="adelanto"
                      checked={modalidadPago === 'adelanto'}
                      onChange={() => setModalidadPago('adelanto')}
                    />
                    <span>
                      <strong>50% para separar</strong>
                      <small>Saldo de S/ {saldoRestante.toFixed(2)} en el restaurante antes de recibir la mesa.</small>
                    </span>
                    <b>S/ {importePago.toFixed(2)}</b>
                  </label>
                  <label className={modalidadPago === 'total' ? 'is-seleccionado' : ''}>
                    <input
                      type="radio"
                      name="modalidad-pago"
                      value="total"
                      checked={modalidadPago === 'total'}
                      onChange={() => setModalidadPago('total')}
                    />
                    <span>
                      <strong>Pagar el total</strong>
                      <small>Cubre la tarifa de mesa y los platos seleccionados.</small>
                    </span>
                    <b>S/ {totalReserva.toFixed(2)}</b>
                  </label>
                </fieldset>

                <fieldset className="checkout-reserva__metodos">
                  <legend>Medio de pago</legend>
                  <div>
                    {metodosPago.map((metodo) => (
                      <label className={metodoPago === metodo.id ? 'is-seleccionado' : ''} key={metodo.id}>
                        <input
                          type="radio"
                          name="metodo-pago"
                          value={metodo.id}
                          checked={metodoPago === metodo.id}
                          onChange={() => {
                            setMetodoPago(metodo.id);
                            setSolicitudEnviada(false);
                            setNumeroOperacion('');
                            setGuardarTarjeta(false);
                            setErrorApi('');
                          }}
                          required
                        />
                        <strong>{metodo.nombre}</strong>
                        <small>{metodo.detalle}</small>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {metodoPago === 'tarjeta' && (
                  <fieldset className="checkout-pasarela__campos">
                    <legend>{tarjetasGuardadas.length ? 'Elige una tarjeta' : 'Datos de tarjeta'}</legend>
                    {tarjetasGuardadas.length > 0 && (
                      <div className="checkout-tarjetas-guardadas">
                        {tarjetasGuardadas.map((tarjeta) => (
                          <label
                            className={!tarjetaNueva && tarjetaGuardadaId === tarjeta.id ? 'is-seleccionado' : ''}
                            key={tarjeta.id}
                          >
                            <input
                              type="radio"
                              name="tarjeta-cuenta"
                              checked={!tarjetaNueva && tarjetaGuardadaId === tarjeta.id}
                              onChange={() => {
                                setTarjetaGuardadaId(tarjeta.id);
                                setTarjetaNueva(false);
                                setGuardarTarjeta(false);
                              }}
                            />
                            <span className="checkout-tarjetas-guardadas__marca" aria-hidden="true">▰</span>
                            <span className="checkout-tarjetas-guardadas__datos">
                              <strong>{tarjeta.marca} ···· {tarjeta.ultimosDigitos}</strong>
                              <small>{tarjeta.titular} · Vence {tarjeta.vencimiento}</small>
                            </span>
                            {!tarjetaNueva && tarjetaGuardadaId === tarjeta.id && (
                              <span className="checkout-tarjetas-guardadas__seleccion">Seleccionada</span>
                            )}
                          </label>
                        ))}
                        <label className={tarjetaNueva ? 'is-seleccionado' : ''}>
                          <input
                            type="radio"
                            name="tarjeta-cuenta"
                            checked={tarjetaNueva}
                            onChange={() => setTarjetaNueva(true)}
                          />
                          <span className="checkout-tarjetas-guardadas__otra-marca" aria-hidden="true">＋</span>
                          <span className="checkout-tarjetas-guardadas__datos">
                            <strong>Usar otra tarjeta</strong>
                            <small>Ingresa los datos de una nueva tarjeta.</small>
                          </span>
                        </label>
                      </div>
                    )}
                    {tarjetaNueva && (
                      <>
                        <label className="checkout-pasarela__ancho">
                          Nombre del titular
                          <input
                            name="titular"
                            autoComplete="off"
                            placeholder="Ej. Luis Pérez"
                            value={titularTarjeta}
                            onChange={(event) => setTitularTarjeta(event.target.value)}
                            required
                          />
                        </label>
                        <label className="checkout-pasarela__ancho">
                          Número de tarjeta
                          <input
                            name="tarjeta"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="4242 4242 4242 4242"
                            pattern="[0-9 ]{12,23}"
                            value={numeroTarjeta}
                            onChange={(event) => setNumeroTarjeta(event.target.value)}
                            required
                          />
                        </label>
                        <label>
                          Vencimiento
                          <input
                            name="vencimiento"
                            autoComplete="off"
                            placeholder="MM/AA (ej. 12/30)"
                            pattern="(0[1-9]|1[0-2])/[0-9]{2}"
                            value={vencimientoTarjeta}
                            onChange={(event) => {
                              setVencimientoTarjeta(event.target.value);
                              setErrorApi('');
                            }}
                            required
                          />
                        </label>
                        <label>
                          CVV
                          <input
                            name="cvv"
                            type="password"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="123"
                            pattern="[0-9]{3,4}"
                            value={cvvTarjeta}
                            onChange={(event) => setCvvTarjeta(event.target.value)}
                            required
                          />
                        </label>
                        <label className="checkout-pasarela__guardar">
                          <input
                            type="checkbox"
                            checked={guardarTarjeta}
                            onChange={(event) => setGuardarTarjeta(event.target.checked)}
                          />
                          Guardar tarjeta para futuras reservas
                        </label>
                        <p>
                          Por seguridad, solo guardamos el titular, la marca, el vencimiento y los últimos cuatro dígitos. El número completo y el código de seguridad no se almacenan.
                        </p>
                      </>
                    )}
                    {!tarjetaNueva && tarjetaGuardada && (
                      <p>
                        Tarjeta seleccionada: terminada en {tarjetaGuardada.ultimosDigitos}. El pago quedará pendiente de confirmación.
                      </p>
                    )}
                  </fieldset>
                )}

                {metodoPago === 'transferencia' && (
                  <fieldset className="checkout-pasarela__campos">
                    <legend>Datos de la transferencia</legend>
                    <label className="checkout-pasarela__ancho">
                      Número de operación
                      <input
                        name="payment_reference"
                        type="text"
                        autoComplete="off"
                        maxLength={80}
                        placeholder="Ingresa el código de operación"
                        value={numeroOperacion}
                        onChange={(event) => setNumeroOperacion(event.target.value)}
                        required
                      />
                    </label>
                  </fieldset>
                )}

                {['yape', 'plin', 'sip'].includes(metodoPago) && (
                  <div className="checkout-resumen-qr">
                    <div className="checkout-resumen-qr__codigo">
                      <QRCodeSVG
                        value={contenidoQrReserva}
                        size={164}
                        level="M"
                        title="Código con los datos de la reserva"
                      />
                    </div>
                    <div className="checkout-resumen-qr__contenido">
                      <h3>Datos de la reserva</h3>
                      <dl>
                        <div><dt>Fecha</dt><dd>{fechaReservaTexto}</dd></div>
                        <div><dt>Hora</dt><dd>{horario}</dd></div>
                        <div><dt>Comensales</dt><dd>{comensales}</dd></div>
                        <div><dt>Ambiente y mesa</dt><dd>{ambiente} · {mesaSeleccionada?.number || '—'}</dd></div>
                        <div><dt>Medio de pago</dt><dd>{metodoPagoNombre}</dd></div>
                        <div className="checkout-resumen-qr__monto">
                          <dt>Monto a pagar</dt>
                          <dd>S/ {importePago.toFixed(2)}</dd>
                        </div>
                      </dl>
                      <p>Escanea para consultar el detalle de la reserva. El pago queda pendiente hasta que el restaurante confirme la solicitud.</p>
                    </div>
                  </div>
                )}

                <div className="checkout-pasarela__acciones">
                  <button className="checkout-reserva__confirmar" type="submit" disabled={!metodoPago || enviandoReserva}>
                    {enviandoReserva ? 'Enviando solicitud…' : `Enviar solicitud: S/ ${importePago.toFixed(2)}`}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

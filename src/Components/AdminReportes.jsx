import { Icon, Metric, PageHeading, downloadCsv } from './AdminComun';

export default function AdminReportes({ dashboard, reservations }) {
  const cancelled = reservations.filter((reservation) => reservation.status === 'Cancelada').length;
  const confirmed = reservations.filter((reservation) => reservation.status === 'Confirmada').length;
  const pending = reservations.filter((reservation) => reservation.status === 'Pendiente').length;
  const paid = reservations.filter((reservation) => reservation.payment === 'Pagado').length;
  const unpaid = reservations.filter((reservation) => reservation.payment === 'Pendiente').length;

  function exportReport() {
    downloadCsv('reporte-reservas-el-mirador.csv', [
      ['Código', 'Cliente', 'DNI', 'Fecha', 'Hora', 'Mesa', 'Personas', 'Estado', 'Pago', 'Importe', 'N° de operación'],
      ...reservations.map((item) => [
        item.id,
        item.guest,
        item.dni,
        item.fecha,
        item.time,
        item.table,
        item.people,
        item.status,
        item.payment,
        item.amount_due ?? '',
        item.payment_reference || '',
      ]),
    ]);
  }

  return <div className="admin-content">
    <PageHeading
      title="Reportes"
      subtitle="Resumen verificable de reservas y pagos registrados."
      action={<button className="admin-button" type="button" onClick={exportReport}><Icon name="download" />Exportar reservas</button>}
    />
    <div className="admin-metrics admin-metrics--dashboard">
      <Metric dark label="IMPORTE PAGADO" value={`S/ ${Number(dashboard?.paid_amount || 0).toFixed(2)}`} note="Suma de pagos marcados como recibidos" />
      <Metric label="RESERVAS CONFIRMADAS" value={confirmed} note="En el historial actual" />
      <Metric label="PAGOS PENDIENTES" value={unpaid} note="Requieren confirmación" />
      <Metric label="PAGOS CONFIRMADOS" value={paid} note={`${cancelled} reservas canceladas; ${pending} pendientes`} />
    </div>
    <section className="admin-card admin-efficiency">
      <span className="admin-eyebrow">BASE DE DATOS</span>
      <h2>Estado de reservas</h2>
      <div className="admin-efficiency-grid">
        <div><small>Total de reservas</small><strong>{dashboard?.reservations || 0}</strong></div>
        <div><small>Clientes registrados</small><strong>{dashboard?.customers || 0}</strong></div>
        <div><small>Reservas pendientes</small><strong>{dashboard?.pending_reservations || 0}</strong></div>
        <div><small>Reservas canceladas</small><strong>{cancelled}</strong></div>
      </div>
    </section>
  </div>;
}

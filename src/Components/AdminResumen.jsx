import { Metric, PageHeading, Icon } from './AdminComun';

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function AdminResumen({ setPage, dashboard, reservations, tables }) {
  const todayReservations = reservations.filter((reservation) => reservation.fecha === localDateKey(new Date()));
  const latestReservations = [...reservations]
    .sort((first, second) => `${second.fecha} ${second.time}`.localeCompare(`${first.fecha} ${first.time}`))
    .slice(0, 4);
  const occupiedTables = tables.filter((table) => table.status === 'occupied' || table.status === 'booked').length;
  const paidAmount = Number(dashboard?.paid_amount || 0);

  return <div className="admin-content">
    <PageHeading title="Resumen" subtitle="Indicadores cargados desde la base de datos del restaurante." action={<button className="admin-button" type="button" onClick={() => window.print()}><Icon name="download" /> Imprimir resumen</button>} />
    <div className="admin-metrics admin-metrics--dashboard">
      <Metric dark label="PAGOS REGISTRADOS" value={`S/ ${paidAmount.toFixed(2)}`} note="Importe marcado como pagado" />
      <Metric label="RESERVAS DE HOY" value={todayReservations.length} note={`${todayReservations.reduce((sum, item) => sum + Number(item.people), 0)} comensales`} />
      <Metric label="CLIENTES" value={dashboard?.customers || 0} note="Cuentas registradas" />
      <Metric label="POR CONFIRMAR" value={dashboard?.pending_reservations || 0} note="Reservas pendientes" />
    </div>
    <div className="admin-dashboard-grid">
      <section className="admin-card admin-revenue">
        <div className="admin-card-heading"><div><span className="admin-eyebrow">OPERACIÓN</span><h2>Estado de las mesas</h2></div><span className="admin-today">{tables.length} mesas</span></div>
        <div className="admin-space-meter"><div><span>Ocupadas o reservadas</span><small>{occupiedTables} de {tables.length}</small></div><i><b style={{ width: `${tables.length ? (occupiedTables / tables.length) * 100 : 0}%` }} /></i></div>
        <div className="admin-space-meter"><div><span>Disponibles</span><small>{tables.filter((table) => table.status === 'available').length} mesas</small></div></div>
        <div className="admin-space-meter"><div><span>En limpieza</span><small>{tables.filter((table) => table.status === 'cleaning').length} mesas</small></div></div>
      </section>
      <section className="admin-card admin-activity">
        <span className="admin-eyebrow">REGISTROS RECIENTES</span><h2>Últimas reservas</h2>
        {latestReservations.length ? latestReservations.map((reservation) => (
          <div className="admin-activity-row" key={reservation.id}>
            <i className={`admin-dot ${reservation.status === 'Cancelada' ? 'admin-dot--gold' : 'admin-dot--teal'}`} />
            <span>{reservation.guest} · {reservation.status}<small>{reservation.fecha} · {reservation.time} · Mesa {reservation.table}</small></span>
          </div>
        )) : <p className="admin-empty">Aún no hay reservas registradas.</p>}
      </section>
    </div>
    <button className="admin-dashboard-link" type="button" onClick={() => setPage('Reservas')}>Ver gestión de reservas →</button>
  </div>;
}

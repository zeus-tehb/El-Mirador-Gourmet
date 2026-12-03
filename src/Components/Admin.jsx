import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminClientes from './AdminClientes';
import AdminResumen from './AdminResumen';
import AdminMenu from './AdminMenu';
import AdminModal from './AdminModal';
import AdminReportes from './AdminReportes';
import AdminReservas from './AdminReservas';
import AdminMesas from './AdminMesas';
import AdminHorarios from './AdminHorarios';
import { downloadCsv, Icon } from './AdminComun';
import { navigation } from '../AdminData';
import { getScheduleForDate, useBusinessHours } from '../businessHours';
import {
  actualizarClienteAdminApi,
  actualizarMesaAdminApi,
  actualizarReservaAdminApi,
  crearClienteAdminApi,
  crearMesaAdminApi,
  crearReservaAdminApi,
  eliminarClienteAdminApi,
  eliminarPlatoAdminApi,
  guardarPlatoAdminApi,
  listarClientesAdminApi,
  listarMenuAdminApi,
  listarMesasAdminApi,
  listarReservasAdminApi,
  listarResumenAdminApi,
} from './ApiAdmin';
import '../Admin.css';

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function Admin({ onExit }) {
  const businessHours = useBusinessHours();
  const [page, setPage] = useState('Resumen');
  const [dashboard, setDashboard] = useState(null);
  const [clients, setClients] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [reservationFilter, setReservationFilter] = useState('Todas');
  const [reservationSearch, setReservationSearch] = useState('');
  const [reservationDate, setReservationDate] = useState(localDateKey(new Date()));
  const [clientSearch, setClientSearch] = useState('');
  const [spaceFilter, setSpaceFilter] = useState('Todos los espacios');
  const [expanded, setExpanded] = useState('');
  const [modal, setModal] = useState('');
  const [modalEntity, setModalEntity] = useState(null);
  const [notice, setNotice] = useState('');

  const refreshData = useCallback(async () => {
    setDataLoading(true);
    setDataError('');
    try {
      const [summary, customerList, reservationList, tableList, menuList] = await Promise.all([
        listarResumenAdminApi(),
        listarClientesAdminApi(),
        listarReservasAdminApi(),
        listarMesasAdminApi(),
        listarMenuAdminApi(),
      ]);
      setDashboard(summary);
      setClients(customerList);
      setReservations(reservationList);
      setTables(tableList);
      setMenuItems(menuList);
    } catch (error) {
      setDataError(error.message);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const filteredReservations = useMemo(() => reservations.filter((reservation) => {
    const statusByFilter = { Confirmadas: 'Confirmada', Pendientes: 'Pendiente', Canceladas: 'Cancelada' };
    const matchesStatus = reservationFilter === 'Todas' || reservation.status === statusByFilter[reservationFilter];
    const query = reservationSearch.trim().toLocaleLowerCase('es');
    const matchesQuery = !query || [reservation.guest, reservation.dni, reservation.table, reservation.id]
      .some((value) => String(value || '').toLocaleLowerCase('es').includes(query));
    return matchesStatus
      && matchesQuery
      && (spaceFilter === 'Todos los espacios' || reservation.space === spaceFilter)
      && (!reservationDate || reservation.fecha === reservationDate);
  }), [reservations, reservationFilter, reservationSearch, reservationDate, spaceFilter]);
  const reservationCounts = useMemo(() => ({
    Todas: reservations.filter((item) => !reservationDate || item.fecha === reservationDate).length,
    Confirmadas: reservations.filter((item) => (!reservationDate || item.fecha === reservationDate) && item.status === 'Confirmada').length,
    Pendientes: reservations.filter((item) => (!reservationDate || item.fecha === reservationDate) && item.status === 'Pendiente').length,
    Canceladas: reservations.filter((item) => (!reservationDate || item.fecha === reservationDate) && item.status === 'Cancelada').length,
  }), [reservations, reservationDate]);

  function notify(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }

  async function updateReservation(id, changes) {
    const updated = await actualizarReservaAdminApi(id, {
      ...(changes.status ? { status: changes.status } : {}),
      ...(changes.payment ? { payment_status: changes.payment } : {}),
    });
    setReservations((items) => items.map((item) => item.id === id ? updated : item));
    return updated;
  }

  function exportReservations() {
    downloadCsv('reservas-el-mirador.csv', [
      ['Código', 'Cliente', 'Mesa', 'Personas', 'Fecha', 'Hora', 'Ubicación', 'Estado', 'Pago', 'N° de operación'],
      ...reservations.map((item) => [item.id, item.guest, item.table, item.people, item.fecha, item.time, item.space, item.status, item.payment, item.payment_reference || '']),
    ]);
  }

  async function saveModal(values) {
    if (modal === 'client') {
      await crearClienteAdminApi({
        nombre: values['Nombre completo'],
        dni: values.DNI,
        telefono: values.Teléfono,
        correo: values['Correo electrónico'],
        clave: values['Contraseña'],
      });
    } else if (modal === 'editClient') {
      await actualizarClienteAdminApi({
        id: modalEntity.id,
        nombre: values['Nombre completo'],
        dni: values.DNI,
        telefono: values.Teléfono,
        correo: values['Correo electrónico'],
      });
    } else if (modal === 'dish' || modal === 'editDish') {
      await guardarPlatoAdminApi({
        id: modal === 'editDish' ? modalEntity.id : undefined,
        nombre: values['Nombre del plato'],
        categoria: values.Categoría,
        precio: values['Precio (S/)'],
        descripcion: values.Descripción,
        disponible: values.Estado || 'Disponible',
        orden: modalEntity?.sort_order || 0,
      });
    } else if (modal === 'table') {
      await crearMesaAdminApi({
        number: values['Número de mesa'],
        seats: Number(values['Capacidad (personas)']),
        zone: values.Zona,
        status: values.Estado,
      });
    } else if (modal === 'editTable') {
      await actualizarMesaAdminApi(modalEntity.id, {
        number: values['Número de mesa'],
        seats: Number(values['Capacidad (personas)']),
        zone: values.Zona,
        status: values.Estado,
      });
    } else if (modal === 'reservation') {
      await crearReservaAdminApi({
        user_id: Number(values.Cliente),
        restaurant_table_id: Number(values.Mesa),
        reservation_date: values.Fecha,
        reservation_time: values.Hora,
        guests: Number(values.Comensales),
        zone: values.Zona,
        payment_method: values['Medio de pago'],
        payment_plan: values['Plan de pago'],
      });
    }

    setModal('');
    setModalEntity(null);
    notify('Cambios guardados correctamente.');
    await refreshData();
  }

  async function deleteClient(client) {
    try {
      await eliminarClienteAdminApi(client.id);
      notify('Cliente eliminado.');
      await refreshData();
    } catch (error) {
      notify(error.message);
    }
  }

  async function deleteDish(dish) {
    try {
      await eliminarPlatoAdminApi(dish.id);
      notify('Plato eliminado.');
      await refreshData();
    } catch (error) {
      notify(error.message);
    }
  }

  const primaryButton = (text, onClick) => (
    <button className="admin-button admin-button--primary" type="button" onClick={onClick}>
      <Icon name="plus" size={15} />{text}
    </button>
  );
  const todaySchedule = getScheduleForDate(localDateKey(new Date()), businessHours);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand__seal">MG</div>
          <div><strong>EL MIRADOR</strong><small>GOURMET</small></div>
        </div>
        <nav className="admin-side-nav" aria-label="Administración">
          {navigation.map((group) => <div className="admin-nav-group" key={group.section}>
            <p>{group.section}</p>
            {group.items.map((item) => <button key={item.label} className={`admin-nav-link${page === item.label ? ' is-active' : ''}`} type="button" onClick={() => setPage(item.label)}>
              <Icon name={item.icon} /><span>{item.label}</span>{item.badge && <small>{dashboard?.pending_reservations || 0}</small>}
            </button>)}
          </div>)}
        </nav>
        <div className="admin-profile">
          <div className="admin-avatar">AD</div>
          <div><strong>Administrador</strong><small>Cuenta autorizada</small></div>
          <button type="button" aria-label="Volver al sitio" title="Volver al sitio" onClick={onExit}>↪</button>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div><span>ADMINISTRACIÓN</span><strong>{page}</strong></div>
          <div className="admin-topbar__right"><span className={!todaySchedule.enabled ? 'is-closed' : ''}><i /> Restaurante {todaySchedule.enabled ? 'abierto' : 'cerrado'}</span><button type="button" aria-label="Notificaciones" onClick={() => notify('No tienes notificaciones nuevas.')}><Icon name="bell" size={18}/><b>{dashboard?.pending_reservations || 0}</b></button></div>
        </header>
        <main className="admin-main">
          {dataLoading && <p className="admin-empty" role="status">Cargando datos guardados…</p>}
          {dataError && <p className="admin-empty" role="alert">{dataError}</p>}
          {businessHours.error && <p className="admin-empty" role="alert">{businessHours.error}</p>}
          {page === 'Resumen' && <AdminResumen setPage={setPage} dashboard={dashboard} reservations={reservations} tables={tables} />}
          {page === 'Reservas' && <AdminReservas
            reservations={filteredReservations}
            allReservations={reservations}
            counts={reservationCounts}
            currentFilter={reservationFilter}
            setFilter={setReservationFilter}
            search={reservationSearch}
            setSearch={setReservationSearch}
            date={reservationDate}
            setDate={setReservationDate}
            space={spaceFilter}
            setSpace={setSpaceFilter}
            expanded={expanded}
            setExpanded={setExpanded}
            updateReservation={updateReservation}
            exportReservations={exportReservations}
            openModal={() => { setModal('reservation'); setModalEntity(null); }}
            notify={notify}
            primaryButton={primaryButton}
          />}
          {page === 'Mesas' && <AdminMesas
            tables={tables}
            onAssign={() => { setModal('table'); setModalEntity(null); }}
            onEditTable={(table) => { setModal('editTable'); setModalEntity(table); }}
            notify={notify}
            primaryButton={primaryButton}
          />}
          {page === 'Carta y pedidos' && <AdminMenu
            menuItems={menuItems}
            openModal={() => { setModal('dish'); setModalEntity(null); }}
            onEditDish={(dish) => { setModal('editDish'); setModalEntity(dish); }}
            onDeleteDish={deleteDish}
            notify={notify}
            primaryButton={primaryButton}
          />}
          {page === 'Clientes' && <AdminClientes
            clients={clients}
            search={clientSearch}
            setSearch={setClientSearch}
            openModal={() => { setModal('client'); setModalEntity(null); }}
            onEditClient={(client) => { setModal('editClient'); setModalEntity(client); }}
            onDeleteClient={deleteClient}
            notify={notify}
          />}
          {page === 'Reportes' && <AdminReportes dashboard={dashboard} reservations={reservations} />}
          {page === 'Horarios y cierres' && <AdminHorarios notify={notify} />}
        </main>
      </div>
      {notice && <div className="admin-toast" role="status">{notice}</div>}
      {modal && <AdminModal
        type={modal}
        close={() => { setModal(''); setModalEntity(null); }}
        save={saveModal}
        clients={clients}
        tables={tables}
        client={modal === 'editClient' ? modalEntity : null}
        dish={modal === 'editDish' ? modalEntity : null}
        table={modal === 'editTable' ? modalEntity : null}
      />}
    </div>
  );
}

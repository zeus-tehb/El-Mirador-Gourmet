import { Icon, PageHeading, downloadCsv } from './AdminComun';

export default function AdminClientes({ clients, search, setSearch, openModal, onEditClient, onDeleteClient, notify }) {
  const visibleClients = clients.filter((client) => (
    `${client.name} ${client.dni} ${client.phone} ${client.email}`.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es'))
  ));
  const formatLastVisit = (value) => value
    ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('es-PE')
    : 'Sin reservas';
  return <div className="admin-content">
    <PageHeading title="Clientes" subtitle="Cuentas registradas y su historial de reservas." action={<button className="admin-button admin-button--primary" type="button" onClick={openModal}><Icon name="plus" size={15} />Nuevo cliente</button>} />
    <div className="admin-client-tools"><label className="admin-search"><Icon name="search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, DNI o teléfono..." /></label><button className="admin-button" type="button" onClick={() => { downloadCsv('clientes-el-mirador.csv', [['Cliente', 'DNI', 'Teléfono', 'Correo', 'Reservas', 'Última reserva'], ...visibleClients.map((client) => [client.name, client.dni, client.phone, client.email, client.visits, formatLastVisit(client.last_visit)])]); notify('Base de clientes exportada.'); }}><Icon name="download" />Exportar base</button></div>
    <div className="admin-client-table-wrap"><table className="admin-client-table"><thead><tr><th>CLIENTE</th><th>DOCUMENTO</th><th>CONTACTO</th><th>RESERVAS</th><th>ÚLTIMA RESERVA</th><th>ACCIONES</th></tr></thead><tbody>{visibleClients.map((client) => <tr key={client.id}><td><div className="admin-client-name"><i>{client.initials}</i><strong>{client.name}</strong></div></td><td>{client.dni}</td><td>{client.phone}<br />{client.email}</td><td>{client.visits}</td><td>{formatLastVisit(client.last_visit)}</td><td><div className="admin-client-actions"><button type="button" onClick={() => onEditClient(client)}>Editar</button><button type="button" onClick={() => { if (window.confirm(`¿Eliminar la cuenta de ${client.name}?`)) onDeleteClient(client); }}>Eliminar</button></div></td></tr>)}</tbody></table>{!visibleClients.length && <p className="admin-empty">No se encontraron clientes.</p>}</div>
  </div>;
}

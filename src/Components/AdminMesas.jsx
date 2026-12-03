import { useState } from 'react';
import { PageHeading } from './AdminComun';

export default function AdminMesas({ tables, onAssign, onEditTable, notify, primaryButton }) {
  const [selected, setSelected] = useState(null);
  const labels = { occupied: 'Ocupada', booked: 'Reservada', available: 'Disponible', cleaning: 'En limpieza' };
  const occupied = tables.filter((table) => table.status === 'occupied').length;
  const booked = tables.filter((table) => table.status === 'booked').length;
  const available = tables.filter((table) => table.status === 'available').length;
  const cleaning = tables.filter((table) => table.status === 'cleaning').length;

  return <div className="admin-content">
    <PageHeading title="Croquis de mesas" subtitle="Visualiza en tiempo real la ocupación y disponibilidad del restaurante." action={primaryButton('Asignar mesa', onAssign)} />
    <div className="admin-table-summary"><div><strong>{occupied}</strong> Ocupadas</div><div><strong>{booked}</strong> Reservadas</div><div><strong>{available}</strong> Disponibles</div><div><strong>{cleaning}</strong> En limpieza</div><div className="admin-legend"><span><i className="is-occupied" />Ocupadas</span><span><i className="is-booked" />Reservadas</span><span><i className="is-available" />Disponibles</span><span><i className="is-cleaning" />Limpieza</span></div></div>
    <section className="admin-floorplan"><span className="admin-floorplan__view">VISTA AL MAR</span><div className="admin-floorplan__zones">
      {['Terraza', 'Salón principal', 'Zona privada'].map((zone) => <div className={`admin-floor-zone admin-floor-zone--${zone === 'Terraza' ? 'terrace' : zone === 'Salón principal' ? 'hall' : 'private'}`} key={zone}><span>{zone}</span><div className="admin-floor-zone__tables">{tables.filter((table) => table.zone === zone).map((table) => {
        const status = table.status;
        return <button type="button" key={table.id} className={`admin-table admin-table--${status}${selected === table.id ? ' is-picked' : ''}`} onClick={() => { setSelected(table.id); onEditTable(table); }} aria-label={`Modificar mesa ${table.number}, ${labels[status]}, ${table.seats} personas`} title="Selecciona para modificar esta mesa"><small>MESA</small><strong>{table.number}</strong><small>{table.seats} personas</small></button>;
      })}</div>{zone === 'Salón principal' && <div className="admin-bar">BARRA</div>}</div>)}
    </div><div className="admin-floorplan__entry">ENTRADA</div></section>
    <p className="admin-table-hint">Selecciona una mesa para modificar su número, zona, capacidad o estado. {selected && `Mesa ${selected} seleccionada.`}</p>
  </div>;
}

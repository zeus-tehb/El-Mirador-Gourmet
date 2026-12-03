import { useState } from 'react';

const fields = {
  reservation: {
    title: 'Nueva reserva',
    entries: [['Cliente', 'client'], ['Fecha', 'date'], ['Hora', 'time'], ['Comensales', 'number'], ['Zona', 'zone'], ['Mesa', 'table'], ['Medio de pago', 'paymentMethod'], ['Plan de pago', 'paymentPlan']],
  },
  client: {
    title: 'Nuevo cliente',
    entries: [['Nombre completo', 'text'], ['DNI', 'text'], ['Teléfono', 'tel'], ['Correo electrónico', 'email'], ['Contraseña', 'password']],
  },
  editClient: {
    title: 'Modificar cliente',
    entries: [['Nombre completo', 'text'], ['DNI', 'text'], ['Teléfono', 'tel'], ['Correo electrónico', 'email']],
  },
  dish: {
    title: 'Agregar plato',
    entries: [['Nombre del plato', 'text'], ['Categoría', 'category'], ['Precio (S/)', 'number'], ['Descripción', 'text']],
  },
  editDish: {
    title: 'Modificar plato',
    entries: [['Nombre del plato', 'text'], ['Categoría', 'category'], ['Precio (S/)', 'number'], ['Descripción', 'text'], ['Estado', 'dishStatus']],
  },
  table: {
    title: 'Agregar mesa',
    entries: [['Número de mesa', 'text'], ['Zona', 'zone'], ['Capacidad (personas)', 'number'], ['Estado', 'status']],
  },
  editTable: {
    title: 'Modificar mesa',
    entries: [['Número de mesa', 'text'], ['Zona', 'zone'], ['Capacidad (personas)', 'number'], ['Estado', 'status']],
  },
};

const zones = ['Terraza', 'Salón principal', 'Zona privada'];

export default function AdminModal({ type, close, save, tables = [], clients = [], table, client, dish }) {
  const config = fields[type] || { title: '', entries: [] };
  const [formValues, setFormValues] = useState(() => Object.fromEntries(
    config.entries.map(([label]) => [
      label,
      label === 'Nombre del plato' ? dish?.name || '' :
        label === 'Categoría' ? dish?.category || '' :
          label === 'Precio (S/)' ? String(dish?.price ?? '') :
            label === 'Descripción' ? dish?.description || '' :
              label === 'Estado' && type === 'editDish'
                ? (dish?.is_available ? 'Disponible' : 'No disponible') :
                label === 'Estado' ? table?.status || 'available' :
                  label === 'Nombre completo' ? client?.name || '' :
                    label === 'DNI' ? client?.dni || '' :
                      label === 'Teléfono' ? client?.phone || '' :
                        label === 'Correo electrónico' ? client?.email || '' :
                          label === 'Número de mesa' ? table?.number || '' :
                            label === 'Zona' ? table?.zone || '' :
                              label === 'Capacidad (personas)' ? String(table?.seats || '') :
                                label === 'Medio de pago' ? 'efectivo' :
                                  label === 'Plan de pago' ? 'total' : '',
    ]),
  ));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((current) => ({
      ...current,
      [name]: value,
      ...(name === 'Zona' || name === 'Comensales' ? { Mesa: '' } : {}),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await save(formValues);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  function renderSelect(label, typeName) {
    let options = [];
    if (typeName === 'zone') {
      options = zones.map((zone) => [zone, zone]);
    } else if (typeName === 'category') {
      options = ['Entradas', 'Fondos', 'Postres', 'Bebidas'].map((category) => [category, category]);
    } else if (typeName === 'status') {
      options = [['available', 'Disponible'], ['booked', 'Reservada'], ['occupied', 'Ocupada'], ['cleaning', 'En limpieza']];
    } else if (typeName === 'dishStatus') {
      options = [['Disponible', 'Disponible'], ['No disponible', 'No disponible']];
    } else if (typeName === 'paymentMethod') {
      options = [['tarjeta', 'Tarjeta'], ['transferencia', 'Transferencia'], ['yape', 'Yape'], ['plin', 'Plin'], ['sip', 'SIP'], ['efectivo', 'Efectivo']];
    } else if (typeName === 'paymentPlan') {
      options = [['adelanto', '50% para separar'], ['total', 'Pago total']];
    } else if (typeName === 'client') {
      options = clients.map((customer) => [String(customer.id), `${customer.name} · DNI ${customer.dni}`]);
    } else if (typeName === 'table') {
      options = tables
        .filter((item) => item.zone === formValues.Zona && item.status === 'available' && item.seats >= Number(formValues.Comensales || 1))
        .map((item) => [String(item.id), `Mesa ${item.number} · ${item.seats} personas`]);
    }

    return (
      <select name={label} required value={formValues[label]} onChange={handleChange}>
        <option value="">Selecciona {label.toLocaleLowerCase('es')}</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    );
  }

  return (
    <div className="admin-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) close();
    }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="admin-modal__close" type="button" aria-label="Cerrar" onClick={close} disabled={saving}>×</button>
        <span className="admin-eyebrow">EL MIRADOR GOURMET</span>
        <h2 id="admin-modal-title">{config.title}</h2>
        <form onSubmit={handleSubmit}>
          {config.entries.map(([label, typeName]) => (
            <label key={label}>
              {label}
              {['zone', 'category', 'status', 'dishStatus', 'paymentMethod', 'paymentPlan', 'client', 'table'].includes(typeName) ? (
                renderSelect(label, typeName)
              ) : (
                <input
                  name={label}
                  type={typeName}
                  min={typeName === 'number' ? (label === 'Precio (S/)' ? '0' : '1') : undefined}
                  step={label === 'Precio (S/)' ? '0.01' : undefined}
                  minLength={typeName === 'password' ? 8 : undefined}
                  required={label !== 'Descripción'}
                  value={formValues[label] ?? ''}
                  onChange={handleChange}
                />
              )}
            </label>
          ))}
          {error && <p className="admin-empty" role="alert">{error}</p>}
          <div className="admin-modal__actions">
            <button type="button" className="admin-button" onClick={close} disabled={saving}>Cancelar</button>
            <button type="submit" className="admin-button admin-button--primary" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

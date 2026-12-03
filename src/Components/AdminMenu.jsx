import { useState } from 'react';
import { PageHeading } from './AdminComun';

export default function AdminMenu({ menuItems, openModal, onEditDish, onDeleteDish, primaryButton }) {
  const [category, setCategory] = useState('Todas');
  const categories = [...new Set(menuItems.map((item) => item.category))];
  const visibleItems = menuItems.filter((item) => category === 'Todas' || item.category === category);
  return <div className="admin-content">
    <PageHeading title="Carta y pedidos" subtitle="Administra los platos y precios guardados en la base de datos." action={primaryButton('Agregar plato', openModal)} />
    <div className="admin-menu-summary">{[['PLATOS ACTIVOS', String(menuItems.filter((item) => item.is_available).length)], ['PLATOS REGISTRADOS', String(menuItems.length)], ['NO DISPONIBLES', String(menuItems.filter((item) => !item.is_available).length)]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="admin-menu-filters">{['Todas', ...categories].map((name) => <button type="button" key={name} onClick={() => setCategory(name)} className={category === name ? 'is-selected' : ''}>{name}</button>)}</div>
    <div className="admin-menu-grid">{categories.filter((name) => category === 'Todas' || name === category).map((name) => {
      const dishes = visibleItems.filter((item) => item.category === name);
      return <section className="admin-card admin-menu-category" key={name}><div className="admin-card-heading"><h2>{name}</h2><span>{dishes.length} opciones</span></div>{dishes.map((dish) => <div className="admin-dish" key={dish.id}><span className="admin-dish__initial">{dish.name[0]}</span><div><strong>{dish.name}</strong><small>{dish.is_available ? 'Disponible' : 'No disponible'}</small></div><b>S/ {Number(dish.price).toFixed(2)}</b><button type="button" aria-label={`Modificar ${dish.name}`} title={`Modificar ${dish.name}`} onClick={() => onEditDish(dish)}>Editar</button><button type="button" aria-label={`Eliminar ${dish.name}`} title={`Eliminar ${dish.name}`} onClick={() => { if (window.confirm(`¿Eliminar ${dish.name} de la carta?`)) onDeleteDish(dish); }}>×</button></div>)}</section>;
    })}</div>
    {!menuItems.length && <p className="admin-empty">No hay platos guardados en la carta.</p>}
  </div>;
}

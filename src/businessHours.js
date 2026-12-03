import { useEffect, useState } from 'react';
import { obtenerConfiguracionApi } from './Components/ApiAdmin';

export const weekdayNames = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const bookingEnvironments = ['Terraza', 'Salón principal', 'Zona privada'];

export const partySizeTiers = [
  { label: '1–2 personas', maxPeople: 2 },
  { label: '3–4 personas', maxPeople: 4 },
  { label: '5–6 personas', maxPeople: 6 },
  { label: '7–12 personas', maxPeople: 12 },
];

export function createDefaultPricing() {
  return {
    Terraza: [40, 60, 80, 100],
    'Salón principal': [30, 45, 60, 75],
    'Zona privada': [70, 100, 130, 160],
  };
}

const holidaySchedule = {
  enabled: true,
  opening: '12:00',
  closing: '18:00',
  lastReservation: '16:00',
  reason: 'Horario festivo',
  isFestive: true,
};

function isFestiveDate(date) {
  const [, month, day] = date.split('-');
  return (month === '12' && ['24', '25', '31'].includes(day))
    || (month === '01' && day === '01');
}

export function createDefaultBusinessHours() {
  return {
    weekly: Object.fromEntries(weekdayNames.map((name, day) => [day, {
      name,
      enabled: true,
      opening: day === 0 ? '09:00' : '12:00',
      closing: '22:00',
      lastReservation: day === 0 ? '20:00' : '20:30',
      closedReason: '',
    }])),
    exceptions: [],
    pricing: createDefaultPricing(),
  };
}

export function useBusinessHours() {
  const [settings, setSettings] = useState(createDefaultBusinessHours);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    obtenerConfiguracionApi()
      .then((configuration) => {
        if (active) {
          setSettings(configuration);
          setError('');
        }
      })
      .catch((apiError) => {
        if (active) {
          console.error('No se pudo cargar la configuración del restaurante.', apiError);
          setError(apiError.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { ...settings, error, loading };
}

export function getScheduleForDate(date, settings) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  const exception = settings.exceptions.find((item) => item.date === date);

  if (exception) {
    return {
      ...exception,
      isException: true,
      enabled: !exception.closed,
    };
  }

  if (isFestiveDate(date)) {
    return { ...holidaySchedule, isException: false };
  }

  return { ...settings.weekly[weekday], isException: false };
}

export function getEnvironmentPrice(pricing, environment, people) {
  const tierIndex = partySizeTiers.findIndex((tier) => people <= tier.maxPeople);
  const prices = pricing[environment];
  if (tierIndex < 0 || !prices || !Number.isFinite(Number(prices[tierIndex]))) return 0;
  return Number(prices[tierIndex]);
}

export function getLastReservationTime(schedule) {
  if (!schedule?.lastReservation) return '';

  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const lastReservation = toMinutes(schedule.lastReservation);
  const latestBeforeClosing = schedule.closing
    ? toMinutes(schedule.closing) - 120
    : lastReservation;
  const latest = Math.min(lastReservation, latestBeforeClosing);
  if (latest < toMinutes(schedule.opening)) return '';

  return `${String(Math.floor(latest / 60)).padStart(2, '0')}:${String(latest % 60).padStart(2, '0')}`;
}

export function getReservationSlots(schedule, date) {
  if (!schedule?.enabled || !schedule.opening || !schedule.lastReservation) return [];

  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const start = toMinutes(schedule.opening);
  const end = toMinutes(getLastReservationTime(schedule));
  if (end < start) return [];

  const formatTime = (minutes) => {
    const hour24 = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const period = hour24 >= 12 ? 'pm' : 'am';
    const hour12 = hour24 % 12 || 12;
    return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
  };

  const slots = Array.from({ length: Math.floor((end - start) / 30) + 1 }, (_, index) => (
    formatTime(start + index * 30)
  ));
  if (!date) return slots;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (date !== today) return slots;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return slots.filter((_, index) => start + index * 30 > currentMinutes);
}

export function formatBusinessTime(time) {
  if (!time) return '';
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'pm' : 'am';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${period}`;
}

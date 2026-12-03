import { getLastReservationTime, getReservationSlots } from './businessHours';

describe('reservation slots', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 3, 14, 42));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const schedule = {
    enabled: true,
    opening: '12:00',
    closing: '22:00',
    lastReservation: '20:30',
  };

  test('does not offer start times that would finish after closing', () => {
    expect(getLastReservationTime(schedule)).toBe('20:00');
    expect(getReservationSlots(schedule, '2026-12-04')).toContain('8:00 pm');
    expect(getReservationSlots(schedule, '2026-12-04')).not.toContain('8:30 pm');
  });

  test('hides reservation times that have already passed today', () => {
    const slots = getReservationSlots(schedule, '2026-12-03');
    expect(slots[0]).toBe('3:00 pm');
    expect(slots).not.toContain('2:30 pm');
  });
});

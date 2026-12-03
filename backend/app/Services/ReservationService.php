<?php

namespace App\Services;

use App\Models\MenuItem;
use App\Models\RestaurantSetting;
use App\Models\RestaurantTable;
use App\Models\Reservation;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReservationService
{
    private const BUSINESS_TIMEZONE = 'America/Lima';

    public function create(User $user, array $data): Reservation
    {
        return DB::transaction(function () use ($user, $data) {
            $guests = (int) $data['guests'];
            $zone = $data['zone'];
            $reservationDate = Carbon::parse($data['reservation_date'], self::BUSINESS_TIMEZONE);
            $start = Carbon::createFromFormat('H:i', $data['reservation_time'], self::BUSINESS_TIMEZONE);
            $configuration = RestaurantSetting::query()->find(1)?->configuration ?? [];
            $this->validateSchedule($reservationDate, $start, $configuration);
            $earliest = $start->copy()->subMinutes(120)->format('H:i:s');
            $latest = $start->copy()->addMinutes(120)->format('H:i:s');

            $tables = RestaurantTable::query()
                ->where('zone', $zone)
                ->where('status', 'available')
                ->where('seats', '>=', $guests)
                ->whereDoesntHave('reservations', function ($query) use ($data, $earliest, $latest) {
                    $query->whereDate('reservation_date', $data['reservation_date'])
                        ->where('status', '!=', 'Cancelada')
                        ->where('reservation_time', '>', $earliest)
                        ->where('reservation_time', '<', $latest);
                })
                ->orderBy('seats');

            if (! empty($data['restaurant_table_id'])) {
                $tables->whereKey($data['restaurant_table_id']);
            }

            $table = $tables->lockForUpdate()->first();
            if (! $table) {
                throw ValidationException::withMessages([
                    'reservation_time' => ['No hay mesas disponibles para ese ambiente y horario.'],
                ]);
            }

            $menuItems = collect($data['dishes'] ?? [])->map(function (array $dish) {
                $item = isset($dish['id'])
                    ? MenuItem::query()->find($dish['id'])
                    : MenuItem::query()->where('name', $dish['nombre'] ?? '')->first();

                if (! $item || ! $item->is_available) {
                    throw ValidationException::withMessages([
                        'dishes' => ['Uno de los platos ya no está disponible. Actualiza la carta e inténtalo otra vez.'],
                    ]);
                }

                $quantity = (int) $dish['cantidad'];
                $lineTotal = round((float) $item->price * $quantity, 2);

                return [
                    'id' => $item->id,
                    'nombre' => $item->name,
                    'cantidad' => $quantity,
                    'precio_unitario' => (float) $item->price,
                    'subtotal' => $lineTotal,
                ];
            })->all();

            $pricing = $configuration['pricing'][$zone] ?? [];
            $tier = match (true) {
                $guests <= 2 => 0,
                $guests <= 4 => 1,
                $guests <= 6 => 2,
                default => 3,
            };

            if (! isset($pricing[$tier])) {
                throw ValidationException::withMessages([
                    'zone' => ['No hay una tarifa configurada para este ambiente.'],
                ]);
            }

            $tablePrice = (float) $pricing[$tier];
            $dishesTotal = array_sum(array_column($menuItems, 'subtotal'));
            $total = round($tablePrice + $dishesTotal, 2);
            $plan = $data['payment_plan'] ?? 'total';
            $amountDue = $plan === 'adelanto' ? round($total / 2, 2) : $total;

            return $user->reservations()->create([
                ...$data,
                'restaurant_table_id' => $table->id,
                'payment_plan' => $plan,
                'total_amount' => $total,
                'amount_due' => $amountDue,
                'dishes' => $menuItems,
                'status' => 'Pendiente',
                'payment_status' => 'Pendiente',
            ])->load(['restaurantTable:id,number', 'user:id,name,dni,phone,email']);
        });
    }

    private function validateSchedule(Carbon $date, Carbon $start, array $configuration): void
    {
        $today = Carbon::today(self::BUSINESS_TIMEZONE);
        if ($date->copy()->startOfDay()->lt($today)) {
            throw ValidationException::withMessages([
                'reservation_date' => ['La fecha de reserva debe ser hoy o posterior.'],
            ]);
        }

        if ($date->isSameDay($today) && $start->format('H:i') <= Carbon::now(self::BUSINESS_TIMEZONE)->format('H:i')) {
            throw ValidationException::withMessages([
                'reservation_time' => ['El horario seleccionado ya pasó.'],
            ]);
        }

        $exception = collect($configuration['exceptions'] ?? [])
            ->firstWhere('date', $date->toDateString());

        if ($exception) {
            $schedule = $exception;
            $enabled = ! ($exception['closed'] ?? true);
        } elseif ($this->isFestiveDate($date)) {
            $schedule = [
                'opening' => '12:00',
                'closing' => '18:00',
                'lastReservation' => '16:00',
            ];
            $enabled = true;
        } else {
            $schedule = $configuration['weekly'][$date->dayOfWeek] ?? null;
            $enabled = (bool) ($schedule['enabled'] ?? false);
        }

        if (! $enabled || ! is_array($schedule)
            || empty($schedule['opening'])
            || empty($schedule['closing'])
            || empty($schedule['lastReservation'])) {
            throw ValidationException::withMessages([
                'reservation_time' => ['El restaurante no atiende en la fecha seleccionada.'],
            ]);
        }

        $requestedTime = $start->format('H:i');
        $reservationEnds = $start->copy()->addMinutes(120);
        $closing = Carbon::createFromFormat('H:i', $schedule['closing'], self::BUSINESS_TIMEZONE);
        if ($requestedTime < $schedule['opening']
            || $requestedTime > $schedule['lastReservation']
            || $reservationEnds->gt($closing)) {
            throw ValidationException::withMessages([
                'reservation_time' => ['El horario está fuera del horario de atención o no deja completar la reserva antes del cierre.'],
            ]);
        }
    }

    private function isFestiveDate(Carbon $date): bool
    {
        return in_array($date->format('m-d'), ['12-24', '12-25', '12-31', '01-01'], true);
    }
}

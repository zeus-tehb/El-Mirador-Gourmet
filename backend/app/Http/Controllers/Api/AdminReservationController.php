<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Models\User;
use App\Services\ReservationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminReservationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Reservation::query()
                ->with(['restaurantTable:id,number', 'user:id,name,dni,phone,email'])
                ->orderByDesc('reservation_date')
                ->orderByDesc('reservation_time')
                ->get()
                ->map(fn (Reservation $reservation) => $this->reservationData($reservation))
        );
    }

    public function store(Request $request, ReservationService $reservations): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where('is_admin', false)],
            'restaurant_table_id' => ['required', 'integer', 'exists:restaurant_tables,id'],
            'reservation_date' => ['required', 'date'],
            'reservation_time' => ['required', 'date_format:H:i'],
            'guests' => ['required', 'integer', 'min:1', 'max:30'],
            'zone' => ['required', 'string', Rule::in(['Terraza', 'Salón principal', 'Zona privada'])],
            'payment_method' => ['required', 'string', Rule::in(['tarjeta', 'transferencia', 'yape', 'plin', 'sip', 'efectivo'])],
            'payment_plan' => ['required', Rule::in(['adelanto', 'total'])],
            'payment_reference' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'dishes' => ['nullable', 'array'],
            'dishes.*.id' => ['required', 'integer', 'exists:menu_items,id'],
            'dishes.*.cantidad' => ['required', 'integer', 'min:1'],
        ]);

        $customer = User::findOrFail($validated['user_id']);
        unset($validated['user_id']);

        $reservation = $reservations->create($customer, $validated);

        return response()->json($this->reservationData($reservation), 201);
    }

    public function update(Request $request, Reservation $reservation): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(['Pendiente', 'Confirmada', 'Cancelada'])],
            'payment_status' => ['sometimes', Rule::in(['Pendiente', 'Pagado', 'Reembolsado'])],
            'payment_reference' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);
        $reservation->update($validated);

        return response()->json($this->reservationData(
            $reservation->fresh()->load(['restaurantTable:id,number', 'user:id,name,dni,phone,email'])
        ));
    }

    private function reservationData(Reservation $reservation): array
    {
        $user = $reservation->user;

        return [
            'id' => (string) $reservation->id,
            'table' => $reservation->restaurantTable?->number ?? '',
            'guest' => $user?->name ?? '',
            'dni' => $user?->dni ?? '',
            'phone' => $user?->phone ?? '',
            'email' => $user?->email ?? '',
            'people' => $reservation->guests,
            'time' => substr($reservation->reservation_time, 0, 5),
            'space' => $reservation->zone,
            'status' => $reservation->status,
            'payment' => $reservation->payment_status,
            'payment_method' => $reservation->payment_method,
            'payment_plan' => $reservation->payment_plan,
            'payment_reference' => $reservation->payment_reference,
            'total_amount' => (float) $reservation->total_amount,
            'amount_due' => (float) $reservation->amount_due,
            'notes' => $reservation->notes ?? '',
            'dishes' => collect($reservation->dishes ?? [])
                ->map(fn (array $dish) => "{$dish['cantidad']}× {$dish['nombre']}")
                ->all(),
            'fecha' => $reservation->reservation_date?->format('Y-m-d'),
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Services\ReservationService;

class ReservationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $reservations = $request->user()
            ->reservations()
            ->with(['restaurantTable:id,number', 'user:id,name,dni,phone,email'])
            ->orderByDesc('reservation_date')
            ->orderByDesc('reservation_time')
            ->get();

        return response()->json($reservations);
    }

    public function store(Request $request, ReservationService $reservations): JsonResponse
    {
        $validated = $request->validate([
            'restaurant_table_id' => ['nullable', 'integer', 'exists:restaurant_tables,id'],
            'reservation_date' => ['required', 'date'],
            'reservation_time' => ['required', 'date_format:H:i'],
            'guests' => ['required', 'integer', 'min:1', 'max:30'],
            'zone' => ['required', 'string', Rule::in(['Terraza', 'Salón principal', 'Zona privada'])],
            'payment_method' => ['required', Rule::in(['tarjeta', 'transferencia', 'yape', 'plin', 'sip', 'efectivo'])],
            'payment_plan' => ['sometimes', Rule::in(['adelanto', 'total'])],
            'payment_reference' => ['nullable', 'required_if:payment_method,transferencia', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'dishes' => ['nullable', 'array'],
            'dishes.*.id' => ['sometimes', 'integer', 'exists:menu_items,id'],
            'dishes.*.nombre' => ['sometimes', 'string', 'max:120'],
            'dishes.*.cantidad' => ['required_with:dishes', 'integer', 'min:1'],
        ]);

        foreach ($validated['dishes'] ?? [] as $dish) {
            if (empty($dish['id']) && empty($dish['nombre'])) {
                return response()->json([
                    'message' => 'Cada plato debe incluir un identificador o nombre.',
                ], 422);
            }
        }

        $reservation = $reservations->create($request->user(), $validated);

        return response()->json($reservation, 201);
    }
}

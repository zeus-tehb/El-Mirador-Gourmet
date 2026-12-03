<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Models\RestaurantTable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Carbon;

class RestaurantTableController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'date' => ['sometimes', 'date'],
            'time' => ['sometimes', 'date_format:H:i'],
            'guests' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'zone' => ['sometimes', Rule::in(['Terraza', 'Salón principal', 'Zona privada'])],
        ]);
        if (isset($filters['date']) !== isset($filters['time'])) {
            throw ValidationException::withMessages([
                'date' => ['La fecha y la hora deben enviarse juntas.'],
            ]);
        }
        if (isset($filters['date'])
            && Carbon::parse($filters['date'], 'America/Lima')->startOfDay()->lt(Carbon::today('America/Lima'))) {
            throw ValidationException::withMessages([
                'date' => ['La fecha debe ser hoy o posterior.'],
            ]);
        }
        if (isset($filters['date'], $filters['time'])
            && Carbon::parse($filters['date'], 'America/Lima')->isToday('America/Lima')
            && $filters['time'] <= now('America/Lima')->format('H:i')) {
            throw ValidationException::withMessages([
                'time' => ['El horario seleccionado ya pasó.'],
            ]);
        }

        $tables = RestaurantTable::query()
            ->when(isset($filters['zone']), fn ($query) => $query->where('zone', $filters['zone']))
            ->orderBy('zone')
            ->orderBy('number')
            ->get(['id', 'number', 'seats', 'zone', 'status']);

        if (isset($filters['date'], $filters['time'])) {
            $start = Carbon::createFromFormat('H:i', $filters['time']);
            $earliest = $start->copy()->subMinutes(120)->format('H:i:s');
            $latest = $start->copy()->addMinutes(120)->format('H:i:s');
            $reservedTableIds = Reservation::query()
                ->whereDate('reservation_date', $filters['date'])
                ->where('status', '!=', 'Cancelada')
                ->where('reservation_time', '>', $earliest)
                ->where('reservation_time', '<', $latest)
                ->pluck('restaurant_table_id')
                ->all();

            $tables->each(function (RestaurantTable $table) use ($reservedTableIds) {
                if ($table->status === 'available' && in_array($table->id, $reservedTableIds)) {
                    $table->status = 'booked';
                }
            });
        }

        return response()->json($tables);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json(
            RestaurantTable::query()->orderBy('zone')->orderBy('number')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'number' => ['required', 'string', 'max:4', 'unique:restaurant_tables,number'],
            'seats' => ['required', 'integer', 'min:1', 'max:30'],
            'zone' => ['required', Rule::in(['Terraza', 'Salón principal', 'Zona privada'])],
            'status' => ['required', Rule::in(['available', 'occupied', 'booked', 'cleaning'])],
        ]);

        return response()->json(RestaurantTable::create($validated), 201);
    }

    public function update(Request $request, RestaurantTable $restaurantTable): JsonResponse
    {
        $validated = $request->validate([
            'number' => ['required', 'string', 'max:4', Rule::unique('restaurant_tables')->ignore($restaurantTable->id)],
            'seats' => ['required', 'integer', 'min:1', 'max:30'],
            'zone' => ['required', Rule::in(['Terraza', 'Salón principal', 'Zona privada'])],
            'status' => ['required', Rule::in(['available', 'occupied', 'booked', 'cleaning'])],
        ]);

        $restaurantTable->update($validated);

        return response()->json($restaurantTable->fresh());
    }
}

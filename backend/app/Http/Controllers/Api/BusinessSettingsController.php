<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RestaurantSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class BusinessSettingsController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(
            RestaurantSetting::query()->findOrFail(1)->configuration
        );
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'weekly' => ['required', 'array', 'size:7'],
            'weekly.*.name' => ['required', 'string', 'max:20'],
            'weekly.*.enabled' => ['required', 'boolean'],
            'weekly.*.opening' => ['required_if:weekly.*.enabled,true', 'date_format:H:i'],
            'weekly.*.closing' => ['required_if:weekly.*.enabled,true', 'date_format:H:i'],
            'weekly.*.lastReservation' => ['required_if:weekly.*.enabled,true', 'date_format:H:i'],
            'weekly.*.closedReason' => ['nullable', 'string', 'max:255'],
            'exceptions' => ['present', 'array'],
            'exceptions.*.date' => ['required', 'date_format:Y-m-d'],
            'exceptions.*.closed' => ['required', 'boolean'],
            'exceptions.*.reason' => ['nullable', 'string', 'max:255'],
            'exceptions.*.opening' => ['required_if:exceptions.*.closed,false', 'date_format:H:i'],
            'exceptions.*.closing' => ['required_if:exceptions.*.closed,false', 'date_format:H:i'],
            'exceptions.*.lastReservation' => ['required_if:exceptions.*.closed,false', 'date_format:H:i'],
            'pricing' => ['required', 'array'],
            'pricing.Terraza' => ['required', 'array', 'size:4'],
            'pricing.Salón principal' => ['required', 'array', 'size:4'],
            'pricing.Zona privada' => ['required', 'array', 'size:4'],
            'pricing.*.*' => ['required', 'numeric', 'min:0', 'max:100000'],
        ]);

        foreach ($validated['exceptions'] as $index => $exception) {
            if (Carbon::parse($exception['date'], 'America/Lima')
                ->startOfDay()
                ->lt(Carbon::today('America/Lima'))) {
                throw ValidationException::withMessages([
                    "exceptions.{$index}.date" => ['La fecha de la excepción debe ser hoy o posterior.'],
                ]);
            }
        }

        foreach ($validated['weekly'] as $day) {
            if ($day['enabled'] && ! ($day['opening'] < $day['lastReservation'] && $day['lastReservation'] < $day['closing'])) {
                return response()->json([
                    'message' => 'La última reserva debe estar entre la apertura y el cierre.',
                ], 422);
            }
        }

        foreach ($validated['exceptions'] as $exception) {
            if (! $exception['closed'] && ! ($exception['opening'] < $exception['lastReservation'] && $exception['lastReservation'] < $exception['closing'])) {
                return response()->json([
                    'message' => 'La última reserva debe estar entre la apertura y el cierre.',
                ], 422);
            }
        }

        $settings = RestaurantSetting::query()->findOrFail(1);
        $settings->update(['configuration' => $validated]);

        return response()->json($settings->fresh()->configuration);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SavedCard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SavedCardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($request->user()->savedCards()->latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $today = now('America/Lima');
        $validated = $request->validate([
            'cardholder_name' => ['required', 'string', 'max:120'],
            'brand' => ['required', 'string', Rule::in(['Visa', 'Mastercard', 'American Express', 'Otra'])],
            'last_four' => ['required', 'digits:4'],
            'expiration_month' => ['required', 'integer', 'between:1,12'],
            'expiration_year' => ['required', 'integer', 'min:'.$today->year, 'max:2100'],
        ]);
        if ((int) $validated['expiration_year'] === $today->year
            && (int) $validated['expiration_month'] < $today->month) {
            throw ValidationException::withMessages([
                'expiration_month' => ['La tarjeta está vencida.'],
            ]);
        }

        $card = $request->user()->savedCards()->create($validated);

        return response()->json($card, 201);
    }

    public function destroy(Request $request, SavedCard $savedCard): JsonResponse
    {
        abort_unless($savedCard->user_id === $request->user()->id, 404);
        $savedCard->delete();

        return response()->json(['message' => 'Tarjeta eliminada.']);
    }
}

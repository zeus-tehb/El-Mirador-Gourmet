<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'dni' => ['required', 'string', 'max:32', Rule::unique('users')->ignore($user->id)],
            'phone' => ['required', 'string', 'max:32'],
            'preferences' => ['sometimes', 'array'],
            'preferences.correo' => ['sometimes', 'boolean'],
            'preferences.novedades' => ['sometimes', 'boolean'],
        ]);

        $user->update($validated);

        return response()->json($user->fresh()->load('savedCards'));
    }
}

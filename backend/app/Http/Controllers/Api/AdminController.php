<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use App\Models\Reservation;
use App\Models\RestaurantTable;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    public function dashboard(): JsonResponse
    {
        return response()->json([
            'reservations' => Reservation::count(),
            'pending_reservations' => Reservation::where('status', 'Pendiente')->count(),
            'customers' => User::where('is_admin', false)->count(),
            'tables' => RestaurantTable::count(),
            'available_tables' => RestaurantTable::where('status', 'available')->count(),
            'menu_items' => MenuItem::where('is_available', true)->count(),
            'paid_amount' => Reservation::where('payment_status', 'Pagado')->sum('amount_due'),
        ]);
    }

    public function clients(): JsonResponse
    {
        $clients = User::query()
            ->where('is_admin', false)
            ->withCount('reservations')
            ->withMax('reservations', 'reservation_date')
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => $this->clientData($user));

        return response()->json($clients);
    }

    public function storeClient(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'dni' => ['required', 'string', 'max:32', 'unique:users,dni'],
            'phone' => ['required', 'string', 'max:32'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $validated['password'] = Hash::make($validated['password']);
        $validated['preferences'] = ['correo' => true, 'novedades' => false];

        return response()->json($this->clientData(User::create($validated)), 201);
    }

    public function updateClient(Request $request, User $user): JsonResponse
    {
        abort_if($user->is_admin, 404);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'dni' => ['required', 'string', 'max:32', Rule::unique('users')->ignore($user->id)],
            'phone' => ['required', 'string', 'max:32'],
        ]);

        $user->update($validated);

        return response()->json($this->clientData($user->fresh()));
    }

    public function destroyClient(User $user): JsonResponse
    {
        abort_if($user->is_admin, 404);
        if ($user->reservations()->exists()) {
            throw ValidationException::withMessages([
                'client' => ['No se puede eliminar un cliente con historial de reservas.'],
            ]);
        }

        $user->delete();

        return response()->json(['message' => 'Cliente eliminado.']);
    }

    private function clientData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'dni' => $user->dni,
            'phone' => $user->phone,
            'visits' => $user->reservations_count ?? $user->reservations()->count(),
            'last_visit' => $user->reservations_max_reservation_date,
            'initials' => collect(explode(' ', $user->name))->map(fn ($part) => mb_substr($part, 0, 1))->take(2)->implode(''),
        ];
    }
}

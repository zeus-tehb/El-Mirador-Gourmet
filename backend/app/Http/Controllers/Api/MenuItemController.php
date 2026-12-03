<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MenuItemController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            MenuItem::query()
                ->where('is_available', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
        );
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json(
            MenuItem::query()->orderBy('sort_order')->orderBy('name')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $item = MenuItem::create($this->validated($request));

        return response()->json($item, 201);
    }

    public function update(Request $request, MenuItem $menuItem): JsonResponse
    {
        $menuItem->update($this->validated($request, $menuItem));

        return response()->json($menuItem->fresh());
    }

    public function destroy(MenuItem $menuItem): JsonResponse
    {
        $menuItem->delete();

        return response()->json(['message' => 'Plato eliminado.']);
    }

    private function validated(Request $request, ?MenuItem $menuItem = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('menu_items')->ignore($menuItem?->id)],
            'category' => ['required', Rule::in(['Entradas', 'Fondos', 'Postres', 'Bebidas'])],
            'price' => ['required', 'numeric', 'min:0', 'max:100000'],
            'description' => ['nullable', 'string', 'max:255'],
            'is_available' => ['required', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65535'],
        ]);
    }
}

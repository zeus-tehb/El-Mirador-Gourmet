<?php

namespace Database\Seeders;

use App\Models\RestaurantTable;
use App\Models\MenuItem;
use App\Models\RestaurantSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $tables = [
            ['01', 2, 'Terraza'], ['02', 4, 'Terraza'], ['03', 2, 'Terraza'],
            ['04', 4, 'Terraza'], ['13', 2, 'Terraza'], ['14', 4, 'Terraza'],
            ['15', 4, 'Terraza'], ['16', 2, 'Terraza'], ['17', 4, 'Terraza'],
            ['18', 6, 'Terraza'], ['19', 2, 'Terraza'], ['20', 4, 'Terraza'],
            ['21', 6, 'Terraza'], ['05', 2, 'Salón principal'],
            ['06', 4, 'Salón principal'], ['07', 6, 'Salón principal'],
            ['08', 2, 'Salón principal'], ['09', 4, 'Salón principal'],
            ['10', 6, 'Salón principal'], ['11', 4, 'Salón principal'],
            ['22', 2, 'Salón principal'], ['12', 8, 'Zona privada'],
        ];

        foreach ($tables as [$number, $seats, $zone]) {
            RestaurantTable::firstOrCreate(
                ['number' => $number],
                ['seats' => $seats, 'zone' => $zone, 'status' => 'available'],
            );
        }

        $adminEmail = config('app.seed_admin.email');
        $adminPassword = config('app.seed_admin.password');
        if (($adminEmail === null) !== ($adminPassword === null)) {
            throw new \RuntimeException('Configure both ADMIN_EMAIL and ADMIN_PASSWORD before seeding an administrator.');
        }

        if ($adminEmail !== null) {
            Validator::make(
                ['email' => $adminEmail, 'password' => $adminPassword],
                ['email' => ['required', 'email'], 'password' => ['required', 'string', 'min:12']],
            )->validate();
        }

        if ($adminEmail !== null && ! User::query()->where('email', $adminEmail)->exists()) {
            $suffix = 1;
            do {
                $adminDni = 'ADM-ELMIRADOR-'.str_pad((string) $suffix++, 3, '0', STR_PAD_LEFT);
            } while (User::query()->where('dni', $adminDni)->exists());

            User::create([
                'name' => 'Administrador El Mirador',
                'email' => $adminEmail,
                'dni' => $adminDni,
                'phone' => '000000000',
                'password' => Hash::make($adminPassword),
                'is_admin' => true,
                'preferences' => ['correo' => false, 'novedades' => false],
            ]);
        }

        $dishes = [
            ['Entradas', 'Causa de pulpo al olivo', 34],
            ['Entradas', 'Tiradito de pesca del día', 42],
            ['Entradas', 'Croquetas de ají de gallina', 30],
            ['Fondos', 'Lomo fino al vino tinto', 68],
            ['Fondos', 'Pesca del día con risotto', 62],
            ['Fondos', 'Arroz meloso de mariscos', 58],
            ['Postres', 'Suspiro Mirador', 28],
            ['Postres', 'Tarta tibia de chocolate', 30],
            ['Postres', 'Selección de helados', 24],
            ['Bebidas', 'Chilcano de maracuyá', 32],
            ['Bebidas', 'Copa sauvignon blanc', 28],
            ['Bebidas', 'Limonada de hierbaluisa', 18],
        ];

        foreach ($dishes as $index => [$category, $name, $price]) {
            MenuItem::firstOrCreate(
                ['name' => $name],
                [
                    'category' => $category,
                    'price' => $price,
                    'is_available' => true,
                    'sort_order' => $index,
                ],
            );
        }

        $weekly = [];
        $weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        foreach ($weekdays as $day => $name) {
            $weekly[$day] = [
                'name' => $name,
                'enabled' => true,
                'opening' => $day === 0 ? '09:00' : '12:00',
                'closing' => '22:00',
                'lastReservation' => $day === 0 ? '20:00' : '20:30',
                'closedReason' => '',
            ];
        }

        RestaurantSetting::firstOrCreate(
            ['id' => 1],
            ['configuration' => [
                'weekly' => $weekly,
                'exceptions' => [],
                'pricing' => [
                    'Terraza' => [40, 60, 80, 100],
                    'Salón principal' => [30, 45, 60, 75],
                    'Zona privada' => [70, 100, 130, 160],
                ],
            ]],
        );
    }
}

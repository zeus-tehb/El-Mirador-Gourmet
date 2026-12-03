<?php

namespace Tests\Feature;

use App\Models\RestaurantTable;
use App\Models\MenuItem;
use App\Models\Reservation;
use App\Models\RestaurantSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RestaurantApiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_customer_can_register_and_read_only_their_own_profile(): void
    {
        $this->getJson('/api/cliente')->assertUnauthorized();

        $response = $this->postJson('/api/clientes', [
            'name' => 'Andrea Fernández',
            'email' => 'andrea@example.com',
            'dni' => '74839210',
            'phone' => '+51 962 491 696',
            'password' => 'cliente123',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'andrea@example.com');

        $this->withToken($response->json('token'))
            ->getJson('/api/cliente')
            ->assertOk()
            ->assertJsonPath('email', 'andrea@example.com');
    }

    public function test_database_seeder_creates_an_admin_only_from_configured_credentials(): void
    {
        config([
            'app.seed_admin.email' => null,
            'app.seed_admin.password' => null,
        ]);
        $this->seed(DatabaseSeeder::class);
        $this->assertDatabaseCount('users', 0);

        config([
            'app.seed_admin.email' => 'initial-admin@example.test',
            'app.seed_admin.password' => 'test-only-admin-password',
        ]);
        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'initial-admin@example.test')->firstOrFail();
        $this->assertSame(1, (int) $admin->is_admin);
        $this->assertTrue(Hash::check('test-only-admin-password', $admin->password));
    }

    public function test_customer_can_create_a_reservation_for_an_available_table(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 3, 14, 42, 0, 'America/Lima'));
        $customer = User::factory()->create();
        $token = $customer->createToken('test')->plainTextToken;
        MenuItem::create([
            'name' => 'Lomo fino',
            'category' => 'Fondos',
            'price' => 68,
            'is_available' => true,
        ]);
        $weekly = [];
        for ($day = 0; $day < 7; $day++) {
            $weekly[$day] = [
                'name' => 'Día '.$day,
                'enabled' => true,
                'opening' => '12:00',
                'closing' => '22:00',
                'lastReservation' => '20:30',
            ];
        }
        RestaurantSetting::create([
            'id' => 1,
            'configuration' => [
                'weekly' => $weekly,
                'exceptions' => [],
                'pricing' => [
                    'Terraza' => [40, 60, 80, 100],
                ],
            ],
        ]);
        RestaurantTable::create([
            'number' => '01',
            'seats' => 4,
            'zone' => 'Terraza',
            'status' => 'available',
        ]);

        $reservationData = [
            'reservation_date' => Carbon::tomorrow('America/Lima')->toDateString(),
            'reservation_time' => '14:30',
            'guests' => 2,
            'zone' => 'Terraza',
            'payment_method' => 'transferencia',
            'payment_plan' => 'adelanto',
            'dishes' => [['nombre' => 'Lomo fino', 'cantidad' => 2]],
        ];

        $this->withToken($token)
            ->postJson('/api/reservas', $reservationData)
            ->assertUnprocessable();

        $pastReservationData = $reservationData;
        $pastReservationData['reservation_date'] = Carbon::today('America/Lima')->toDateString();
        $pastReservationData['payment_reference'] = 'TRX-123456';
        $this->withToken($token)
            ->postJson('/api/reservas', $pastReservationData)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reservation_time');

        $reservationData['payment_reference'] = 'TRX-123456';
        $this->withToken($token)
            ->postJson('/api/reservas', $reservationData)
            ->assertCreated()
            ->assertJsonPath('restaurant_table.number', '01')
            ->assertJsonPath('status', 'Pendiente')
            ->assertJsonPath('payment_status', 'Pendiente')
            ->assertJsonPath('payment_reference', 'TRX-123456')
            ->assertJsonPath('payment_plan', 'adelanto')
            ->assertJsonPath('total_amount', 176)
            ->assertJsonPath('amount_due', 88);

        $date = Carbon::tomorrow('America/Lima')->toDateString();
        $today = Carbon::today('America/Lima')->toDateString();
        $this->getJson('/api/mesas?date='.$today.'&time=14:30&zone=Terraza')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('time');
        $this->getJson('/api/mesas?date='.$date.'&time=14:30&zone=Terraza')
            ->assertOk()
            ->assertJsonPath('0.status', 'booked');
        $this->getJson('/api/mesas?date='.$date.'&time=16:30&zone=Terraza')
            ->assertOk()
            ->assertJsonPath('0.status', 'available');

        $adjacentReservationData = $reservationData;
        $adjacentReservationData['reservation_time'] = '16:30';
        $this->withToken($token)
            ->postJson('/api/reservas', $adjacentReservationData)
            ->assertCreated()
            ->assertJsonPath('restaurant_table.number', '01');

        $outsideHoursData = $reservationData;
        $outsideHoursData['reservation_time'] = '21:00';
        $this->withToken($token)
            ->postJson('/api/reservas', $outsideHoursData)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reservation_time');
    }

    public function test_administration_routes_require_an_admin_account(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();

        $customer = User::factory()->create(['is_admin' => false]);
        $this->withToken($customer->createToken('customer')->plainTextToken)
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();

        $administrator = User::factory()->create(['is_admin' => true]);
        $this->actingAs($administrator, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertOk();
    }

    public function test_admin_can_update_catalog_clients_tables_and_business_settings(): void
    {
        $administrator = User::factory()->create(['is_admin' => true]);
        $this->actingAs($administrator, 'sanctum');

        $client = $this->postJson('/api/admin/clientes', [
            'name' => 'Cliente de prueba',
            'email' => 'cliente-prueba@example.com',
            'dni' => '99001122',
            'phone' => '999111222',
            'password' => 'cliente123',
        ])->assertCreated()
            ->assertJsonPath('name', 'Cliente de prueba');

        $this->putJson('/api/admin/clientes/'.$client->json('id'), [
            'name' => 'Cliente actualizado',
            'email' => 'cliente-actualizado@example.com',
            'dni' => '99001122',
            'phone' => '999333444',
        ])->assertOk()
            ->assertJsonPath('name', 'Cliente actualizado');

        $dish = $this->postJson('/api/admin/menu', [
            'name' => 'Plato de prueba',
            'category' => 'Entradas',
            'price' => 25.5,
            'is_available' => true,
        ])->assertCreated();

        $this->putJson('/api/admin/menu/'.$dish->json('id'), [
            'name' => 'Plato de prueba',
            'category' => 'Entradas',
            'price' => 28,
            'is_available' => false,
        ])->assertOk()
            ->assertJsonPath('price', '28.00')
            ->assertJsonPath('is_available', false);

        $table = $this->postJson('/api/admin/mesas', [
            'number' => '99',
            'seats' => 4,
            'zone' => 'Terraza',
            'status' => 'available',
        ])->assertCreated();

        $this->putJson('/api/admin/mesas/'.$table->json('id'), [
            'number' => '98',
            'seats' => 6,
            'zone' => 'Salón principal',
            'status' => 'cleaning',
        ])->assertOk()
            ->assertJsonPath('number', '98')
            ->assertJsonPath('status', 'cleaning');

        $weekly = [];
        for ($day = 0; $day < 7; $day++) {
            $weekly[$day] = [
                'name' => 'Día '.$day,
                'enabled' => true,
                'opening' => '12:00',
                'closing' => '22:00',
                'lastReservation' => '20:30',
                'closedReason' => '',
            ];
        }
        $configuration = [
            'weekly' => $weekly,
            'exceptions' => [],
            'pricing' => [
                'Terraza' => [50, 60, 80, 100],
                'Salón principal' => [30, 45, 60, 75],
                'Zona privada' => [70, 100, 130, 160],
            ],
        ];
        RestaurantSetting::create(['id' => 1, 'configuration' => $configuration]);

        $this->putJson('/api/admin/horarios', $configuration)
            ->assertOk()
            ->assertJsonPath('pricing.Terraza.0', 50);
        $this->assertSame(50, RestaurantSetting::findOrFail(1)->configuration['pricing']['Terraza'][0]);

        $pastException = $configuration;
        $pastException['exceptions'] = [[
            'date' => Carbon::yesterday('America/Lima')->toDateString(),
            'closed' => true,
            'reason' => 'Fecha anterior',
        ]];
        $this->putJson('/api/admin/horarios', $pastException)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('exceptions.0.date');
    }

    public function test_customer_can_save_only_masked_card_details(): void
    {
        $customer = User::factory()->create();
        $token = $customer->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/tarjetas', [
                'cardholder_name' => 'Andrea Fernández',
                'brand' => 'Visa',
                'last_four' => '4242',
                'expiration_month' => 12,
                'expiration_year' => Carbon::now()->year + 1,
            ])
            ->assertCreated()
            ->assertJsonPath('last_four', '4242')
            ->assertJsonMissingPath('card_number')
            ->assertJsonMissingPath('cvv');

        $this->assertDatabaseHas('saved_cards', [
            'user_id' => $customer->id,
            'cardholder_name' => 'Andrea Fernández',
            'brand' => 'Visa',
            'last_four' => '4242',
            'expiration_month' => 12,
            'expiration_year' => Carbon::now()->year + 1,
        ]);
    }

    public function test_customer_cannot_save_a_card_expired_in_the_current_year(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 3, 14, 0, 0, 'America/Lima'));
        $customer = User::factory()->create();
        $token = $customer->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/tarjetas', [
                'cardholder_name' => 'Andrea Fernández',
                'brand' => 'Visa',
                'last_four' => '4242',
                'expiration_month' => '11',
                'expiration_year' => '2026',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('expiration_month');

        $this->assertDatabaseCount('saved_cards', 0);
    }
}

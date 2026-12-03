<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('restaurant_table_id')->constrained()->restrictOnDelete();
            $table->date('reservation_date');
            $table->time('reservation_time');
            $table->unsignedSmallInteger('guests');
            $table->string('zone', 80);
            $table->string('status', 20)->default('Pendiente');
            $table->string('payment_method', 30);
            $table->string('payment_status', 20)->default('Pendiente');
            $table->text('notes')->nullable();
            $table->json('dishes')->nullable();
            $table->timestamps();

            $table->index(
                ['restaurant_table_id', 'reservation_date', 'reservation_time'],
                'reservations_table_slot_index',
            );
            $table->index(['user_id', 'reservation_date'], 'reservations_user_date_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reservations');
    }
};

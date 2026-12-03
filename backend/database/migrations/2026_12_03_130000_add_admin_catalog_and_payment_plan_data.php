<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('category', 40);
            $table->decimal('price', 10, 2);
            $table->string('description', 255)->nullable();
            $table->boolean('is_available')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('restaurant_settings', function (Blueprint $table) {
            $table->unsignedSmallInteger('id')->primary();
            $table->json('configuration');
            $table->timestamps();
        });

        Schema::table('reservations', function (Blueprint $table) {
            $table->string('payment_plan', 20)->default('total');
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->decimal('amount_due', 10, 2)->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropColumn(['payment_plan', 'total_amount', 'amount_due']);
        });

        Schema::dropIfExists('restaurant_settings');
        Schema::dropIfExists('menu_items');
    }
};

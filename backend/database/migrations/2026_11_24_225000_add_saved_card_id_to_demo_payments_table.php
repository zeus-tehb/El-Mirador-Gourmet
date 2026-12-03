<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('demo_payments', function (Blueprint $table) {
            $table->foreignId('saved_card_id')
                ->nullable()
                ->after('reservation_id')
                ->constrained('saved_cards')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('demo_payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('saved_card_id');
        });
    }
};

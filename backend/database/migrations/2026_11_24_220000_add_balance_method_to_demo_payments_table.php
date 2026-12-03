<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('demo_payments', function (Blueprint $table) {
            $table->string('balance_method', 20)->nullable()->after('plan');
        });
    }

    public function down(): void
    {
        Schema::table('demo_payments', function (Blueprint $table) {
            $table->dropColumn('balance_method');
        });
    }
};

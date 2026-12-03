<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'restaurant_table_id',
    'reservation_date',
    'reservation_time',
    'guests',
    'zone',
    'status',
    'payment_method',
    'payment_status',
    'payment_plan',
    'total_amount',
    'amount_due',
    'payment_reference',
    'notes',
    'dishes',
])]
class Reservation extends Model
{
    protected function casts(): array
    {
        return [
            'reservation_date' => 'date:Y-m-d',
            'dishes' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function restaurantTable(): BelongsTo
    {
        return $this->belongsTo(RestaurantTable::class);
    }
}

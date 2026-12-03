<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['id', 'configuration'])]
class RestaurantSetting extends Model
{
    public $incrementing = false;

    protected function casts(): array
    {
        return ['configuration' => 'array'];
    }
}

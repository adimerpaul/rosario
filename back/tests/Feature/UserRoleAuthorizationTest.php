<?php

use App\Models\DailyCash;
use App\Models\Ingreso;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('prevents a non admin user from changing another user role', function () {
    Sanctum::actingAs(User::factory()->create(['role' => 'Vendedor']));

    $user = User::factory()->create(['role' => 'Vendedor']);

    $this->putJson('/api/users/'.$user->id, [
        'name' => $user->name,
        'username' => $user->username,
        'role' => 'Administrador',
    ])->assertForbidden();

    expect($user->fresh()->role)->toBe('Vendedor');
});

it('allows an admin user to change another user role', function () {
    Sanctum::actingAs(User::factory()->create(['role' => 'Administrador']));

    $user = User::factory()->create(['role' => 'Vendedor']);

    $this->putJson('/api/users/'.$user->id, [
        'name' => $user->name,
        'username' => $user->username,
        'role' => 'Administrador',
    ])->assertOk()
        ->assertJsonPath('role', 'Administrador');

    expect($user->fresh()->role)->toBe('Administrador');
});

it('lets a vendedor view only their own libro diario items without totals', function () {
    $vendedor = User::factory()->create(['role' => 'Vendedor']);
    $otro = User::factory()->create(['role' => 'Vendedor']);
    $hoy = now()->toDateString();

    foreach ([[$vendedor, 'Propio', 100], [$otro, 'Ajeno', 500]] as [$user, $descripcion, $monto]) {
        Ingreso::create([
            'fecha' => $hoy, 'descripcion' => $descripcion, 'metodo' => 'EFECTIVO',
            'monto' => $monto, 'estado' => 'Activo', 'user_id' => $user->id,
        ]);
    }
    DailyCash::create(['date' => $hoy, 'opening_amount' => 750, 'user_id' => $otro->id]);

    Sanctum::actingAs($vendedor);

    $response = $this->getJson('/api/daily-cash?date='.$hoy.'&usuario='.$otro->username)
        ->assertOk()
        ->assertJsonCount(1, 'items_ingresos')
        ->assertJsonPath('items_ingresos.0.descripcion', 'Propio');

    foreach (['total_ingresos', 'total_egresos', 'total_caja', 'daily_cash', 'suggested_opening_amount', 'filtered_opening_amount'] as $campo) {
        $response->assertJsonMissingPath($campo);
    }

    // Consultar como vendedor no altera la caja inicial global
    expect((float) DailyCash::first()->opening_amount)->toBe(750.0);
});

it('keeps libro diario totals for admin', function () {
    Sanctum::actingAs(User::factory()->create(['role' => 'Administrador']));

    $this->getJson('/api/daily-cash')->assertOk()
        ->assertJsonStructure(['daily_cash', 'total_ingresos', 'total_egresos', 'total_caja']);
});

it('prevents a non admin user from managing caja or listing all movements', function () {
    Sanctum::actingAs(User::factory()->create(['role' => 'Vendedor']));

    $this->postJson('/api/daily-cash', [])->assertForbidden();
    $this->getJson('/api/ingresos')->assertForbidden();
    $this->getJson('/api/egresos')->assertForbidden();
});

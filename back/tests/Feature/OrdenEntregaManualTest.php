<?php

use App\Models\Client;
use App\Models\Orden;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function crearOrdenPendiente(User $user, float $adelanto = 300): Orden
{
    $cliente = Client::create([
        'name' => 'CLIENTE ENTREGA',
        'ci' => '300400',
        'status' => 'Confiable',
        'cellphone' => '70030040',
        'address' => 'ORURO',
    ]);

    return Orden::create([
        'numero' => 'O0200-2026',
        'tipo' => 'Orden',
        'fecha_creacion' => now(),
        'fecha_entrega' => now()->toDateString(),
        'detalle' => 'ARETES',
        'celular' => $cliente->cellphone,
        'costo_total' => 1000,
        'adelanto' => $adelanto,
        'saldo' => 1000 - $adelanto,
        'estado' => 'Pendiente',
        'peso' => 1,
        'tipo_pago' => 'Efectivo',
        'user_id' => $user->id,
        'cliente_id' => $cliente->id,
    ]);
}

it('keeps a work order pending when a payment covers the full balance', function () {
    $admin = User::factory()->create(['role' => 'Administrador']);
    Sanctum::actingAs($admin);
    $orden = crearOrdenPendiente($admin);

    $this->postJson("/api/ordenes/{$orden->id}/pagos", [
        'monto' => 700,
        'metodo' => 'EFECTIVO',
    ])->assertSuccessful();

    $orden->refresh();
    expect((float) $orden->saldo)->toBe(0.0);
    expect($orden->estado)->toBe('Pendiente');
});

it('marks a fully paid work order as delivered only with pagar-todo', function () {
    $admin = User::factory()->create(['role' => 'Administrador']);
    Sanctum::actingAs($admin);
    $orden = crearOrdenPendiente($admin, 1000);

    $this->postJson("/api/ordenes/{$orden->id}/pagar-todo")->assertSuccessful();

    expect($orden->fresh()->estado)->toBe('Entregado');
});

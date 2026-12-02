<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Usado por el contenedor al arrancar: siembra la base solo la primera vez,
// asi reiniciar o volver a desplegar no duplica el usuario administrador.
Artisan::command('aleri:seed-if-empty {--demo : Cargar tambien los equipos y lecturas de ejemplo}', function () {
    if (User::query()->exists()) {
        $this->info('La base de datos ya tiene usuarios; no se siembra de nuevo.');

        return;
    }

    // Todo o nada: si algo falla a mitad de la siembra no quedan datos a medias,
    // y el siguiente arranque vuelve a intentarlo desde cero
    DB::transaction(function () {
        $this->call('db:seed', ['--force' => true]);

        if ($this->option('demo')) {
            $this->call('db:seed', ['--class' => 'DemoDataSeeder', '--force' => true]);
        }
    });
})->purpose('Sembrar la base de datos solo si esta vacia');

<?php

// Espera a que la base de datos MySQL/MariaDB acepte conexiones antes de
// arrancar el backend o correr las migraciones. Usa las mismas variables de
// entorno que Laravel (DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD).

$connection = getenv('DB_CONNECTION') ?: 'mysql';
if (! in_array($connection, ['mysql', 'mariadb'], true)) {
    exit(0);
}

$host = getenv('DB_HOST') ?: '127.0.0.1';
$port = getenv('DB_PORT') ?: '3306';
$database = getenv('DB_DATABASE') ?: 'laravel';
$username = getenv('DB_USERNAME') ?: 'root';
$password = getenv('DB_PASSWORD') ?: '';

$options = [PDO::ATTR_TIMEOUT => 3, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION];
if ($ca = getenv('MYSQL_ATTR_SSL_CA')) {
    $options[PDO::MYSQL_ATTR_SSL_CA] = $ca;
}

$attempts = (int) (getenv('DB_WAIT_ATTEMPTS') ?: 60);

for ($i = 1; $i <= $attempts; $i++) {
    try {
        new PDO("mysql:host={$host};port={$port};dbname={$database}", $username, $password, $options);
        fwrite(STDOUT, "[aleri] Base de datos disponible en {$host}:{$port}\n");
        exit(0);
    } catch (PDOException $e) {
        fwrite(STDERR, "[aleri] Esperando la base de datos ({$i}/{$attempts}): {$e->getMessage()}\n");
        sleep(2);
    }
}

fwrite(STDERR, "[aleri] La base de datos no respondio a tiempo\n");
exit(1);

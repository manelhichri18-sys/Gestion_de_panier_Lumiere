<?php
// config/db.php

$host = 'localhost';
$port = '5432';
$dbname = 'lumiere_db';
$user = 'postgres';
$password = 'ouma2005'; // À MODIFIER

try {
    $dsn = "pgsql:host=$host;port=$port;dbname=$dbname";
    $pdo = new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    throw new Exception("Erreur de connexion : " . $e->getMessage());
}
?>


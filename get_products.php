<?php
// get_products.php
require_once 'db.php';
header('Content-Type: application/json');

try {
    // Récupération des produits avec leurs marques et catégories
    $query = "
        SELECT p.*, b.name as brand_name, c.name as category_name 
        FROM products p
        LEFT JOIN brands b ON p.brand_id = b.id
        LEFT JOIN categories c ON p.category_id = c.id
        ORDER BY p.id ASC
    ";
    
    $stmt = $pdo->query($query);
    $products = $stmt->fetchAll();

    // Conversion du format PostgreSQL (ARRAY) en JSON propre pour JS si nécessaire
    // Mais ici on renvoie brut pour le moment.
    
    echo json_encode($products);

} catch (Exception $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
?>

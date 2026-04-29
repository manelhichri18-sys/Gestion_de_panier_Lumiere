<?php
/**
 * 🔒 SÉCURITÉ : checkout.php
 * Ce script traite le paiement. Il utilise des TRANSACTIONS pour garantir que 
 * si une étape échoue, rien n'est enregistré (on ne veut pas d'une commande sans produits).
 */

error_reporting(0);
ini_set('display_errors', 0);

session_start();
header('Content-Type: application/json');

// 1. Vérification de sécurité de base
if (empty($_SESSION['cart'])) {
    echo json_encode(['success' => false, 'message' => 'Votre panier est vide.']);
    exit;
}

try {
    require_once 'db.php';
    
    // 🛡️ DÉBUT DE LA TRANSACTION
    // Si une erreur survient après ça, on pourra tout annuler.
    $pdo->beginTransaction();

    $total = 0;
    $items_to_insert = [];

    // 2. Vérification des prix en temps réel (SÉCURITÉ : ne jamais faire confiance au prix côté client)
    foreach ($_SESSION['cart'] as $product_id => $quantity) {
        $stmt = $pdo->prepare("SELECT id, price FROM products WHERE id = ?");
        $stmt->execute([$product_id]);
        $product = $stmt->fetch();

        if ($product) {
            $price = floatval($product['price']);
            $total += $price * intval($quantity);
            $items_to_insert[] = [
                'id' => $product['id'],
                'qty' => $quantity,
                'price' => $price
            ];
        }
    }

    if (empty($items_to_insert)) {
        throw new Exception("Aucun produit valide trouvé.");
    }

    // 3. Récupération des données du formulaire
    $user_id = $_SESSION['user_id'] ?? null;
    $firstname = $_POST['firstname'] ?? 'Anonyme';
    $lastname = $_POST['lastname'] ?? '';
    $tel = $_POST['tel'] ?? '';
    $address = $_POST['address'] ?? '';
    $region = $_POST['region'] ?? '';
    $zip = $_POST['zip'] ?? '';
    $email = $_POST['email'] ?? '';
    $payment = $_POST['payment'] ?? 'cod';

    // 4. Insertion de la commande principale
    $sql = "INSERT INTO orders 
            (user_id, customer_firstname, customer_lastname, customer_tel, customer_address, customer_region, customer_zip, customer_email, total_price, payment_method, status, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', NOW())";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$user_id, $firstname, $lastname, $tel, $address, $region, $zip, $email, $total, $payment]);
    
    // Récupérer l'ID de la commande qui vient d'être créée
    $order_id = $pdo->lastInsertId();

    // 5. Insertion des articles de la commande
    $stmtItem = $pdo->prepare("INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES (?, ?, ?, ?)");
    foreach ($items_to_insert as $item) {
        $stmtItem->execute([$order_id, $item['id'], $item['qty'], $item['price']]);
    }

    // ✅ TOUT S'EST BIEN PASSÉ : On valide définitivement
    $pdo->commit();

    // On vide le panier en session
    $_SESSION['cart'] = [];

    echo json_encode([
        'success' => true,
        'order_id' => $order_id,
        'message' => "Commande validée avec succès ! Merci de votre confiance."
    ]);

} catch (Throwable $e) {
    // ❌ ERREUR : On annule tout ce qui a été fait dans la transaction
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    
    echo json_encode([
        'success' => false,
        'message' => "Sécurité : Échec de la transaction. " . $e->getMessage()
    ]);
}
?>
<?php
/**
 * 💡 COMPRENDRE LES SESSIONS :
 * Une session permet de stocker des informations (comme le panier) sur le SERVEUR.
 * Le navigateur reçoit juste un petit cookie "PHPSESSID" qui sert de clé.
 * C'est beaucoup plus sûr que de tout stocker sur l'ordinateur du client.
 */

session_start(); // Démarre ou récupère la session en cours

header('Content-Type: application/json'); // On répond en format JSON pour que le JavaScript comprenne

// 1. Initialisation du panier s'il n'existe pas encore dans la session
if (!isset($_SESSION['cart'])) {
    $_SESSION['cart'] = [];
}

// 2. Récupération des données envoyées par le JavaScript
$action = isset($_GET['action']) ? $_GET['action'] : '';
$id     = isset($_POST['id']) ? intval($_POST['id']) : null;
$qty    = isset($_POST['qty']) ? intval($_POST['qty']) : 1;

$response = ["success" => false, "message" => ""];

// 3. Logique du panier en session
switch ($action) {
    case 'add':
        if ($id) {
            if (isset($_SESSION['cart'][$id])) {
                $_SESSION['cart'][$id] += $qty;
            } else {
                $_SESSION['cart'][$id] = $qty;
            }
            $response["success"] = true;
            $response["message"] = "Produit ajouté à la session";
        }
        break;

    case 'update':
        if ($id) {
            $_SESSION['cart'][$id] = $qty;
            if ($_SESSION['cart'][$id] <= 0) {
                unset($_SESSION['cart'][$id]);
            }
            $response["success"] = true;
        }
        break;

    case 'sync_all':
        $fullCart = isset($_POST['cart']) ? json_decode($_POST['cart'], true) : [];
        $_SESSION['cart'] = [];
        if (is_array($fullCart)) {
            foreach ($fullCart as $item) {
                if (isset($item['id']) && isset($item['qty'])) {
                    $_SESSION['cart'][intval($item['id'])] = intval($item['qty']);
                }
            }
        }
        $response["success"] = true;
        $response["message"] = "Panier entier synchronisé";
        break;

    case 'remove':
        if ($id) {
            unset($_SESSION['cart'][$id]);
            $response["success"] = true;
        }
        break;

    case 'clear':
        $_SESSION['cart'] = [];
        $response["success"] = true;
        break;

    case 'get':
        // Renvoie l'état actuel du panier en session
        $response["success"] = true;
        $response["cart"] = $_SESSION['cart'];
        break;

    default:
        $response["message"] = "Action inconnue";
        break;
}

// 4. On renvoie la réponse finale au format JSON
echo json_encode($response);
?>
<?php
// api/auth.php
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$request = $_SERVER['REQUEST_URI'];

// Register endpoint
if ($method === 'POST' && strpos($request, '/api/register') !== false) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (empty($data['email']) || empty($data['password']) || empty($data['full_name']) || empty($data['user_type'])) {
        sendJSON(['error' => 'Tous les champs sont requis'], 400);
    }
    
    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        sendJSON(['error' => 'Email invalide'], 400);
    }
    
    if (strlen($data['password']) < 6) {
        sendJSON(['error' => 'Mot de passe trop court (min 6 caractères)'], 400);
    }
    
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    if ($stmt->fetch()) {
        sendJSON(['error' => 'Cet email est déjà utilisé'], 409);
    }
    
    $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("INSERT INTO users (email, password, full_name, user_type) VALUES (?, ?, ?, ?)");
    
    if ($stmt->execute([$data['email'], $hashedPassword, $data['full_name'], $data['user_type']])) {
        $userId = $pdo->lastInsertId();
        
        if ($data['user_type'] === 'freelancer') {
            $stmt = $pdo->prepare("INSERT INTO freelancer_profiles (user_id) VALUES (?)");
            $stmt->execute([$userId]);
        }
        
        $token = generateJWT($userId, $data['email'], $data['user_type'], $data['full_name']);
        sendJSON([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => $userId,
                'email' => $data['email'],
                'full_name' => $data['full_name'],
                'user_type' => $data['user_type']
            ]
        ], 201);
    }
}

// Login endpoint
if ($method === 'POST' && strpos($request, '/api/login') !== false) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (empty($data['email']) || empty($data['password'])) {
        sendJSON(['error' => 'Email et mot de passe requis'], 400);
    }
    
    $stmt = $pdo->prepare("SELECT id, email, password, full_name, user_type FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    $user = $stmt->fetch();
    
    if ($user && password_verify($data['password'], $user['password'])) {
        $token = generateJWT($user['id'], $user['email'], $user['user_type'], $user['full_name']);
        sendJSON([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => $user['id'],
                'email' => $user['email'],
                'full_name' => $user['full_name'],
                'user_type' => $user['user_type']
            ]
        ]);
    } else {
        sendJSON(['error' => 'Email ou mot de passe incorrect'], 401);
    }
}
?>
<?php
// api/profile.php
require_once __DIR__ . '/../config/database.php';

$user = getAuthenticatedUser($pdo);
$method = $_SERVER['REQUEST_METHOD'];

if (!$user) {
    sendJSON(['error' => 'Non authentifié'], 401);
}

// GET /api/profile
if ($method === 'GET') {
    $stmt = $pdo->prepare("SELECT id, email, full_name, user_type, created_at FROM users WHERE id = ?");
    $stmt->execute([$user['id']]);
    $userData = $stmt->fetch();
    
    $stmt = $pdo->prepare("SELECT * FROM freelancer_profiles WHERE user_id = ?");
    $stmt->execute([$user['id']]);
    $profile = $stmt->fetch();
    
    $response = [
        'full_name' => $userData['full_name'],
        'email' => $userData['email'],
        'user_type' => $userData['user_type']
    ];
    
    if ($profile) {
        $response['skills'] = $profile['skills'];
        $response['experience_years'] = $profile['experience_years'];
        $response['hourly_rate'] = $profile['hourly_rate'];
        $response['bio'] = $profile['bio'];
        $response['phone'] = $profile['phone'];
        $response['location'] = $profile['location'];
    }
    
    sendJSON($response);
}

// PUT /api/profile
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $stmt = $pdo->prepare("UPDATE users SET full_name = ?, email = ? WHERE id = ?");
    $stmt->execute([$data['full_name'], $data['email'], $user['id']]);
    
    $stmt = $pdo->prepare("UPDATE freelancer_profiles 
                           SET skills = ?, experience_years = ?, hourly_rate = ?, 
                               bio = ?, phone = ?, location = ? 
                           WHERE user_id = ?");
    $stmt->execute([
        $data['skills'] ?? null,
        $data['experience_years'] ?? 0,
        $data['hourly_rate'] ?? null,
        $data['bio'] ?? null,
        $data['phone'] ?? null,
        $data['location'] ?? null,
        $user['id']
    ]);
    
    sendJSON(['success' => true, 'message' => 'Profile mis à jour']);
}
?>
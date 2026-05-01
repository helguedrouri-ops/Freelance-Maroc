<?php
// C:/xampp/htdocs/backend/config/database.php
header("Access-Control-Allow-Origin: http://localhost");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database configuration
$host = 'localhost';
$dbname = 'freelance_maroc';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch(PDOException $e) {
    die(json_encode([
        'error' => 'Database connection failed: ' . $e->getMessage(),
        'tip' => 'Check if MySQL is running in XAMPP'
    ]));
}

// JWT functions
define('JWT_SECRET', 'freelance_maroc_secret_key_2025');
define('JWT_EXPIRY', 86400);

function generateJWT($userId, $email, $userType, $fullName) {
    $header = base64_encode(json_encode(['typ' => 'JWT', 'alg' => 'HS256']));
    $payload = base64_encode(json_encode([
        'user_id' => $userId,
        'email' => $email,
        'user_type' => $userType,
        'full_name' => $fullName,
        'exp' => time() + JWT_EXPIRY,
        'iat' => time()
    ]));
    $signature = hash_hmac('sha256', "$header.$payload", JWT_SECRET, true);
    $signature = base64_encode($signature);
    return "$header.$payload.$signature";
}

function verifyJWT($token) {
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    
    $signature = hash_hmac('sha256', "$parts[0].$parts[1]", JWT_SECRET, true);
    $signature = base64_encode($signature);
    
    if ($signature !== $parts[2]) return null;
    
    $payload = json_decode(base64_decode($parts[1]), true);
    if ($payload['exp'] < time()) return null;
    
    return $payload;
}

function getAuthenticatedUser($pdo) {
    $headers = getallheaders();
    $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    
    if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        $token = $matches[1];
        $payload = verifyJWT($token);
        if ($payload) {
            $stmt = $pdo->prepare("SELECT id, email, user_type, full_name FROM users WHERE id = ?");
            $stmt->execute([$payload['user_id']]);
            return $stmt->fetch();
        }
    }
    return null;
}

function sendJSON($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit();
}
?>
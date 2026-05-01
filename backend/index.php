<?php
// index.php
$request_uri = $_SERVER['REQUEST_URI'];
$request_uri = strtok($request_uri, '?');

if (strpos($request_uri, '/api/register') !== false || strpos($request_uri, '/api/login') !== false) {
    require_once __DIR__ . '/api/auth.php';
} elseif (strpos($request_uri, '/api/jobs') !== false) {
    require_once __DIR__ . '/api/jobs.php';
} elseif (strpos($request_uri, '/api/apply') !== false) {
    require_once __DIR__ . '/api/apply.php';
} elseif (strpos($request_uri, '/api/profile') !== false) {
    require_once __DIR__ . '/api/profile.php';
} else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint non trouvé']);
}
?>
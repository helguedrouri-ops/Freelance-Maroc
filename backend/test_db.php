<?php
// test_db.php
require_once 'config/database.php';

// Test if connection works
try {
    // Try to query the database
    $stmt = $pdo->query("SELECT 1");
    
    // Get database info
    $dbInfo = $pdo->query("SELECT DATABASE() as db_name")->fetch();
    
    echo json_encode([
        'success' => true,
        'message' => '✅ Connected successfully to MySQL database!',
        'database' => $dbInfo['db_name'],
        'server_info' => $pdo->getAttribute(PDO::ATTR_SERVER_VERSION)
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'tip' => 'Check if MySQL is running in XAMPP and database exists'
    ]);
}
?>
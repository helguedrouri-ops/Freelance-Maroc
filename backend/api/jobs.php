<?php
// api/jobs.php
require_once __DIR__ . '/../config/database.php';

$user = getAuthenticatedUser($pdo);
$method = $_SERVER['REQUEST_METHOD'];
$path = explode('/', trim($_SERVER['PATH_INFO'] ?? '', '/'));
$jobId = $path[1] ?? null;

// GET /api/jobs - Get all jobs
if ($method === 'GET' && !$jobId) {
    $query = "SELECT j.*, u.full_name as recruiter_name 
              FROM job_offers j 
              JOIN users u ON j.recruiter_id = u.id 
              WHERE j.status = 'open'
              ORDER BY j.created_at DESC";
    
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    $jobs = $stmt->fetchAll();
    
    if ($user && $user['user_type'] === 'freelancer') {
        foreach ($jobs as &$job) {
            $stmt = $pdo->prepare("SELECT status FROM applications WHERE job_id = ? AND freelancer_id = ?");
            $stmt->execute([$job['id'], $user['id']]);
            $app = $stmt->fetch();
            $job['has_applied'] = $app ? true : false;
            $job['application_status'] = $app ? $app['status'] : null;
        }
    }
    
    sendJSON($jobs);
}

// GET /api/jobs/{id} - Get single job
if ($method === 'GET' && $jobId) {
    $stmt = $pdo->prepare("SELECT j.*, u.full_name as recruiter_name 
                           FROM job_offers j 
                           JOIN users u ON j.recruiter_id = u.id 
                           WHERE j.id = ?");
    $stmt->execute([$jobId]);
    $job = $stmt->fetch();
    
    if (!$job) {
        sendJSON(['error' => 'Mission non trouvée'], 404);
    }
    sendJSON($job);
}

// POST /api/jobs - Create job
if ($method === 'POST') {
    if (!$user) {
        sendJSON(['error' => 'Non authentifié'], 401);
    }
    
    if ($user['user_type'] !== 'recruiter') {
        sendJSON(['error' => 'Seuls les recruteurs peuvent publier'], 403);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (empty($data['title']) || empty($data['description']) || empty($data['required_skills'])) {
        sendJSON(['error' => 'Titre, description et compétences requis'], 400);
    }
    
    $stmt = $pdo->prepare("INSERT INTO job_offers (recruiter_id, title, description, required_skills, budget_min, budget_max, location, duration, deadline) 
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    $success = $stmt->execute([
        $user['id'],
        $data['title'],
        $data['description'],
        $data['required_skills'],
        $data['budget_min'] ?? null,
        $data['budget_max'] ?? null,
        $data['location'] ?? null,
        $data['duration'] ?? null,
        $data['deadline'] ?? null
    ]);
    
    if ($success) {
        sendJSON(['success' => true, 'job_id' => $pdo->lastInsertId()], 201);
    } else {
        sendJSON(['error' => 'Erreur lors de la création'], 500);
    }
}
?>
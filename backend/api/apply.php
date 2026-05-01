<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// طفي الأخطاء HTML باش مايطلعش <br /> ولا warnings
error_reporting(0);
ini_set('display_errors', 0);

// إذا كان طلب OPTIONS (preflight request)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// -------------------------------------------------------------------
// 1. الاتصال بقاعدة البيانات
// -------------------------------------------------------------------
$host = 'localhost';
$user = 'root';
$password = '';
$database = 'freelance_maroc';

$conn = new mysqli($host, $user, $password, $database);

// التحقق من الاتصال
if ($conn->connect_error) {
    echo json_encode([
        'success' => false,
        'message' => 'خطأ في الاتصال بقاعدة البيانات: ' . $conn->connect_error
    ]);
    exit();
}

// -------------------------------------------------------------------
// 2. قراءة البيانات المرسلة من React
// -------------------------------------------------------------------
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// إذا ما وصلتش بيانات JSON، جرب ترى من POST العادي
if (!$data) {
    $data = $_POST;
}

// -------------------------------------------------------------------
// 3. التحقق من صحة البيانات
// -------------------------------------------------------------------
if (!$data) {
    echo json_encode([
        'success' => false,
        'message' => 'لم يتم إرسال أي بيانات'
    ]);
    exit();
}

// جلب البيانات مع التحقق من وجودها
$job_id = isset($data['job_id']) ? intval($data['job_id']) : 0;
$freelancer_id = isset($data['freelancer_id']) ? intval($data['freelancer_id']) : 0;
$cover_letter = isset($data['cover_letter']) ? $conn->real_escape_string($data['cover_letter']) : '';

// التحقق من البيانات المطلوبة
if ($job_id <= 0) {
    echo json_encode([
        'success' => false,
        'message' => 'معرّف المهمة غير صالح'
    ]);
    exit();
}

if ($freelancer_id <= 0) {
    echo json_encode([
        'success' => false,
        'message' => 'معرّف المستخدم غير صالح. يرجى تسجيل الدخول'
    ]);
    exit();
}

if (empty($cover_letter)) {
    echo json_encode([
        'success' => false,
        'message' => 'يرجى كتابة رسالة التحفيز'
    ]);
    exit();
}

// -------------------------------------------------------------------
// 4. التحقق من أن المستخدم موجود ونوعه freelancer
// -------------------------------------------------------------------
$check_user = $conn->query("SELECT id, role FROM users WHERE id = $freelancer_id");
if ($check_user->num_rows == 0) {
    echo json_encode([
        'success' => false,
        'message' => 'المستخدم غير موجود'
    ]);
    exit();
}

$user = $check_user->fetch_assoc();
if ($user['role'] != 'freelancer') {
    echo json_encode([
        'success' => false,
        'message' => 'فقط المستقلين (freelancers) يمكنهم التقديم على المهمات'
    ]);
    exit();
}

// -------------------------------------------------------------------
// 5. التحقق من أن المهمة موجودة ومازالت مفتوحة
// -------------------------------------------------------------------
$check_job = $conn->query("SELECT id, recruiter_id, status FROM job_offers WHERE id = $job_id");
if ($check_job->num_rows == 0) {
    echo json_encode([
        'success' => false,
        'message' => 'المهمة غير موجودة'
    ]);
    exit();
}

$job = $check_job->fetch_assoc();
if ($job['status'] != 'open') {
    echo json_encode([
        'success' => false,
        'message' => 'هذه المهمة مغلقة ولا تقبل التقديمات'
    ]);
    exit();
}

$recruiter_id = $job['recruiter_id'];

// -------------------------------------------------------------------
// 6. التحقق من أن المستقل لم يقدم على نفس المهمة من قبل
// -------------------------------------------------------------------
$check_duplicate = $conn->query("
    SELECT id FROM applications 
    WHERE freelancer_id = $freelancer_id AND job_id = $job_id
");
if ($check_duplicate->num_rows > 0) {
    echo json_encode([
        'success' => false,
        'message' => 'لقد تقدمت على هذه المهمة مسبقاً'
    ]);
    exit();
}

// -------------------------------------------------------------------
// 7. إضافة التقديم في جدول applications
// -------------------------------------------------------------------
$status = 'pending';
$applied_at = date('Y-m-d H:i:s');

$insert_app = $conn->query("
    INSERT INTO applications (freelancer_id, job_id, cover_letter, status, applied_at)
    VALUES ($freelancer_id, $job_id, '$cover_letter', '$status', '$applied_at')
");

if (!$insert_app) {
    echo json_encode([
        'success' => false,
        'message' => 'خطأ في حفظ التقديم: ' . $conn->error
    ]);
    exit();
}

$application_id = $conn->insert_id;

// -------------------------------------------------------------------
// 8. إضافة إشعار للموظف (recruiter)
// -------------------------------------------------------------------
$notif_message = "مستقل جديد تقدم على مهمتك. رقم التقديم: $application_id";
$notif_type = 'candidature';
$created_at = date('Y-m-d H:i:s');

$insert_notif = $conn->query("
    INSERT INTO notifications (user_id, type, message, is_read, created_at)
    VALUES ($recruiter_id, '$notif_type', '$notif_message', 0, '$created_at')
");

// -------------------------------------------------------------------
// 9. إرجاع رد JSON للـ React
// -------------------------------------------------------------------
echo json_encode([
    'success' => true,
    'message' => 'تم إرسال طلب التقديم بنجاح',
    'data' => [
        'application_id' => $application_id,
        'job_id' => $job_id,
        'status' => $status,
        'applied_at' => $applied_at
    ]
]);

$conn->close();
?>
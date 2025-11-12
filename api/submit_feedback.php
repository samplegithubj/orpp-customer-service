<?php
// ========================================
// ORPP Customer Service Form - Backend
// Corrected version
// ========================================

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

// ------------------------
// Step 1: Read incoming JSON
// ------------------------
$input = file_get_contents("php://input");
file_put_contents("/tmp/orpp_debug.log", date("c") . " — Received: " . $input . PHP_EOL, FILE_APPEND);

$data = json_decode($input, true);
if (!$data || !is_array($data)) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid or empty JSON payload."]);
    exit;
}

// ------------------------
// DB Config
// ------------------------
require_once "db_config.php";

// ------------------------
// Helper: sanitize
// ------------------------
function clean($value) {
    return isset($value) ? trim($value) : null;
}

// ------------------------
// Step 2: Collect sanitized data
// ------------------------
$name              = clean($data['name']);
$id_no             = clean($data['idNo']);
$phone_number      = clean($data['phoneNumber']);
$email             = clean($data['email']);
$gender            = clean($data['gender']);
$birth_year        = intval($data['birthYear'] ?? 0);
$age_category      = clean($data['ageCategory']) ?: 'Adult';
$hq_region         = clean($data['hqRegion']);
$department        = clean($data['department']);
$reason_for_visit  = clean($data['reasonForVisit']);
$visit_date        = clean($data['visitDate']);
$time_in           = clean($data['timeIn']);
$time_out          = clean($data['timeOut'] ?? null);
$adequacy_rating   = clean($data['adequacyRating']);
$ease_rating       = clean($data['easeRating']);
$speed_rating      = clean($data['speedRating']);
$customer_comments = clean($data['customerComments']) ?: null;
$officer_remarks   = clean($data['officerRemarks'] ?? null);
$officer_sign      = clean($data['officerSign'] ?? null);
$status            = clean($data['status'] ?? 'Pending');
$consent_given     = isset($data['consentGiven']) && $data['consentGiven'] ? 1 : 0;
$consent_date      = clean($data['consentDate']);
$signature         = clean($data['signature']);
$service_time      = intval($data['serviceTimeMinutes'] ?? 0);
$audit_history     = json_encode($data['auditHistory'] ?? []);

// ------------------------
// Step 3: Prepare SQL
// ------------------------
$sql = "INSERT INTO customer_entries (
    name, id_no, phone_number, email, gender, birth_year, age_category,
hq_region, department, reason_for_visit, visit_date, time_in, time_out,
adequacy_rating, ease_rating, speed_rating, customer_comments,
officer_remarks, officer_sign, status, consent_given, consent_date,
signature, service_time_minutes, audit_history
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(["error" => "Prepare failed: " . $conn->error]);
    exit;
}

// ------------------------
// Step 4: Bind params (types corrected)
// ------------------------
$stmt->bind_param(
    "ssssssisssssssssssssiiss",
    $name, $id_no, $phone_number, $email, $gender, $birth_year, $age_category,
    $hq_region, $department, $reason_for_visit, $visit_date, $time_in, $time_out,
    $adequacy_rating, $ease_rating, $speed_rating, $customer_comments,
    $officer_remarks, $officer_sign, $status, $consent_given, $consent_date,
    $signature, $service_time, $audit_history
);

// ------------------------
// Step 5: Execute
// ------------------------
if ($stmt->execute()) {
    echo json_encode(["success" => true, "insert_id" => $conn->insert_id]);
} else {
    http_response_code(500);
    echo json_encode(["error" => $stmt->error]);
}

// ------------------------
// Step 6: Cleanup
// ------------------------
$stmt->close();
$conn->close();
?>

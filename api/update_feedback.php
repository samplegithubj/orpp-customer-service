<?php
header("Content-Type: application/json");
include 'db_config.php';

$data = json_decode(file_get_contents("php://input"), true);

$id = intval($data['id'] ?? 0);
$officer_remarks = $conn->real_escape_string($data['officer_remarks'] ?? '');
$officer_sign = $conn->real_escape_string($data['officer_sign'] ?? '');
$status = $conn->real_escape_string($data['status'] ?? 'Reviewed');

if ($id > 0) {
    $sql = "UPDATE customer_entries
    SET officer_remarks='$officer_remarks', officer_sign='$officer_sign', status='$status', updated_at=NOW()
    WHERE id=$id";
    if ($conn->query($sql)) {
        echo json_encode(["success" => true, "message" => "Entry updated successfully"]);
    } else {
        echo json_encode(["success" => false, "message" => "Database error: " . $conn->error]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Invalid ID"]);
}

$conn->close();
?>

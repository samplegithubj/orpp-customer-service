<?php
session_start();
header("Content-Type: application/json");
include 'db_config.php';

$data = json_decode(file_get_contents("php://input"), true);

$username = $conn->real_escape_string($data['username'] ?? '');
$password = $data['password'] ?? '';

$sql = "SELECT * FROM admin_users WHERE username='$username' LIMIT 1";
$result = $conn->query($sql);

if ($result && $result->num_rows > 0) {
    $user = $result->fetch_assoc();
    if (hash('sha256', $password) === $user['password_hash']) {
        $_SESSION['admin_user'] = $user['username'];
        echo json_encode(["success" => true, "role" => $user['role'], "name" => $user['full_name']]);
    } else {
        echo json_encode(["success" => false, "message" => "Invalid password"]);
    }
} else {
    echo json_encode(["success" => false, "message" => "User not found"]);
}
?>

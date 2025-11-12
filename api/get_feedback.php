<?php
header("Content-Type: application/json");
include 'db_config.php';

$result = $conn->query("SELECT * FROM customer_entries ORDER BY visit_date DESC");
$entries = [];

while ($row = $result->fetch_assoc()) {
    $entries[] = $row;
}

echo json_encode($entries);
$conn->close();
?>

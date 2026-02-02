<?php
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php-error.log');
header('Content-Type: application/json; charset=utf-8');

// CORS headers
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

// Handle OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

$servername = "localhost";
$username = "root";
$password = "";
$dbname = "store_print_shop";

$conn = new mysqli($servername, $username, $password, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["message" => "Database connection failed"]);
    exit();
}
$conn->set_charset("utf8mb4");

$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'GET':
        handleGetRequest($conn);
        break;
    case 'POST':
        handlePostRequest($conn);
        break;
    case 'PUT':
        handlePutRequest($conn);
        break;
    case 'DELETE':
        handleDeleteRequest($conn);
        break;
    default:
        http_response_code(405);
        echo json_encode(["message" => "Method not allowed."]);
        break;
}
$conn->close();

// ----------------- handleGetRequest -----------------
function handleGetRequest($conn)
{
    $sql = "SELECT
                s.StoreID, s.StoreName, s.OpeningDays, s.OpeningHours, s.ClosingHours, s.LocationHint,
                s.PhoneNumber, s.MoreContact, s.Service,
                a.AddressID, a.HouseNumber, a.Subdistrict, a.District, a.Province, a.PostalCode
            FROM store s
            LEFT JOIN storeaddress a ON s.StoreID = a.StoreID
            ORDER BY s.StoreID DESC";

    $result = $conn->query($sql);
    if (!$result) { echo json_encode(["error" => $conn->error]); exit; }

    $stores = [];
    while ($row = $result->fetch_assoc()) {
        $services = isset($row['Service']) && $row['Service'] ? array_map('trim', explode(',', $row['Service'])) : [];
        $store = [
            'id' => (int)$row['StoreID'],
            'name' => $row['StoreName'],
            'openingDays' => $row['OpeningDays'],
            'openTime' => $row['OpeningHours'],
            'closeTime' => $row['ClosingHours'],
            'area' => $row['LocationHint'],
            'phone' => $row['PhoneNumber'],
            'contactMore' => $row['MoreContact'],
            'services' => $services,
            'addressDetail' => $row['AddressID'] ? [
                'addressId' => (int)$row['AddressID'],
                'houseNumber' => $row['HouseNumber'],
                'subDistrict' => $row['Subdistrict'],
                'district' => $row['District'],
                'province' => $row['Province'],
                'postalCode' => $row['PostalCode'],
            ] : null
        ];
        $stores[] = $store;
    }
    echo json_encode($stores, JSON_UNESCAPED_UNICODE);
}

// ----------------- handlePostRequest -----------------
function handlePostRequest($conn)
{
    $data = json_decode(file_get_contents("php://input"), true);

    $StoreName = $conn->real_escape_string($data['name']);
    $OpeningDays = $conn->real_escape_string($data['openingDays'] ?? '');
    $OpeningHours = $conn->real_escape_string($data['openTime']);
    $ClosingHours = $conn->real_escape_string($data['closeTime']);
    $LocationHint = $conn->real_escape_string($data['area'] ?? '');
    $PhoneNumber = $conn->real_escape_string($data['phone'] ?? '');
    $MoreContact = $conn->real_escape_string($data['contactMore'] ?? '');
    $Service = $conn->real_escape_string(implode(',', $data['services'] ?? []));

    $HouseNumber = $conn->real_escape_string($data['addressDetail']['houseNumber'] ?? '');
    $Subdistrict = $conn->real_escape_string($data['addressDetail']['subDistrict'] ?? '');
    $District = $conn->real_escape_string($data['addressDetail']['district'] ?? '');
    $Province = $conn->real_escape_string($data['addressDetail']['province'] ?? '');
    $PostalCode = $conn->real_escape_string($data['addressDetail']['postalCode'] ?? '');

    $conn->begin_transaction();
    try {
        $sql_store = "INSERT INTO store (StoreName, OpeningDays, OpeningHours, ClosingHours, LocationHint, PhoneNumber, MoreContact, Service)
                      VALUES ('$StoreName', '$OpeningDays', '$OpeningHours', '$ClosingHours', '$LocationHint', '$PhoneNumber', '$MoreContact', '$Service')";
        if (!$conn->query($sql_store)) throw new Exception("Error inserting store");
        $new_store_id = $conn->insert_id;

        if ($HouseNumber || $Subdistrict || $District || $Province || $PostalCode) {
            $sql_address = "INSERT INTO storeaddress (StoreID, HouseNumber, Subdistrict, District, Province, PostalCode)
                            VALUES ($new_store_id, '$HouseNumber', '$Subdistrict', '$District', '$Province', '$PostalCode')";
            if (!$conn->query($sql_address)) throw new Exception("Error inserting address");
        }

        $conn->commit();
        http_response_code(201);
        echo json_encode(["message" => "Store added", "id" => $new_store_id]);
    } catch (Exception $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Transaction failed"]);
    }
}

// ----------------- handlePutRequest -----------------
function handlePutRequest($conn)
{
    $data = json_decode(file_get_contents("php://input"), true);
    $StoreID = (int)$data['id'];

    $StoreName = $conn->real_escape_string($data['name']);
    $OpeningDays = $conn->real_escape_string($data['openingDays'] ?? '');
    $OpeningHours = $conn->real_escape_string($data['openTime']);
    $ClosingHours = $conn->real_escape_string($data['closeTime']);
    $LocationHint = $conn->real_escape_string($data['area'] ?? '');
    $PhoneNumber = $conn->real_escape_string($data['phone'] ?? '');
    $MoreContact = $conn->real_escape_string($data['contactMore'] ?? '');
    $Service = $conn->real_escape_string(implode(',', $data['services'] ?? []));

    $HouseNumber = $conn->real_escape_string($data['addressDetail']['houseNumber'] ?? '');
    $Subdistrict = $conn->real_escape_string($data['addressDetail']['subDistrict'] ?? '');
    $District = $conn->real_escape_string($data['addressDetail']['district'] ?? '');
    $Province = $conn->real_escape_string($data['addressDetail']['province'] ?? '');
    $PostalCode = $conn->real_escape_string($data['addressDetail']['postalCode'] ?? '');

    $AddressID = (int)($data['addressDetail']['addressId'] ?? 0);

    $conn->begin_transaction();
    try {
        $sql_store = "UPDATE store SET
                        StoreName='$StoreName',
                        OpeningDays='$OpeningDays',
                        OpeningHours='$OpeningHours',
                        ClosingHours='$ClosingHours',
                        LocationHint='$LocationHint',
                        PhoneNumber='$PhoneNumber',
                        MoreContact='$MoreContact',
                        Service='$Service'
                      WHERE StoreID=$StoreID";
        if (!$conn->query($sql_store)) throw new Exception("Error updating store");

        if ($AddressID > 0) {
            $sql_address = "UPDATE storeaddress SET
                            HouseNumber='$HouseNumber',
                            Subdistrict='$Subdistrict',
                            District='$District',
                            Province='$Province',
                            PostalCode='$PostalCode'
                          WHERE AddressID=$AddressID AND StoreID=$StoreID";
            if (!$conn->query($sql_address)) throw new Exception("Error updating address");
        } else if ($HouseNumber || $Subdistrict || $District || $Province || $PostalCode) {
            $sql_address_insert = "INSERT INTO storeaddress (StoreID, HouseNumber, Subdistrict, District, Province, PostalCode)
                                   VALUES ($StoreID, '$HouseNumber', '$Subdistrict', '$District', '$Province', '$PostalCode')";
            if (!$conn->query($sql_address_insert)) throw new Exception("Error inserting new address");
        }

        $conn->commit();
        echo json_encode(["message" => "Store updated"]);
    } catch (Exception $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Transaction failed"]);
    }
}

// ----------------- handleDeleteRequest -----------------
function handleDeleteRequest($conn)
{
    $StoreID = (int)($_GET['id'] ?? 0);
    if ($StoreID <= 0) {
        http_response_code(400);
        echo json_encode(["message" => "Invalid Store ID"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $sql_address = "DELETE FROM storeaddress WHERE StoreID=$StoreID";
        if (!$conn->query($sql_address)) throw new Exception("Error deleting address");

        $sql_store = "DELETE FROM store WHERE StoreID=$StoreID";
        if (!$conn->query($sql_store)) throw new Exception("Error deleting store");

        $conn->commit();
        echo json_encode(["message" => "Store deleted"]);
    } catch (Exception $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Transaction failed"]);
    }
}

<?php
declare(strict_types=1);

// PHP replacement for the previous Express backend.
// Start with: php -S localhost:5000 router.php

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function jsonResponse(mixed $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

function requestBody(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }

    $body = json_decode($raw, true);
    return is_array($body) ? $body : [];
}

function requiredString(array $body, string $key): string
{
    return trim((string)($body[$key] ?? ''));
}

function db(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }

    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'ebike_db';
    $user = getenv('DB_USER') ?: 'root';
    $password = getenv('DB_PASSWORD') ?: '';

    $connection = new PDO(
        "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
        $user,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    return $connection;
}

function databaseError(string $message): never
{
    error_log($message);
    jsonResponse(['error' => $message], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rtrim($path, '/') ?: '/';

if ($path === '/' && $method === 'GET') {
    header('Content-Type: text/plain; charset=utf-8');
    echo 'EBIKE Reservation System PHP Backend is running!';
    exit;
}

try {
    if ($path === '/api/health' && $method === 'GET') {
        db()->query('SELECT 1');
        jsonResponse(['status' => 'success', 'message' => 'Backend and MySQL are connected!']);
    }

    if ($path === '/api/vehicles' && $method === 'GET') {
        jsonResponse(db()->query('SELECT * FROM vehicles')->fetchAll());
    }

    if ($path === '/api/auth/register' && $method === 'POST') {
        $body = requestBody();
        $name = requiredString($body, 'name');
        $email = strtolower(requiredString($body, 'email'));
        $password = (string)($body['password'] ?? '');

        if ($name === '' || $email === '' || $password === '') {
            jsonResponse(['error' => 'Name, email, and password are required.'], 400);
        }

        $pdo = db();
        $check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $check->execute([$email]);
        if ($check->fetch()) {
            jsonResponse(['error' => 'An account with this email already exists.'], 400);
        }

        $insert = $pdo->prepare('INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)');
        $insert->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $id = (int)$pdo->lastInsertId();

        jsonResponse([
            'message' => 'Account created successfully',
            'user' => ['id' => $id, 'name' => $name, 'email' => $email],
        ], 201);
    }

    if ($path === '/api/auth/login' && $method === 'POST') {
        $body = requestBody();
        $email = strtolower(requiredString($body, 'email'));
        $password = (string)($body['password'] ?? '');

        if ($email === '' || $password === '') {
            jsonResponse(['error' => 'Email and password are required.'], 400);
        }

        $query = db()->prepare('SELECT * FROM users WHERE email = ?');
        $query->execute([$email]);
        $user = $query->fetch();

        if (!$user || !password_verify($password, (string)$user['password'])) {
            jsonResponse(['error' => 'Invalid email or password.'], 401);
        }

        jsonResponse([
            'message' => 'Login successful',
            'user' => ['id' => (int)$user['id'], 'name' => $user['fullname'], 'email' => $user['email']],
        ]);
    }

    if ($path === '/api/reservations' && $method === 'POST') {
        $body = requestBody();
        $pickup = trim((string)($body['pickupLocation'] ?? $body['pickup'] ?? ''));
        $destination = requiredString($body, 'destination');
        $date = (string)($body['reservationDate'] ?? $body['date'] ?? '');
        $time = (string)($body['reservationTime'] ?? $body['time'] ?? '');
        $vehicleId = filter_var($body['vehicleId'] ?? null, FILTER_VALIDATE_INT);
        $userId = filter_var($body['userId'] ?? null, FILTER_VALIDATE_INT);
        $passengers = filter_var($body['passengers'] ?? 1, FILTER_VALIDATE_INT);
        $durationHours = filter_var($body['durationHours'] ?? null, FILTER_VALIDATE_INT);

        if ($pickup === '' || $destination === '' || $date === '' || $time === '') {
            jsonResponse(['error' => 'Pickup, destination, date, and time are required.'], 400);
        }
        if ($vehicleId === false || $vehicleId <= 0) {
            jsonResponse(['error' => 'A valid vehicle is required.'], 400);
        }
        if ($userId === false || $userId <= 0) {
            jsonResponse(['error' => 'Please sign in with a valid account.'], 400);
        }
        if ($passengers === false || $passengers < 1) {
            jsonResponse(['error' => 'Passenger count is invalid.'], 400);
        }
        if ($durationHours === false || $durationHours < 1 || $durationHours > 12) {
            jsonResponse(['error' => 'Rental duration must be between 1 and 12 hours.'], 400);
        }

        $start = DateTime::createFromFormat('!Y-m-d H:i', "{$date} {$time}");
        $errors = DateTime::getLastErrors();
        if (!$start || ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0))) {
            jsonResponse(['error' => 'Reservation date or time is invalid.'], 400);
        }
        $end = clone $start;
        $end->modify("+{$durationHours} hours");
        $startSql = $start->format('Y-m-d H:i:s');
        $endSql = $end->format('Y-m-d H:i:s');

        $pdo = db();
        $vehicleQuery = $pdo->prepare('SELECT id, vehicle_name, price_per_hour FROM vehicles WHERE id = ?');
        $vehicleQuery->execute([$vehicleId]);
        $vehicle = $vehicleQuery->fetch();
        if (!$vehicle) {
            jsonResponse(['error' => 'Selected vehicle was not found.'], 404);
        }

        $hourlyRate = (float)$vehicle['price_per_hour'];
        if ($hourlyRate <= 0) {
            jsonResponse(['error' => 'Selected vehicle has an invalid hourly rate.'], 500);
        }
        $totalPrice = $hourlyRate * $durationHours;

        $insert = $pdo->prepare(
            "INSERT INTO reservations
            (user_id, vehicle_id, pickup_location, destination, passengers,
            start_datetime, end_datetime, total_price, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')"
        );
        $insert->execute([$userId, $vehicleId, $pickup, $destination, $passengers, $startSql, $endSql, $totalPrice]);
        $id = (int)$pdo->lastInsertId();

        jsonResponse([
            'message' => 'Reservation saved successfully.',
            'bookingId' => $id,
            'reservation' => [
                'id' => $id, 'userId' => $userId, 'vehicleId' => $vehicleId,
                'vehicleName' => $vehicle['vehicle_name'], 'pickup' => $pickup,
                'destination' => $destination, 'passengers' => $passengers,
                'startDatetime' => $startSql, 'endDatetime' => $endSql,
                'durationHours' => $durationHours, 'totalPrice' => $totalPrice, 'status' => 'confirmed',
            ],
        ], 201);
    }

    if ($path === '/api/reservations' && $method === 'GET') {
        $sql = 'SELECT r.*, v.vehicle_name FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id ORDER BY r.created_at DESC';
        jsonResponse(db()->query($sql)->fetchAll());
    }

    if (preg_match('#^/api/reservations/user/(\d+)$#', $path, $matches) && $method === 'GET') {
        $userId = (int)$matches[1];
        if ($userId <= 0) {
            jsonResponse(['error' => 'Invalid user ID.'], 400);
        }
        $query = db()->prepare('SELECT r.*, v.vehicle_name FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id WHERE r.user_id = ? ORDER BY r.created_at DESC');
        $query->execute([$userId]);
        jsonResponse($query->fetchAll());
    }

    if (preg_match('#^/api/reservations/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $reservationId = (int)$matches[1];
        if ($reservationId <= 0) {
            jsonResponse(['error' => 'Invalid reservation ID.'], 400);
        }
        $query = db()->prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?");
        $query->execute([$reservationId]);
        if ($query->rowCount() === 0) {
            jsonResponse(['error' => 'Reservation not found.'], 404);
        }
        jsonResponse(['message' => 'Reservation cancelled successfully.']);
    }
} catch (PDOException $exception) {
    databaseError('Database error. Check your MySQL connection and table names.');
} catch (Throwable $exception) {
    error_log((string)$exception);
    jsonResponse(['error' => 'Internal server error.'], 500);
}

jsonResponse(['error' => 'Route not found.'], 404);

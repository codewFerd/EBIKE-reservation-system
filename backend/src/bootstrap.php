<?php
declare(strict_types=1);

function loadDotEnv(): void
{
    $file = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
    if (!is_readable($file)) {
        return;
    }

    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);
        if ($key === '' || getenv($key) !== false) {
            continue;
        }
        if (strlen($value) >= 2 && (($value[0] === '"' && $value[-1] === '"') || ($value[0] === "'" && $value[-1] === "'"))) {
            $value = substr($value, 1, -1);
        }
        putenv("{$key}={$value}");
    }
}

loadDotEnv();

function respond(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function db(): PDO {
    static $pdo;
    if (!$pdo) {
        $host = getenv('DB_HOST') ?: '127.0.0.1'; $port = getenv('DB_PORT') ?: '3306';
        $name = getenv('DB_NAME') ?: 'ebike_db'; $user = getenv('DB_USER') ?: 'root'; $pass = getenv('DB_PASSWORD') ?: '';
        $pdo = new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", $user, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
    }
    return $pdo;
}
function body(): array { $v = json_decode(file_get_contents('php://input') ?: '', true); if (!is_array($v) && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') respond(['error'=>'Invalid JSON request body.'],400); return is_array($v) ? $v : []; }
function tokenSecret(): string
{
    $secret = getenv('AUTH_SECRET') ?: '';
    if ($secret === '') {
        throw new RuntimeException('AUTH_SECRET is not configured.');
    }
    return $secret;
}
function makeToken(array $u): string { $p=rtrim(strtr(base64_encode(json_encode(['sub'=>(int)$u['id'],'role'=>$u['role'],'name'=>$u['name'],'email'=>$u['email'],'exp'=>time()+604800])),'+/','-_'),'='); return $p.'.'.rtrim(strtr(base64_encode(hash_hmac('sha256',$p,tokenSecret(),true)),'+/','-_'),'='); }
function auth(): array { $h=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??''; if($h===''&&function_exists('getallheaders')){$headers=getallheaders();$h=$headers['Authorization']??$headers['authorization']??'';} if(!preg_match('/^Bearer\s+([^.]+)\.([A-Za-z0-9_-]+)$/i',$h,$m)) respond(['error'=>'Authentication required.'],401); $expect=rtrim(strtr(base64_encode(hash_hmac('sha256',$m[1],tokenSecret(),true)),'+/','-_'),'='); if(!hash_equals($expect,$m[2])) respond(['error'=>'Authentication required.'],401); $raw=base64_decode(strtr($m[1],'-_','+/')); $u=json_decode($raw?:'',true); if(!is_array($u)||($u['exp']??0)<time()) respond(['error'=>'Authentication required.'],401); return ['id'=>(int)$u['sub'],'role'=>$u['role'],'name'=>$u['name'],'email'=>$u['email']]; }
function requireRole(array $u,string $role): void { if($u['role']!==$role) respond(['error'=>$role==='admin'?'Administrator access required.':'Driver access required.'],403); }
function clean(mixed $v,int $max=255): string { return mb_substr(trim((string)$v),0,$max); }
function intValue(mixed $v): ?int { if (filter_var($v, FILTER_VALIDATE_INT) === false) return null; return (int)$v; }
function driverForUser(int $userId, ?PDO $pdo = null): ?array { $pdo ??= db(); $q=$pdo->prepare('SELECT d.*,u.fullname,u.email,v.id AS vehicle_id,v.vehicle_name,v.vehicle_type,v.price_per_hour,v.status AS vehicle_status FROM drivers d JOIN users u ON u.id=d.user_id LEFT JOIN vehicles v ON v.driver_id=d.id WHERE d.user_id=?');$q->execute([$userId]);$r=$q->fetch();return $r?:null; }
function lockDriver(PDO $pdo,int $driverId): ?array { $q=$pdo->prepare('SELECT d.*,u.fullname,u.email,v.id AS vehicle_id FROM drivers d JOIN users u ON u.id=d.user_id LEFT JOIN vehicles v ON v.driver_id=d.id WHERE d.id=? FOR UPDATE');$q->execute([$driverId]);$r=$q->fetch();return $r?:null; }
function driverConflict(PDO $pdo,int $driverId,string $start,string $end,int $exclude=0): bool { $q=$pdo->prepare("SELECT id FROM reservations WHERE driver_id=? AND id<>? AND status IN ('requested','accepted','arriving','in_progress') AND start_datetime < ? AND end_datetime > ? LIMIT 1");$q->execute([$driverId,$exclude,$end,$start]);return (bool)$q->fetch(); }
function releaseDriver(PDO $pdo,?int $driverId): void { if(!$driverId)return;$d=lockDriver($pdo,$driverId);if(!$d)return;$next=((int)$d['is_online']===1&&$d['verification_status']==='approved')?'available':'offline';$pdo->prepare('UPDATE drivers SET availability_status=? WHERE id=?')->execute([$next,$driverId]); }
function driverPayload(array $r): array { return ['id'=>(int)($r['driver_id']??$r['id']),'userId'=>(int)$r['user_id'],'name'=>$r['fullname']??$r['name']??'','email'=>$r['email']??'','phone'=>$r['phone']??'','licenseNumber'=>$r['license_number']??'','verificationStatus'=>$r['verification_status']??null,'availabilityStatus'=>$r['availability_status']??null,'isOnline'=>(bool)($r['is_online']??false),'profileBio'=>$r['profile_bio']??'','ratingAvg'=>(float)($r['rating_avg']??0),'totalRides'=>(int)($r['total_rides']??0),'vehicle'=>!empty($r['vehicle_id'])?['id'=>(int)$r['vehicle_id'],'name'=>$r['vehicle_name'],'type'=>$r['vehicle_type'],'rate'=>(float)$r['price_per_hour'],'status'=>$r['vehicle_status']??null]:null]; }
function reservationPayload(array $r): array { $r['id']=(int)$r['id'];$r['user_id']=(int)$r['user_id'];$r['vehicle_id']=(int)$r['vehicle_id'];$r['driver_id']=$r['driver_id']?(int)$r['driver_id']:null;$r['total_price']=(float)$r['total_price'];$r['payment_amount']=(float)($r['payment_amount']??0);$r['driver']=$r['driver_id']?['id'=>(int)$r['driver_id'],'name'=>$r['driver_name'],'phone'=>$r['driver_phone'],'ratingAvg'=>(float)($r['rating_avg']??0),'verificationStatus'=>$r['verification_status']]:null;$r['vehicle']=['id'=>(int)$r['vehicle_id'],'name'=>$r['vehicle_name'],'type'=>$r['vehicle_type'],'rate'=>(float)$r['price_per_hour']];$r['rating']=$r['rating']?['rating'=>(int)$r['rating'],'feedback'=>$r['rating_feedback']??'']:null;return $r; }
function rideSql(string $where=''): string { return "SELECT r.*,v.vehicle_name,v.vehicle_type,v.price_per_hour,u.fullname,u.email,d.id AS driver_id,d.phone AS driver_phone,d.license_number,d.verification_status,d.availability_status,d.is_online,d.rating_avg,d.total_rides,du.fullname AS driver_name,p.amount AS payment_amount,p.payment_method,p.payment_status,p.payment_date,rr.rating,rr.feedback AS rating_feedback FROM reservations r JOIN vehicles v ON v.id=r.vehicle_id JOIN users u ON u.id=r.user_id LEFT JOIN drivers d ON d.id=r.driver_id LEFT JOIN users du ON du.id=d.user_id LEFT JOIN payments p ON p.reservation_id=r.id LEFT JOIN ride_ratings rr ON rr.reservation_id=r.id {$where}"; }

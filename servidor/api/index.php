<?php
// PetCare: API del MVP. Todos los datos privados se filtran por sesión.
declare(strict_types=1);
ini_set('display_errors','0');
date_default_timezone_set('America/Bogota');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function responder(mixed $datos, int $estado=200): never {
    http_response_code($estado);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function errorApi(string $mensaje, int $estado=400): never { responder(['error'=>$mensaje],$estado); }
function consultar(PDO $db,string $sql,array $valores=[]): PDOStatement {
    $q=$db->prepare($sql); $q->execute($valores); return $q;
}
function texto(array $d,string $campo,int $max,int $min=0): string {
    $v=$d[$campo]??'';
    if(!is_string($v)) errorApi('Datos incorrectos.');
    $v=trim($v); $n=mb_strlen($v,'UTF-8');
    if($n<$min || $n>$max) errorApi('Revisa el campo '.$campo.'.');
    return $v;
}
function entero(mixed $valor,int $min=1,int $max=2147483647): int {
    $v=filter_var($valor,FILTER_VALIDATE_INT,['options'=>['min_range'=>$min,'max_range'=>$max]]);
    if($v===false) errorApi('Selecciona un valor válido.'); return $v;
}
function usuarioPublico(array $u): array {return ['id'=>(int)$u['id'],'name'=>$u['name'],'email'=>$u['email']];}
function iniciarSesion(array $u): never {
    session_regenerate_id(true); $_SESSION=['user'=>usuarioPublico($u)]; responder(['user'=>$_SESSION['user']]);
}
function horarios(PDO $db,int $servicio,string $dia): array {
    $fecha=DateTimeImmutable::createFromFormat('!Y-m-d',$dia);
    $hoy=new DateTimeImmutable('today');
    if(!$fecha || $fecha->format('Y-m-d')!==$dia || $fecha<$hoy || $fecha>$hoy->modify('+90 days')) errorApi('Selecciona una fecha dentro de los próximos 90 días.');
    $s=consultar($db,'SELECT hours FROM services WHERE id=?',[$servicio])->fetch();
    if(!$s) errorApi('Servicio no encontrado.',404);
    if($s['hours']==='24 horas') {$inicio=0;$fin=24;}
    elseif(preg_match('/^(\d{2}):00[–-](\d{2}):00$/u',$s['hours'],$m)) {$inicio=(int)$m[1];$fin=(int)$m[2];}
    else return [];
    $ocupados=consultar($db,'SELECT TIME_FORMAT(slot,\'%H:%i\') FROM bookings WHERE service_id=? AND day=?',[$servicio,$dia])->fetchAll(PDO::FETCH_COLUMN);
    $disponibles=[]; $ahora=new DateTimeImmutable();
    for($i=$inicio;$i<$fin;$i++) {
        $hora=sprintf('%02d:00',$i);
        if(!in_array($hora,$ocupados,true) && $fecha->setTime($i,0)>$ahora) $disponibles[]=$hora;
    }
    return $disponibles;
}
try {
    $ruta=$_GET['route']??'health'; $metodo=$_SERVER['REQUEST_METHOD']??'GET';
    if(!is_string($ruta)||!in_array($metodo,['GET','POST'],true)) errorApi('Solicitud no permitida.',405);
    // La configuración real vive fuera de public_html y no se publica en GitHub.
    $archivo=dirname(__DIR__,2).'/petcare-config.php';
    if(!is_file($archivo)) errorApi('Configuración de base de datos pendiente.',503);
    $cfg=require $archivo;
    $db=new PDO('mysql:host='.$cfg['host'].';port=3306;dbname='.$cfg['database'].';charset=utf8mb4',$cfg['user'],$cfg['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES=>false, PDO::ATTR_STRINGIFY_FETCHES=>false]);
    if($ruta==='health' && $metodo==='GET') {
        responder(['ok'=>true,'database'=>'connected','services'=>(int)$db->query('SELECT COUNT(*) FROM services')->fetchColumn(),'products'=>(int)$db->query('SELECT COUNT(*) FROM products')->fetchColumn()]);
    }
    // Cookies seguras, para el sitio público HTTPS.
    ini_set('session.use_strict_mode','1'); ini_set('session.use_only_cookies','1');
    session_name('petcare_session'); session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']); session_start();
    $d=[];
    if($metodo==='POST') {
        $origen=$_SERVER['HTTP_ORIGIN']??'';
        if($origen!==''&&!in_array($origen,['https://mipetcare.online','https://www.mipetcare.online'],true)) errorApi('Origen no permitido.',403);
        if(!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json')) errorApi('Formato incorrecto.',415);
        $raw=file_get_contents('php://input',false,null,0,32769);
        if($raw===false||strlen($raw)>32768) errorApi('Solicitud demasiado grande.',413);
        $d=json_decode($raw,true); if(!is_array($d)||array_is_list($d)&&$d!==[]) errorApi('Datos incorrectos.');
    }
    if($ruta==='register'&&$metodo==='POST') {
        $nombre=texto($d,'name',100,2); $email=strtolower(texto($d,'email',150,3)); $telefono=texto($d,'phone',25,7);
        $pw=$d['password']??'';
        if(!filter_var($email,FILTER_VALIDATE_EMAIL)||!preg_match('/^[+\d ()-]{7,25}$/D',$telefono)||strlen(preg_replace('/\D/','',$telefono))<7||!is_string($pw)||strlen($pw)<8||strlen($pw)>72||str_contains($pw,"\0")) errorApi('Revisa correo, teléfono y contraseña (8 a 72 bytes).');
        consultar($db,'INSERT INTO users(name,email,phone,password) VALUES(?,?,?,?)',[$nombre,$email,$telefono,password_hash($pw,PASSWORD_DEFAULT)]);
        iniciarSesion(['id'=>$db->lastInsertId(),'name'=>$nombre,'email'=>$email]);
    }
    if($ruta==='login'&&$metodo==='POST') {
        $email=strtolower(texto($d,'email',150,1)); $pw=$d['password']??'';
        $u=consultar($db,'SELECT id,name,email,password FROM users WHERE email=?',[$email])->fetch();
        if(!$u||!is_string($pw)||strlen($pw)>72||!password_verify($pw,$u['password'])) errorApi('Correo o contraseña incorrectos.',401);
        iniciarSesion($u);
    }
    if($ruta==='logout'&&$metodo==='POST') {$_SESSION=[];session_destroy();setcookie(session_name(),'', ['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);responder(['ok'=>true]);}
    $u=$_SESSION['user']??null;
    if($ruta==='me'&&$metodo==='GET') responder(['user'=>$u]);
    if(!$u) errorApi('Inicia sesión para continuar.',401);
    $uid=$u['id'];
    if($ruta==='pets'&&$metodo==='GET') responder(consultar($db,'SELECT * FROM pets WHERE user_id=? ORDER BY id DESC',[$uid])->fetchAll());
    if($ruta==='pets'&&$metodo==='POST') {
        $nombre=texto($d,'name',80,1);$especie=texto($d,'species',30,1);$raza=texto($d,'breed',80);$edad=entero($d['age']??null,0,100);$notas=texto($d,'notes',500);
        if(!in_array($especie,['Perro','Gato','Otro'],true)) errorApi('Selecciona una especie válida.');
        $v=[$nombre,$especie,$raza,$edad,$notas];
        if(!empty($d['id'])) {
            $id=entero($d['id']);
            if(!consultar($db,'SELECT id FROM pets WHERE id=? AND user_id=?',[$id,$uid])->fetch()) errorApi('Mascota no encontrada.',404);
            consultar($db,'UPDATE pets SET name=?,species=?,breed=?,age=?,notes=? WHERE id=? AND user_id=?',[...$v,$id,$uid]);
        }else {consultar($db,'INSERT INTO pets(name,species,breed,age,notes,user_id) VALUES(?,?,?,?,?,?)',[...$v,$uid]);$id=(int)$db->lastInsertId();}
        responder(['id'=>$id],201);
    }
    if($ruta==='services'&&$metodo==='GET') responder($db->query('SELECT * FROM services ORDER BY id')->fetchAll());
    if($ruta==='products'&&$metodo==='GET') responder($db->query('SELECT * FROM products ORDER BY id')->fetchAll());
    if($ruta==='slots'&&$metodo==='GET') responder(horarios($db,entero($_GET['service']??null),texto($_GET,'day',10,10)));
    if($ruta==='bookings'&&$metodo==='GET') responder(consultar($db,"SELECT b.id,b.day,TIME_FORMAT(b.slot,'%H:%i') AS slot,b.status,s.name AS service,s.title,s.price,p.name AS pet FROM bookings b JOIN services s ON s.id=b.service_id JOIN pets p ON p.id=b.pet_id WHERE b.user_id=? ORDER BY b.day,b.slot",[$uid])->fetchAll());
    if($ruta==='bookings'&&$metodo==='POST') {
        $servicio=entero($d['service_id']??null);$mascota=entero($d['pet_id']??null);$dia=texto($d,'day',10,10);$hora=texto($d,'slot',5,5);
        if(!consultar($db,'SELECT id FROM pets WHERE id=? AND user_id=?',[$mascota,$uid])->fetch()) errorApi('Selecciona una mascota de tu cuenta.');
        if(!in_array($hora,horarios($db,$servicio,$dia),true)) errorApi('El horario no está disponible.',409);
        // El índice único de MySQL impide dos reservas simultáneas del mismo horario.
        consultar($db,'INSERT INTO bookings(user_id,pet_id,service_id,day,slot) VALUES(?,?,?,?,?)',[$uid,$mascota,$servicio,$dia,$hora]);responder(['id'=>(int)$db->lastInsertId()],201);
    }
    errorApi('Ruta no encontrada.',404);
} catch(PDOException $e) {
    if(($e->errorInfo[1]??null)===1062) errorApi('El correo ya existe o el horario está ocupado.',409);
    error_log('PetCare: error de base de datos ('.$e->getCode().')'); errorApi('No se pudo completar la operación con la base de datos.',503);
} catch(Throwable $e) {error_log('PetCare: error interno '.get_class($e));errorApi('Ocurrió un error interno.',500);}

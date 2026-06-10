<?php
// ============================================================
// conexion.php
// FRUVER ERP — Conexión PHP con Base de Datos
// Descripción: Demuestra cómo conectar PHP a PostgreSQL/MySQL
//              y cómo guardar/consultar peticiones de contacto.
// Motor DB:    PostgreSQL (compatible con Supabase via PDO)
// Autor:       Fruver ERP Team
// ============================================================

// ==========================================
// SECCIÓN 1: CONFIGURACIÓN DE LA CONEXIÓN
// Parámetros para conectarse a la base de datos
// ==========================================

/**
 * Datos de conexión a la base de datos PostgreSQL (Supabase)
 * IMPORTANTE: En producción, estos valores deben guardarse
 * en variables de entorno (.env), nunca en el código fuente.
 */

// Host del servidor de base de datos
define('DB_HOST', 'db.icihqaujkqdxfnspkviu.supabase.co');

// Puerto estándar de PostgreSQL
define('DB_PORT', '5432');

// Nombre de la base de datos en Supabase
define('DB_NAME', 'postgres');

// Usuario de la base de datos
define('DB_USER', 'postgres');

// Codificación de caracteres
define('DB_CHARSET', 'utf8');


// ==========================================
// SECCIÓN 2: FUNCIÓN DE CONEXIÓN PDO
// PDO = PHP Data Objects (forma estándar y segura de conectar BD)
// ==========================================

/**
 * Crea y retorna una conexión PDO a PostgreSQL
 *
 * @return PDO  Objeto de conexión activa
 * @throws PDOException Si la conexión falla
 *
 * Ejemplo de uso:
 *   $db = conectarDB();
 *   $stmt = $db->query("SELECT * FROM contact_requests");
 */
function conectarDB()
{
    // Cadena de conexión DSN (Data Source Name) para PostgreSQL
    $dsn = sprintf(
        "pgsql:host=%s;port=%s;dbname=%s",
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    // Opciones de configuración de PDO
    $opciones = [
        // Lanzar excepciones en caso de error (no silenciosos)
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,

        // Retornar resultados como arrays asociativos por defecto
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,

        // Deshabilitar emulación de prepared statements (más seguro)
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    try {
        // Crear la instancia PDO con los parámetros configurados
        $pdo = new PDO($dsn, DB_USER, 'TU_PASSWORD_DE_SUPABASE_AQUI', $opciones);
        return $pdo;

    } catch (PDOException $e) {
        // En producción: registrar el error en un log, no mostrarlo
        error_log("Error de conexión BD: " . $e->getMessage());
        throw new Exception("No se pudo conectar a la base de datos.");
    }
}


// ==========================================
// SECCIÓN 3: FUNCIÓN PARA INSERTAR PETICIÓN
// Guarda un formulario de contacto en la tabla contact_requests
// ==========================================

/**
 * Inserta una petición de contacto en la base de datos
 *
 * @param string $nombre          Nombre del solicitante
 * @param string $correo          Correo electrónico
 * @param string $telefono        Número de teléfono
 * @param string $peticion        Texto de la petición
 * @param string $fecha_solicitud Fecha en formato YYYY-MM-DD
 *
 * @return array ['success' => bool, 'id' => int|null, 'error' => string|null]
 *
 * Ejemplo de uso:
 *   $res = insertarPeticion('Juan', 'juan@mail.com', '3001234', 'Quiero info...', '2026-04-22');
 *   if ($res['success']) echo "Registrado con ID: " . $res['id'];
 */
function insertarPeticion($nombre, $correo, $telefono, $peticion, $fecha_solicitud)
{

    // ---- Validaciones básicas del lado del servidor ----

    // Todos los campos son obligatorios
    if (empty($nombre) || empty($correo) || empty($telefono) || empty($peticion) || empty($fecha_solicitud)) {
        return ['success' => false, 'error' => 'Todos los campos son obligatorios.'];
    }

    // Validar formato de correo con filtro nativo de PHP
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'error' => 'El correo electrónico no tiene un formato válido.'];
    }

    // Validar longitud mínima de la petición (20 caracteres)
    if (strlen(trim($peticion)) < 20) {
        return ['success' => false, 'error' => 'La petición debe tener al menos 20 caracteres.'];
    }

    try {
        // Obtener conexión a la base de datos
        $db = conectarDB();

        // ---- Prepared Statement (previene inyección SQL) ----
        // Se usan parámetros con nombre (:nombre, :correo, etc.)
        // en lugar de concatenar strings directamente.
        $sql = "
            INSERT INTO contact_requests
                (nombre, correo, telefono, peticion, fecha_solicitud)
            VALUES
                (:nombre, :correo, :telefono, :peticion, :fecha_solicitud)
            RETURNING id
        ";

        // Preparar la consulta
        $stmt = $db->prepare($sql);

        // Vincular cada parámetro con su valor (sanitizado automáticamente)
        $stmt->bindParam(':nombre', $nombre, PDO::PARAM_STR);
        $stmt->bindParam(':correo', $correo, PDO::PARAM_STR);
        $stmt->bindParam(':telefono', $telefono, PDO::PARAM_STR);
        $stmt->bindParam(':peticion', $peticion, PDO::PARAM_STR);
        $stmt->bindParam(':fecha_solicitud', $fecha_solicitud, PDO::PARAM_STR);

        // Ejecutar la consulta
        $stmt->execute();

        // Obtener el ID del registro insertado
        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        $idNuevo = $fila['id'] ?? null;

        return ['success' => true, 'id' => $idNuevo];

    } catch (Exception $e) {
        error_log("Error al insertar petición: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error interno del servidor.'];
    }
}


// ==========================================
// SECCIÓN 4: FUNCIÓN PARA LISTAR PETICIONES
// Consulta todos los registros de contact_requests
// ==========================================

/**
 * Obtiene todas las peticiones guardadas en la base de datos
 * ordenadas de la más reciente a la más antigua.
 *
 * @param string $estado  Filtrar por estado: 'pendiente'|'revisada'|'resuelta'|'todos'
 * @param int    $limite  Número máximo de registros a retornar
 *
 * @return array Lista de peticiones como arrays asociativos
 *
 * Ejemplo de uso:
 *   $peticiones = listarPeticiones('pendiente', 50);
 *   foreach ($peticiones as $p) { echo $p['nombre']; }
 */
function listarPeticiones($estado = 'todos', $limite = 100)
{
    try {
        $db = conectarDB();

        // Consulta base: todos los campos de la tabla
        $sql = "
            SELECT
                id,
                nombre,
                correo,
                telefono,
                peticion,
                fecha_solicitud,
                estado,
                created_at
            FROM contact_requests
        ";

        // Filtrar por estado si se especifica uno concreto
        if ($estado !== 'todos') {
            $sql .= " WHERE estado = :estado ";
        }

        // Ordenar por fecha descendente (más reciente primero)
        $sql .= " ORDER BY created_at DESC LIMIT :limite";

        $stmt = $db->prepare($sql);

        // Vincular parámetros según los filtros activos
        if ($estado !== 'todos') {
            $stmt->bindParam(':estado', $estado, PDO::PARAM_STR);
        }
        $stmt->bindParam(':limite', $limite, PDO::PARAM_INT);

        $stmt->execute();

        // Retornar todos los registros como array asociativo
        return $stmt->fetchAll(PDO::FETCH_ASSOC);

    } catch (Exception $e) {
        error_log("Error al listar peticiones: " . $e->getMessage());
        return [];
    }
}


// ==========================================
// SECCIÓN 5: PUNTO DE ENTRADA (API REST SIMPLE)
// Maneja peticiones HTTP GET y POST al archivo
// ==========================================

// Solo procesar si se llama directamente como endpoint HTTP
if (basename(__FILE__) === basename($_SERVER['SCRIPT_FILENAME'])) {

    // Configurar cabeceras HTTP para respuesta JSON y CORS
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');

    // Manejar pre-flight de CORS
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit();
    }

    // ---- Petición POST: insertar nuevo registro ----
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {

        // Leer el body JSON enviado por el formulario/JS
        $body = json_decode(file_get_contents('php://input'), true);

        // Extraer y sanear cada campo recibido
        $nombre = htmlspecialchars(trim($body['nombre'] ?? ''));
        $correo = htmlspecialchars(trim($body['correo'] ?? ''));
        $telefono = htmlspecialchars(trim($body['telefono'] ?? ''));
        $peticion = htmlspecialchars(trim($body['peticion'] ?? ''));
        $fecha_solicitud = htmlspecialchars(trim($body['fecha_solicitud'] ?? date('Y-m-d')));

        // Llamar a la función de inserción
        $resultado = insertarPeticion($nombre, $correo, $telefono, $peticion, $fecha_solicitud);

        // Retornar respuesta JSON con código HTTP apropiado
        http_response_code($resultado['success'] ? 201 : 400);
        echo json_encode($resultado);

        // ---- Petición GET: listar registros ----
    } elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {

        // Leer filtro de estado de los parámetros de URL (?estado=pendiente)
        $estado = $_GET['estado'] ?? 'todos';
        $limite = intval($_GET['limite'] ?? 100);

        // Obtener y retornar las peticiones en formato JSON
        $peticiones = listarPeticiones($estado, $limite);
        echo json_encode([
            'success' => true,
            'total' => count($peticiones),
            'data' => $peticiones
        ]);

    } else {
        // Método HTTP no soportado
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Método no permitido.']);
    }
}
?>
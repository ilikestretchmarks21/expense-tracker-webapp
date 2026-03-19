<?php
// ================================================
// Expense Tracker API
// Handles all CRUD operations via JSON
// ================================================

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

// -----------------------------------------------
// Route requests
// -----------------------------------------------
try {
    switch ($action) {

        // -- GET: fetch all categories --
        case 'get_categories':
            if ($method !== 'GET') methodNotAllowed();
            $pdo  = getDB();
            $stmt = $pdo->query("SELECT id, name FROM categories ORDER BY name");
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
            break;

        // -- GET: fetch all expenses (with category name) --
        case 'get_expenses':
            if ($method !== 'GET') methodNotAllowed();
            $pdo  = getDB();
            $stmt = $pdo->query("
                SELECT e.id, e.title, c.name AS category, e.amount,
                       e.expense_date, e.notes, e.created_at
                FROM expenses e
                JOIN categories c ON e.category_id = c.id
                ORDER BY e.expense_date DESC, e.id DESC
            ");
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
            break;

        // -- GET: fetch single expense by id --
        case 'get_expense':
            if ($method !== 'GET') methodNotAllowed();
            $id   = intval($_GET['id'] ?? 0);
            $pdo  = getDB();
            $stmt = $pdo->prepare("SELECT * FROM expenses WHERE id = ?");
            $stmt->execute([$id]);
            $row  = $stmt->fetch();
            if (!$row) { notFound(); }
            echo json_encode(['success' => true, 'data' => $row]);
            break;

        // -- GET: summary totals --
        case 'get_summary':
            if ($method !== 'GET') methodNotAllowed();
            $pdo = getDB();

            // Total all expenses
            $total = $pdo->query("SELECT COALESCE(SUM(amount),0) AS total FROM expenses")->fetch()['total'];

            // By category
            $cat = $pdo->query("
                SELECT c.name AS category, COALESCE(SUM(e.amount),0) AS total
                FROM categories c
                LEFT JOIN expenses e ON c.id = e.category_id
                GROUP BY c.id, c.name
                ORDER BY total DESC
            ")->fetchAll();

            // By month (current year)
            $byMonth = $pdo->query("
                SELECT DATE_FORMAT(expense_date,'%Y-%m') AS month,
                       SUM(amount) AS total
                FROM expenses
                WHERE YEAR(expense_date) = YEAR(CURDATE())
                GROUP BY month
                ORDER BY month
            ")->fetchAll();

            echo json_encode([
                'success'  => true,
                'total'    => $total,
                'by_category' => $cat,
                'by_month'    => $byMonth,
            ]);
            break;

        // -- POST: add new expense --
        case 'add_expense':
            if ($method !== 'POST') methodNotAllowed();
            $data = jsonBody();
            validateExpense($data);

            $pdo  = getDB();
            $stmt = $pdo->prepare("
                INSERT INTO expenses (title, category_id, amount, expense_date, notes)
                VALUES (?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                trim($data['title']),
                intval($data['category_id']),
                floatval($data['amount']),
                $data['expense_date'],
                isset($data['notes']) ? trim($data['notes']) : null,
            ]);
            echo json_encode(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Expense added successfully.']);
            break;

        // -- PUT: update existing expense --
        case 'update_expense':
            if ($method !== 'PUT') methodNotAllowed();
            $data = jsonBody();
            $id   = intval($data['id'] ?? 0);
            if (!$id) badRequest('Missing expense id.');
            validateExpense($data);

            $pdo  = getDB();
            $stmt = $pdo->prepare("
                UPDATE expenses
                SET title=?, category_id=?, amount=?, expense_date=?, notes=?
                WHERE id=?
            ");
            $stmt->execute([
                trim($data['title']),
                intval($data['category_id']),
                floatval($data['amount']),
                $data['expense_date'],
                isset($data['notes']) ? trim($data['notes']) : null,
                $id,
            ]);
            echo json_encode(['success' => true, 'message' => 'Expense updated successfully.']);
            break;

        // -- DELETE: remove expense --
        case 'delete_expense':
            if ($method !== 'DELETE') methodNotAllowed();
            $id   = intval($_GET['id'] ?? 0);
            if (!$id) badRequest('Missing expense id.');

            $pdo  = getDB();
            $stmt = $pdo->prepare("DELETE FROM expenses WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true, 'message' => 'Expense deleted successfully.']);
            break;

        default:
            http_response_code(404);
            echo json_encode(['error' => 'Unknown action.']);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

// -----------------------------------------------
// Helper functions
// -----------------------------------------------
function jsonBody(): array {
    $raw  = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data)) badRequest('Invalid JSON body.');
    return $data;
}

function validateExpense(array $d): void {
    if (empty($d['title']))        badRequest('Title is required.');
    if (empty($d['category_id']))  badRequest('Category is required.');
    if (!isset($d['amount']) || floatval($d['amount']) <= 0) badRequest('Amount must be greater than 0.');
    if (empty($d['expense_date'])) badRequest('Date is required.');
}

function badRequest(string $msg): void {
    http_response_code(400);
    echo json_encode(['error' => $msg]);
    exit;
}

function notFound(): void {
    http_response_code(404);
    echo json_encode(['error' => 'Record not found.']);
    exit;
}

function methodNotAllowed(): void {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}
<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function products(): array
{
    return [
        [
            'id' => 'beard-balm',
            'name' => 'Beard Conditioning Balm',
            'description' => 'A daily balm to keep your beard soft, tidy, and well-groomed.',
            'price' => 65,
            'image' => 'images/products/beard-balm.jpg',
            'tone' => 'balm',
        ],
        [
            'id' => 'matte-pomade',
            'name' => 'Classic Grease Pomade',
            'description' => 'A classic styling pomade for shaping and defining your everyday look.',
            'price' => 75,
            'image' => 'images/products/matte-pomade.jpg',
            'tone' => 'pomade',
        ],
        [
            'id' => 'shave-cream',
            'name' => 'Classic Shaving Set',
            'description' => 'Traditional shaving essentials for a close, comfortable shave.',
            'price' => 55,
            'image' => 'images/products/shave-cream.jpg',
            'tone' => 'shave',
        ],
        [
            'id' => 'wooden-beard-comb',
            'name' => 'Wooden Beard Comb',
            'description' => 'A pocket-sized comb for tidying and shaping your beard.',
            'price' => 35,
            'image' => 'images/products/wooden-beard-comb.jpg',
            'tone' => 'comb',
        ],
    ];
}

function deliveryFees(): array
{
    return [
        'Adum' => 15,
        'Santasi' => 25,
        'Airport Residential Area' => 30,
    ];
}

function database(): PDO
{
    $configuredDirectory = getenv('BARBER_SHOP_DATA_DIR');
    $documentRoot = (string) ($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__));
    $directory = $configuredDirectory !== false && $configuredDirectory !== ''
        ? $configuredDirectory
        : dirname(rtrim($documentRoot, DIRECTORY_SEPARATOR))
            . DIRECTORY_SEPARATOR
            . basename(dirname(__DIR__))
            . '-private';

    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Could not create the private data directory.');
    }

    $pdo = new PDO('sqlite:' . $directory . DIRECTORY_SEPARATOR . 'shop.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reference TEXT NOT NULL UNIQUE,
            customer_name TEXT NOT NULL CHECK (length(customer_name) BETWEEN 1 AND 100),
            phone TEXT NOT NULL CHECK (length(phone) BETWEEN 7 AND 20),
            branch TEXT NOT NULL,
            fulfillment_type TEXT NOT NULL DEFAULT 'pickup',
            delivery_area TEXT,
            delivery_address TEXT,
            delivery_fee_pesewas INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_pesewas >= 0),
            payment_method TEXT NOT NULL DEFAULT 'shop',
            momo_phone TEXT,
            total_pesewas INTEGER NOT NULL CHECK (total_pesewas > 0),
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )"
    );
    $existingColumns = $pdo->query('PRAGMA table_info(orders)')->fetchAll(PDO::FETCH_COLUMN, 1);
    $newColumns = [
        'fulfillment_type' => "TEXT NOT NULL DEFAULT 'pickup'",
        'delivery_area' => 'TEXT',
        'delivery_address' => 'TEXT',
        'delivery_fee_pesewas' => 'INTEGER NOT NULL DEFAULT 0',
        'payment_method' => "TEXT NOT NULL DEFAULT 'shop'",
        'momo_phone' => 'TEXT',
    ];
    foreach ($newColumns as $column => $definition) {
        if (!in_array($column, $existingColumns, true)) {
            $pdo->exec("ALTER TABLE orders ADD COLUMN {$column} {$definition}");
        }
    }

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            product_id TEXT NOT NULL,
            product_name TEXT NOT NULL,
            quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20),
            unit_price_pesewas INTEGER NOT NULL CHECK (unit_price_pesewas > 0)
        )"
    );

    return $pdo;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    respond(200, ['products' => products()]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    respond(405, ['error' => 'Method not allowed.']);
}

$contentLength = filter_var($_SERVER['CONTENT_LENGTH'] ?? 0, FILTER_VALIDATE_INT);
if ($contentLength !== false && $contentLength > 16384) {
    respond(413, ['error' => 'Order details are too large.']);
}

try {
    $payload = json_decode(file_get_contents('php://input') ?: '', true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($payload)) {
        respond(400, ['error' => 'Invalid order submission.']);
    }

    $name = is_string($payload['name'] ?? null) ? trim($payload['name']) : '';
    $phone = is_string($payload['phone'] ?? null) ? trim($payload['phone']) : '';
    $branch = is_string($payload['branch'] ?? null) ? $payload['branch'] : '';
    $fulfillment = is_string($payload['fulfillment'] ?? null) ? $payload['fulfillment'] : '';
    $deliveryArea = is_string($payload['delivery_area'] ?? null) ? $payload['delivery_area'] : '';
    $deliveryAddress = is_string($payload['delivery_address'] ?? null) ? trim($payload['delivery_address']) : '';
    $paymentMethod = is_string($payload['payment_method'] ?? null) ? $payload['payment_method'] : '';
    $momoPhone = is_string($payload['momo_phone'] ?? null) ? trim($payload['momo_phone']) : '';
    $items = $payload['items'] ?? null;
    $allowedBranches = ['Adum', 'Santasi', 'Airport Residential Area'];
    $fees = deliveryFees();

    if (
        $name === ''
        || mb_strlen($name) > 100
        || !preg_match('/^(?:0[0-9]{9}|\+233[0-9]{9})$/D', $phone)
        || !in_array($fulfillment, ['pickup', 'delivery'], true)
        || !in_array($paymentMethod, ['momo', 'shop'], true)
        || ($paymentMethod === 'momo' && !preg_match('/^(?:0[0-9]{9}|\+233[0-9]{9})$/D', $momoPhone))
    ) {
        respond(422, ['error' => 'Enter your name, a valid Ghanaian phone number, and a valid delivery and payment option.']);
    }

    if ($fulfillment === 'pickup' && !in_array($branch, $allowedBranches, true)) {
        respond(422, ['error' => 'Choose a valid shop branch for collection.']);
    }

    if (
        $fulfillment === 'delivery'
        && (!array_key_exists($deliveryArea, $fees) || mb_strlen($deliveryAddress) < 5 || mb_strlen($deliveryAddress) > 300)
    ) {
        respond(422, ['error' => 'Choose a delivery area and provide an address between 5 and 300 characters.']);
    }

    if ($fulfillment === 'delivery') {
        $branch = $deliveryArea;
    }

    if (!is_array($items) || count($items) < 1 || count($items) > 20) {
        respond(422, ['error' => 'Your cart must contain between 1 and 20 products.']);
    }

    $catalog = [];
    foreach (products() as $product) {
        $catalog[$product['id']] = $product;
    }

    $orderItems = [];
    $totalQuantity = 0;
    $totalPesewas = 0;

    foreach ($items as $item) {
        if (!is_array($item) || !is_string($item['id'] ?? null)) {
            respond(422, ['error' => 'Your cart contains an invalid product.']);
        }

        $productId = $item['id'];
        $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
        if (!isset($catalog[$productId]) || $quantity === false || $quantity < 1 || $quantity > 20 || isset($orderItems[$productId])) {
            respond(422, ['error' => 'Your cart contains an invalid product or quantity.']);
        }

        $product = $catalog[$productId];
        $unitPricePesewas = $product['price'] * 100;
        $orderItems[$productId] = [
            'product' => $product,
            'quantity' => $quantity,
            'unit_price_pesewas' => $unitPricePesewas,
        ];
        $totalQuantity += $quantity;
        $totalPesewas += $unitPricePesewas * $quantity;
    }

    if ($totalQuantity > 50) {
        respond(422, ['error' => 'Your order cannot contain more than 50 items.']);
    }

    $subtotalPesewas = $totalPesewas;
    $deliveryFeePesewas = $fulfillment === 'delivery' ? $fees[$deliveryArea] * 100 : 0;
    $totalPesewas += $deliveryFeePesewas;

    $pdo = database();
    $reference = 'GS-' . strtoupper(bin2hex(random_bytes(5)));
    $pdo->beginTransaction();

    $orderStatement = $pdo->prepare(
        'INSERT INTO orders (
            reference, customer_name, phone, branch, fulfillment_type, delivery_area,
            delivery_address, delivery_fee_pesewas, payment_method, momo_phone, total_pesewas
         ) VALUES (
            :reference, :customer_name, :phone, :branch, :fulfillment_type, :delivery_area,
            :delivery_address, :delivery_fee_pesewas, :payment_method, :momo_phone, :total_pesewas
         )'
    );
    $orderStatement->execute([
        ':reference' => $reference,
        ':customer_name' => $name,
        ':phone' => $phone,
        ':branch' => $branch,
        ':fulfillment_type' => $fulfillment,
        ':delivery_area' => $fulfillment === 'delivery' ? $deliveryArea : null,
        ':delivery_address' => $fulfillment === 'delivery' ? $deliveryAddress : null,
        ':delivery_fee_pesewas' => $deliveryFeePesewas,
        ':payment_method' => $paymentMethod,
        ':momo_phone' => $paymentMethod === 'momo' ? $momoPhone : null,
        ':total_pesewas' => $totalPesewas,
    ]);
    $orderId = (int) $pdo->lastInsertId();

    $itemStatement = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_pesewas)
         VALUES (:order_id, :product_id, :product_name, :quantity, :unit_price_pesewas)'
    );
    foreach ($orderItems as $productId => $item) {
        $itemStatement->execute([
            ':order_id' => $orderId,
            ':product_id' => $productId,
            ':product_name' => $item['product']['name'],
            ':quantity' => $item['quantity'],
            ':unit_price_pesewas' => $item['unit_price_pesewas'],
        ]);
    }

    $pdo->commit();
    respond(201, [
        'success' => true,
        'order' => [
            'reference' => $reference,
            'total' => $totalPesewas / 100,
            'subtotal' => $subtotalPesewas / 100,
            'delivery_fee' => $deliveryFeePesewas / 100,
            'fulfillment' => $fulfillment,
            'payment_method' => $paymentMethod,
            'currency' => 'GHS',
        ],
    ]);
} catch (JsonException $error) {
    respond(400, ['error' => 'Invalid order submission.']);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Shop order failed: ' . $error->getMessage());
    respond(500, ['error' => 'We could not place your order right now. Please try again later.']);
}

# Shop backend

The shop uses `api/shop.php` to serve the product catalog and accept orders. Orders are validated and priced on the server, then saved with their item details, fulfilment choice, delivery fee, payment preference, and a pending status in SQLite.

## Run locally with XAMPP

1. Enable Apache and PHP in XAMPP.
2. Make sure PHP has PDO SQLite and mbstring enabled.
3. Place this folder under `C:\xampp\htdocs\barber_shop_website`.
4. Open `http://localhost/barber_shop_website/`.

The database is created on the first order at `C:\xampp\barber_shop_website-private\shop.sqlite`, outside the public web root. Back up this file to keep order records. To use a different private directory, set the `BARBER_SHOP_DATA_DIR` environment variable to a writable path outside the public web root.

## API

- `GET api/shop.php` returns the current product catalog.
- `POST api/shop.php` validates the customer, product IDs, quantities, collection/delivery details, and payment preference, then stores the order and returns its reference, item subtotal, delivery fee, and total.

The server is the source of product prices, delivery fees, and order totals. Suggested delivery fees are Adum GH₵15, Santasi GH₵25, and Airport Residential Area GH₵30; collection is free. Checkout offers a Mobile Money button that shows the shop’s receiving number (0243801884), asks for the customer’s Ghanaian MoMo wallet number, and stores it with the order. Customers send the confirmed order total manually to the shop number, and the shop must verify receipt with the customer. This website does not initiate a charge or process online payments. Payment collection would require a payment provider integration and merchant account. The alternative is to pay at the shop. Use a PHP host with PHP 8.1+, PDO SQLite, mbstring, HTTPS, and a writable private data directory for order storage.

## Static hosting

The product catalog and photos are also bundled with the page, so they remain visible on static hosts that do not execute PHP. A static host cannot save orders to SQLite; checkout will provide a WhatsApp link instead. To save orders, deploy the site to a PHP host and make sure `api/shop.php` is reachable.

### Deploying to Netlify

The repository includes `netlify.toml` to publish the project root. In Netlify, leave the base directory and build command empty, and use `.` as the publish directory. The site is static and does not need a build step. Netlify does not execute `api/shop.php`, so orders cannot be saved there; customers can still send orders using the WhatsApp checkout link.

## Product photos

The local product photos are resized from Unsplash images and are illustrative; confirm exact branding and availability with the shop before fulfilling an order. They are used under the [Unsplash License](https://unsplash.com/license):

- Beard balm: https://images.unsplash.com/photo-1775126454589-53b494ca57ac
- Pomade: https://images.unsplash.com/photo-1775126251009-45be1acaf903
- Shaving set: https://images.unsplash.com/photo-1765501830223-01b4c5f78a8e
- Wooden combs: https://images.unsplash.com/photo-1680670500665-22e480bcb0fa

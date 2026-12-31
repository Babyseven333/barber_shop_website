
  (function ($) {
  
  "use strict";

    // MENU
    $('#sidebarMenu .nav-link').on('click',function(){
      $("#sidebarMenu").collapse('hide');
    });

    // BOOKING FORM
    const dateInput = document.getElementById('bb-date');
    const bookingForm = document.getElementById('bb-booking-form');

    if (dateInput) {
      const today = new Date();
      const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
      dateInput.min = localDate.toISOString().split('T')[0];
    }

    if (bookingForm) {
      bookingForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const success = document.getElementById('booking-success');

        if (!bookingForm.checkValidity()) {
          bookingForm.reportValidity();
          return;
        }

        const formData = new FormData(bookingForm);
        const message = [
          'Hello, I would like to request a barber appointment.',
          '',
          `Name: ${formData.get('bb-name')}`,
          `Phone: ${formData.get('bb-phone')}`,
          `Preferred date: ${formData.get('bb-date')}`,
          `Preferred time: ${formData.get('bb-time')}`,
          `Branch: ${formData.get('bb-branch')}`,
          `Number of people: ${formData.get('bb-number')}`,
          `Comment: ${formData.get('bb-message') || 'None'}`
        ].join('\n');
        const whatsappUrl = `https://wa.me/233599686970?text=${encodeURIComponent(message)}`;
        const fallback = document.getElementById('booking-whatsapp-fallback');
        const whatsappLink = document.getElementById('booking-whatsapp-link');

        whatsappLink.href = whatsappUrl;
        fallback.hidden = false;
        success.textContent = 'Your request is ready in WhatsApp. Tap Send there to submit it. Your appointment is confirmed only after the shop replies.';
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      });
    }

    // SHOP AND CHECKOUT
    const productList = document.getElementById('product-list');
    const checkoutForm = document.getElementById('checkout-form');

    if (productList && checkoutForm) {
      const staticProducts = [
        {
          id: 'beard-balm',
          name: 'Beard Conditioning Balm',
          description: 'A daily balm to keep your beard soft, tidy, and well-groomed.',
          price: 65,
          image: 'images/products/beard-balm.jpg',
          tone: 'balm'
        },
        {
          id: 'matte-pomade',
          name: 'Classic Grease Pomade',
          description: 'A classic styling pomade for shaping and defining your everyday look.',
          price: 75,
          image: 'images/products/matte-pomade.jpg',
          tone: 'pomade'
        },
        {
          id: 'shave-cream',
          name: 'Classic Shaving Set',
          description: 'Traditional shaving essentials for a close, comfortable shave.',
          price: 55,
          image: 'images/products/shave-cream.jpg',
          tone: 'shave'
        },
        {
          id: 'wooden-beard-comb',
          name: 'Wooden Beard Comb',
          description: 'A pocket-sized comb for tidying and shaping your beard.',
          price: 35,
          image: 'images/products/wooden-beard-comb.jpg',
          tone: 'comb'
        }
      ];
      const cart = new Map();
      const productsById = new Map();
      const pendingBagProductIds = new Set();
      const cartItems = document.getElementById('cart-items');
      const cartCount = document.getElementById('cart-count');
      const navCartCount = document.getElementById('nav-cart-count');
      const navCartLink = document.querySelector('.shop-nav-cart');
      const shopCartTotal = document.getElementById('shop-cart-total');
      const cartSubtotal = document.getElementById('cart-subtotal');
      const cartDeliveryRow = document.getElementById('cart-delivery-row');
      const cartDeliveryFee = document.getElementById('cart-delivery-fee');
      const cartTotal = document.getElementById('cart-total');
      const cartOpenButton = document.getElementById('cart-open-button');
      const cartBagWidget = document.getElementById('cart-bag-widget');
      const cartBagCount = document.getElementById('cart-bag-count');
      const cartBagOpening = document.getElementById('cart-bag-opening');
      const cartBagProducts = document.getElementById('cart-bag-products');
      const sidebar = document.querySelector('.sidebar');
      const checkoutButton = document.getElementById('checkout-submit');
      const checkoutStatus = document.getElementById('checkout-status');
      const shopStatus = document.getElementById('shop-status');
      const cartModal = document.getElementById('cart-modal');
      const confirmationModalElement = document.getElementById('order-confirmation-modal');
      const fulfillmentInputs = checkoutForm.querySelectorAll('input[name="fulfillment"]');
      const pickupBranchField = document.getElementById('pickup-branch-field');
      const deliveryAreaField = document.getElementById('delivery-area-field');
      const deliveryAddressField = document.getElementById('delivery-address-field');
      const branchInput = document.getElementById('checkout-branch');
      const deliveryAreaInput = document.getElementById('delivery-area');
      const deliveryAddressInput = document.getElementById('delivery-address');
      const paymentMethodInputs = checkoutForm.querySelectorAll('input[name="payment_method"]');
      const momoPhoneField = document.getElementById('momo-phone-field');
      const momoPhoneInput = document.getElementById('momo-phone');
      const momoPaymentDetails = document.getElementById('momo-payment-details');
      const momoMerchantNumber = document.getElementById('shop-momo-number').textContent.trim();
      const copyMomoNumberButton = document.getElementById('copy-momo-number');
      const momoCopyStatus = document.getElementById('momo-copy-status');
      const paymentNote = document.getElementById('payment-note');
      const deliveryFees = {
        'Adum': 15,
        'Santasi': 25,
        'Airport Residential Area': 30
      };
      const shopSection = document.getElementById('shop');
      const floatingBookingLink = document.querySelector('.floating-booking-link');
      const currency = new Intl.NumberFormat('en-GH', {
        style: 'currency',
        currency: 'GHS'
      });
      let loadedProducts = [];
      let checkoutInProgress = false;
      let cartBagAnimationQueue = Promise.resolve();

      if (shopSection && floatingBookingLink && 'IntersectionObserver' in window) {
        const shopVisibilityObserver = new IntersectionObserver(function (entries) {
          floatingBookingLink.classList.toggle(
            'shop-view-hidden',
            entries.some(function (entry) {
              return entry.isIntersecting;
            })
          );
        }, { threshold: 0.1 });
        shopVisibilityObserver.observe(shopSection);
      }

      function formatPrice(price) {
        return currency.format(price);
      }

      function positionCartBagWidget() {
        const sidebarRight = sidebar ? sidebar.getBoundingClientRect().right : 0;
        const widgetWidth = cartBagWidget.offsetWidth
          || Number.parseFloat(window.getComputedStyle(cartBagWidget).width)
          || 184;
        const maxLeft = Math.max(12, window.innerWidth - widgetWidth - 12);
        cartBagWidget.style.left = `${Math.min(Math.max(12, sidebarRight + 12), maxLeft)}px`;
      }

      function isDeliverySelected() {
        return checkoutForm.querySelector('input[name="fulfillment"]:checked').value === 'delivery';
      }

      function getDeliveryFee() {
        if (!isDeliverySelected()) {
          return 0;
        }
        return deliveryFees[deliveryAreaInput.value] || 0;
      }

      function updateFulfillmentFields() {
        const delivery = isDeliverySelected();
        pickupBranchField.hidden = delivery;
        branchInput.disabled = delivery;
        branchInput.required = !delivery;
        deliveryAreaField.hidden = !delivery;
        deliveryAreaInput.disabled = !delivery;
        deliveryAreaInput.required = delivery;
        deliveryAddressField.hidden = !delivery;
        deliveryAddressInput.disabled = !delivery;
        deliveryAddressInput.required = delivery;
        renderCart();
      }

      function getPaymentMethod() {
        const selectedPaymentMethod = checkoutForm.querySelector('input[name="payment_method"]:checked');
        return selectedPaymentMethod ? selectedPaymentMethod.value : '';
      }

      function updatePaymentFields() {
        const momoSelected = getPaymentMethod() === 'momo';
        momoPhoneField.hidden = !momoSelected;
        momoPhoneInput.disabled = !momoSelected;
        momoPhoneInput.required = momoSelected;
        momoPaymentDetails.hidden = !momoSelected;
        paymentNote.textContent = momoSelected
          ? `Send your order total to ${momoMerchantNumber} after placing your order. The shop must confirm receipt; this website does not process payments.`
          : isDeliverySelected()
            ? 'The shop will contact you to confirm payment arrangements for your delivery order.'
            : 'Pay when you collect your order at the selected branch.';
      }

      function renderProducts(products) {
        loadedProducts = products;
        productsById.clear();
        productList.replaceChildren();

        products.forEach(function (product) {
          productsById.set(product.id, product);
          const column = document.createElement('div');
          column.className = 'col-sm-6 col-xl-3';

          const card = document.createElement('article');
          card.className = 'product-card';

          const art = document.createElement('div');
          const tone = /^[a-z-]+$/.test(product.tone) ? product.tone : 'default';
          art.className = `product-art product-art-${tone}`;

          const image = document.createElement('img');
          if (!/^images\/products\/[a-z0-9-]+\.jpg$/.test(product.image)) {
            throw new Error('The product catalog contains an invalid image path.');
          }
          image.className = 'product-image';
          image.src = product.image;
          image.alt = `${product.name} product packaging`;
          image.loading = 'lazy';
          art.appendChild(image);

          const details = document.createElement('div');
          details.className = 'product-details';

          const name = document.createElement('h3');
          name.className = 'h5 product-name';
          name.textContent = product.name;

          const description = document.createElement('p');
          description.className = 'product-description';
          description.textContent = product.description;

          const purchaseRow = document.createElement('div');
          purchaseRow.className = 'product-purchase-row';

          const price = document.createElement('strong');
          price.className = 'product-price';
          price.textContent = formatPrice(product.price);

          const addButton = document.createElement('button');
          addButton.className = 'custom-btn product-add-button';
          addButton.type = 'button';
          addButton.dataset.addToCart = product.id;
          addButton.disabled = checkoutInProgress;
          addButton.setAttribute('aria-label', `Add ${product.name} to cart`);
          const addIcon = document.createElement('i');
          addIcon.className = 'bi bi-bag-plus-fill';
          addIcon.setAttribute('aria-hidden', 'true');
          addButton.append(addIcon, document.createTextNode(' Add to cart'));

          purchaseRow.append(price, addButton);
          details.append(name, description, purchaseRow);
          card.append(art, details);
          column.appendChild(card);
          productList.appendChild(column);
        });
      }

      function renderCart() {
        cartItems.replaceChildren();
        let itemCount = 0;
        let subtotal = 0;

        if (cart.size === 0) {
          const emptyMessage = document.createElement('div');
          emptyMessage.className = 'cart-empty';
          const emptyIcon = document.createElement('i');
          emptyIcon.className = 'bi bi-bag-heart';
          emptyIcon.setAttribute('aria-hidden', 'true');
          const emptyText = document.createElement('p');
          emptyText.textContent = 'Your cart is waiting for something good.';
          const browseLink = document.createElement('a');
          browseLink.className = 'empty-cart-link';
          browseLink.href = '#shop';
          browseLink.dataset.bsDismiss = 'modal';
          browseLink.textContent = 'Browse products';
          emptyMessage.append(emptyIcon, emptyText, browseLink);
          cartItems.appendChild(emptyMessage);
        }

        cart.forEach(function (item, productId) {
          itemCount += item.quantity;
          subtotal += item.product.price * item.quantity;

          const row = document.createElement('div');
          row.className = 'cart-item';

          const productImage = document.createElement('img');
          productImage.className = 'cart-item-image';
          productImage.src = item.product.image;
          productImage.alt = '';

          const productInfo = document.createElement('div');
          productInfo.className = 'cart-item-product';

          const description = document.createElement('div');
          description.className = 'cart-item-description';

          const name = document.createElement('strong');
          name.textContent = item.product.name;

          const price = document.createElement('span');
          price.textContent = `${formatPrice(item.product.price)} each · ${formatPrice(item.product.price * item.quantity)} total`;
          description.append(name, price);
          productInfo.append(productImage, description);

          const controls = document.createElement('div');
          controls.className = 'cart-item-controls';

          const decreaseButton = document.createElement('button');
          decreaseButton.className = 'cart-quantity-button';
          decreaseButton.type = 'button';
          decreaseButton.dataset.cartAction = 'decrease';
          decreaseButton.dataset.productId = productId;
          decreaseButton.disabled = checkoutInProgress;
          decreaseButton.setAttribute('aria-label', `Remove one ${item.product.name}`);
          decreaseButton.textContent = '−';

          const quantity = document.createElement('span');
          quantity.className = 'cart-item-quantity';
          quantity.textContent = String(item.quantity);
          quantity.setAttribute('aria-label', `Quantity ${item.quantity}`);

          const increaseButton = document.createElement('button');
          increaseButton.className = 'cart-quantity-button';
          increaseButton.type = 'button';
          increaseButton.dataset.cartAction = 'increase';
          increaseButton.dataset.productId = productId;
          increaseButton.disabled = checkoutInProgress || item.quantity >= 20;
          increaseButton.setAttribute('aria-label', `Add one ${item.product.name}`);
          increaseButton.textContent = '+';

          const removeButton = document.createElement('button');
          removeButton.className = 'cart-remove-button';
          removeButton.type = 'button';
          removeButton.dataset.cartAction = 'remove';
          removeButton.dataset.productId = productId;
          removeButton.disabled = checkoutInProgress;
          removeButton.textContent = 'Remove';

          controls.append(decreaseButton, quantity, increaseButton, removeButton);
          row.append(productInfo, controls);
          cartItems.appendChild(row);
        });

        cartCount.textContent = String(itemCount);
        cartBagCount.textContent = String(itemCount);
        renderBagProducts();
        if (itemCount === 0) {
          cartBagWidget.hidden = true;
        }
        cartBagWidget.setAttribute(
          'aria-label',
          `Open shopping cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
        );
        navCartCount.textContent = String(itemCount);
        navCartLink.setAttribute(
          'aria-label',
          `Open shopping cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
        );
        cartOpenButton.setAttribute(
          'aria-label',
          `View cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
        );
        const deliveryFee = getDeliveryFee();
        cartSubtotal.textContent = formatPrice(subtotal);
        cartDeliveryRow.hidden = !isDeliverySelected();
        cartDeliveryFee.textContent = formatPrice(deliveryFee);
        cartTotal.textContent = formatPrice(subtotal + deliveryFee);
        shopCartTotal.textContent = formatPrice(subtotal + deliveryFee);
        checkoutButton.disabled = cart.size === 0 || checkoutInProgress;
      }

      function renderBagProducts() {
        cartBagProducts.replaceChildren();
        const visibleItems = Array.from(cart.values())
          .filter(function (item) {
            return !pendingBagProductIds.has(item.product.id);
          })
          .slice(0, 3);

        visibleItems.forEach(function (item, index) {
          const image = document.createElement('img');
          image.className = `cart-bag-product cart-bag-product-${index + 1}`;
          image.src = item.product.image;
          image.alt = '';
          image.title = item.product.name;
          image.setAttribute('aria-hidden', 'true');
          cartBagProducts.appendChild(image);
        });
      }

      function setAddButtonState(button, product, adding) {
        button.disabled = adding;
        button.setAttribute(
          'aria-label',
          adding ? `${product.name} is being added to cart` : `Add ${product.name} to cart`
        );
        const icon = document.createElement('i');
        icon.className = adding ? 'bi bi-check2' : 'bi bi-bag-plus-fill';
        icon.setAttribute('aria-hidden', 'true');
        button.replaceChildren(
          icon,
          document.createTextNode(adding ? ' Added to cart' : ' Add to cart')
        );
      }

      function createProductFlight(source, product) {
        const depth = Math.max(22, Math.min(34, source.width * 0.12));
        const flight = document.createElement('div');
        flight.className = 'cart-flying-product';
        flight.setAttribute('aria-hidden', 'true');
        flight.title = product.name;
        flight.style.left = `${source.left}px`;
        flight.style.top = `${source.top}px`;
        flight.style.width = `${source.width}px`;
        flight.style.height = `${source.height}px`;
        flight.style.setProperty('--product-depth', `${depth}px`);
        flight.style.setProperty('--product-width', `${source.width}px`);
        flight.style.setProperty('--product-height', `${source.height}px`);

        const front = document.createElement('img');
        front.className = 'cart-flying-product-face cart-flying-product-front';
        front.src = product.image;
        front.alt = '';

        const back = document.createElement('img');
        back.className = 'cart-flying-product-face cart-flying-product-back';
        back.src = product.image;
        back.alt = '';

        flight.append(front, back);
        [
          'left',
          'right',
          'top',
          'bottom'
        ].forEach(function (side) {
          const face = document.createElement('span');
          face.className = `cart-flying-product-face cart-flying-product-${side}`;
          flight.appendChild(face);
        });

        return flight;
      }

      function animateProductIntoCart(button) {
        const productId = button.dataset.addToCart;
        const product = productsById.get(productId);
        const animationTask = cartBagAnimationQueue.then(async function () {
          const activeButton = Array.from(
            productList.querySelectorAll('button[data-add-to-cart]')
          ).find(function (candidate) {
            return candidate.dataset.addToCart === productId;
          }) || button;
          const productImage = activeButton.closest('.product-card')?.querySelector('.product-image');

          if (!product || !productImage) {
            pendingBagProductIds.delete(productId);
            renderBagProducts();
            if (product) {
              setAddButtonState(activeButton, product, false);
            }
            return;
          }

          const finishAnimation = function () {
            productImage.classList.remove('product-image-going-to-cart');
            pendingBagProductIds.delete(productId);
            renderBagProducts();
            setAddButtonState(activeButton, product, false);
          };

          if (
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
            || typeof Element.prototype.animate !== 'function'
          ) {
            finishAnimation();
            return;
          }

          let flightProduct;
          productImage.classList.add('product-image-going-to-cart');
          cartBagWidget.hidden = false;
          positionCartBagWidget();

          try {
            const entrance = cartBagWidget.animate([
              { opacity: 0, transform: 'translateY(130%) scale(0.65)' },
              { opacity: 1, transform: 'translateY(0) scale(1)' }
            ], {
              duration: 450,
              easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)'
            });
            await entrance.finished.catch(function () {});
            entrance.cancel();

            const source = productImage.getBoundingClientRect();
            const mouth = cartBagOpening.getBoundingClientRect();
            const startX = source.left + source.width / 2;
            const startY = source.top + source.height / 2;
            const endX = mouth.left + mouth.width / 2;
            const endY = mouth.top + mouth.height / 2;
            const horizontalTravel = endX - startX;
            const verticalTravel = endY - startY;
            flightProduct = createProductFlight(source, product);
            document.body.appendChild(flightProduct);

            const flight = flightProduct.animate([
              {
                transform: 'translate3d(0, 0, 0) perspective(900px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)',
                opacity: 1,
                offset: 0
              },
              {
                transform: `translate3d(${horizontalTravel * 0.48}px, ${verticalTravel * 0.48 - 110}px, 70px) perspective(900px) rotateX(25deg) rotateY(540deg) rotateZ(18deg) scale(0.7)`,
                opacity: 1,
                zIndex: 100,
                offset: 0.55
              },
              {
                transform: `translate3d(${horizontalTravel * 0.86}px, ${verticalTravel * 0.86}px, 120px) perspective(900px) rotateX(45deg) rotateY(900deg) rotateZ(9deg) scale(0.3)`,
                opacity: 0.75,
                zIndex: 100,
                offset: 0.9
              },
              {
                transform: `translate3d(${horizontalTravel}px, ${verticalTravel}px, 120px) perspective(900px) rotateX(65deg) rotateY(1080deg) rotateZ(6deg) scale(0.08)`,
                opacity: 0,
                zIndex: 94,
                offset: 1
              }
            ], {
              duration: 1150,
              easing: 'cubic-bezier(0.28, 0.72, 0.25, 1)',
              fill: 'forwards'
            });
            await flight.finished.catch(function () {});
            flight.cancel();
          } catch (error) {
            console.error('Animating product into the shopping bag failed:', error);
          } finally {
            flightProduct?.remove();
            finishAnimation();
          }

          if (getCartQuantity() === 0) {
            cartBagWidget.hidden = true;
            return;
          }

          await new Promise(function (resolve) {
            window.setTimeout(resolve, 180);
          });
          const exit = cartBagWidget.animate([
            { opacity: 1, transform: 'translateY(0) scale(1)' },
            { opacity: 0, transform: 'translateY(130%) scale(0.65)' }
          ], {
            duration: 420,
            easing: 'cubic-bezier(0.55, 0, 0.8, 0.4)'
          });
          await exit.finished.catch(function () {});
          exit.cancel();
          cartBagWidget.hidden = true;
        });

        cartBagAnimationQueue = animationTask.catch(function (error) {
          console.error('Shopping bag animation queue failed:', error);
        });
      }

      function getCartQuantity() {
        let quantity = 0;
        cart.forEach(function (item) {
          quantity += item.quantity;
        });
        return quantity;
      }

      function createWhatsAppOrderLink(order, reference) {
        const itemTotal = order.items.reduce(function (total, item) {
          return total + productsById.get(item.id).price * item.quantity;
        }, 0);
        const deliveryFee = order.fulfillment === 'delivery'
          ? deliveryFees[order.delivery_area]
          : 0;
        const message = [
          reference
            ? `Hello, I placed order ${reference} on the barber shop website.`
            : 'Hello, I would like to order from the barber shop website.',
          `Name: ${order.name}`,
          `Phone: ${order.phone}`,
          order.fulfillment === 'delivery'
            ? `Delivery: ${order.delivery_area} — ${order.delivery_address}`
            : `Collection branch: ${order.branch}`,
          `Payment method: ${order.payment_method === 'momo' ? `Mobile Money to shop wallet ${momoMerchantNumber} (customer wallet: ${order.momo_phone})` : order.fulfillment === 'delivery' ? 'Payment arrangement to be confirmed by shop' : 'Pay at the shop'}`,
          '',
          ...order.items.map(function (item) {
            const product = productsById.get(item.id);
            return `${product.name} x ${item.quantity}`;
          }),
          `Items subtotal: ${formatPrice(itemTotal)}`,
          ...(deliveryFee ? [`Delivery fee: ${formatPrice(deliveryFee)}`] : []),
          `Estimated total: ${formatPrice(itemTotal + deliveryFee)}`,
          ...(order.payment_method === 'momo' ? [`Pay this total to ${momoMerchantNumber} and share the transaction confirmation with the shop.`] : []),
          'Please confirm availability and the final total before payment.'
        ].join('\n');
        const link = document.createElement('a');
        link.href = `https://wa.me/233599686970?text=${encodeURIComponent(message)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const icon = document.createElement('i');
        icon.className = 'bi bi-whatsapp';
        icon.setAttribute('aria-hidden', 'true');
        link.append(icon, document.createTextNode(' Send the order details to the shop on WhatsApp'));
        return link;
      }

      function showOrderConfirmation(order, result) {
        const saved = Boolean(result && result.order);
        const orderReference = saved ? result.order.reference : '';
        const message = document.getElementById('order-confirmation-message');
        const reference = document.getElementById('order-confirmation-reference');
        const title = document.getElementById('order-confirmation-title');
        const icon = document.getElementById('order-confirmation-icon');
        const whatsappLink = document.getElementById('order-confirmation-whatsapp');
        const subtotal = order.items.reduce(function (total, item) {
          return total + productsById.get(item.id).price * item.quantity;
        }, 0);
        const deliveryFee = order.fulfillment === 'delivery'
          ? deliveryFees[order.delivery_area]
          : 0;
        const total = saved ? result.order.total : subtotal + deliveryFee;
        const paymentText = order.payment_method === 'momo'
          ? `Payment is pending. Send ${formatPrice(total)} to the shop MoMo number ${momoMerchantNumber}, then share your transaction confirmation with the shop. This website does not process or verify the payment.`
          : order.fulfillment === 'delivery'
            ? 'The shop will contact you to confirm payment arrangements for delivery.'
            : 'Please pay when you collect your order at the selected branch.';
        const fulfillmentText = order.fulfillment === 'delivery'
          ? `Delivery to ${order.delivery_area} (${formatPrice(saved ? result.order.delivery_fee : deliveryFee)})`
          : `Collection at ${order.branch} (no delivery fee)`;

        title.textContent = saved ? 'Order successful!' : 'Your order is ready to send';
        icon.innerHTML = saved
          ? '<i class="bi bi-check2-circle"></i>'
          : '<i class="bi bi-whatsapp"></i>';
        message.textContent = saved
          ? `Your order has been saved. ${fulfillmentText}. Total: ${formatPrice(total)}. ${paymentText}`
          : `This live website could not save the order. It has not been recorded. ${fulfillmentText}. Estimated total: ${formatPrice(total)}. Tap below to send it to the shop on WhatsApp. ${paymentText}`;
        reference.textContent = saved ? `Order reference: ${orderReference}` : '';
        const whatsappText = saved
          ? 'Notify the shop on WhatsApp'
          : 'Send order to the shop on WhatsApp';
        const whatsappIcon = document.createElement('i');
        whatsappIcon.className = 'bi bi-whatsapp';
        whatsappIcon.setAttribute('aria-hidden', 'true');
        whatsappLink.replaceChildren(whatsappIcon, document.createTextNode(` ${whatsappText}`));
        whatsappLink.href = createWhatsAppOrderLink(order, orderReference).href;

        if (cartModal.classList.contains('show')) {
          cartModal.addEventListener('hidden.bs.modal', function () {
            bootstrap.Modal.getOrCreateInstance(confirmationModalElement).show();
          }, { once: true });
          bootstrap.Modal.getOrCreateInstance(cartModal).hide();
        } else {
          bootstrap.Modal.getOrCreateInstance(confirmationModalElement).show();
        }
      }

      async function loadProducts() {
        try {
          const response = await fetch('api/shop.php', {
            headers: { 'Accept': 'application/json' }
          });
          if (!response.ok) {
            throw new Error('The product catalog could not be loaded.');
          }

          const result = await response.json();
          if (!result || !Array.isArray(result.products)) {
            throw new Error('The product catalog response was invalid.');
          }

          renderProducts(result.products);
        } catch (error) {
          console.error('Loading shop products failed:', error);
          renderProducts(staticProducts);
          shopStatus.textContent = 'Showing the site catalog. If the ordering backend is unavailable, you can still send your order on WhatsApp.';
        }
      }

      productList.addEventListener('click', function (event) {
        const button = event.target.closest('button[data-add-to-cart]');
        if (!button || checkoutInProgress) {
          return;
        }

        const productId = button.dataset.addToCart;
        const product = productsById.get(productId);
        if (!product) {
          return;
        }

        const existing = cart.get(productId);
        if (getCartQuantity() >= 50) {
          shopStatus.textContent = 'Your order cannot contain more than 50 items.';
          return;
        }
        if (existing && existing.quantity >= 20) {
          shopStatus.textContent = 'A maximum of 20 of each product can be added.';
          return;
        }

        button.disabled = true;
        setAddButtonState(button, product, true);
        pendingBagProductIds.add(productId);
        cart.set(productId, {
          product: product,
          quantity: existing ? existing.quantity + 1 : 1
        });
        shopStatus.textContent = `${product.name} added to your cart.`;
        checkoutStatus.textContent = '';
        renderCart();
        animateProductIntoCart(button);
      });

      fulfillmentInputs.forEach(function (input) {
        input.addEventListener('change', function () {
          updateFulfillmentFields();
          updatePaymentFields();
        });
      });
      paymentMethodInputs.forEach(function (input) {
        input.addEventListener('change', updatePaymentFields);
      });
      copyMomoNumberButton.addEventListener('click', async function () {
        try {
          await navigator.clipboard.writeText(momoMerchantNumber);
          momoCopyStatus.textContent = 'Shop MoMo number copied.';
        } catch (error) {
          console.error('Copying shop MoMo number failed:', error);
          momoCopyStatus.textContent = 'Copy failed. Select and copy the number shown above.';
        }
      });
      deliveryAreaInput.addEventListener('change', renderCart);

      cartItems.addEventListener('click', function (event) {
        const button = event.target.closest('button[data-cart-action]');
        if (!button || checkoutInProgress) {
          return;
        }

        const productId = button.dataset.productId;
        const item = cart.get(productId);
        if (!item) {
          return;
        }

        if (button.dataset.cartAction === 'remove' || (button.dataset.cartAction === 'decrease' && item.quantity === 1)) {
          cart.delete(productId);
        } else if (button.dataset.cartAction === 'decrease') {
          item.quantity -= 1;
        } else if (button.dataset.cartAction === 'increase' && item.quantity < 20) {
          if (getCartQuantity() < 50) {
            item.quantity += 1;
          } else {
            shopStatus.textContent = 'Your order cannot contain more than 50 items.';
          }
        }

        checkoutStatus.textContent = '';
        renderCart();
      });

      checkoutForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (!checkoutForm.reportValidity() || cart.size === 0 || checkoutInProgress) {
          return;
        }

        checkoutInProgress = true;
        checkoutStatus.textContent = 'Submitting your order...';
        renderCart();
        productList.querySelectorAll('button[data-add-to-cart]').forEach(function (button) {
          button.disabled = true;
        });

        const order = {
          name: document.getElementById('checkout-name').value.trim(),
          phone: document.getElementById('checkout-phone').value.trim(),
          fulfillment: checkoutForm.querySelector('input[name="fulfillment"]:checked').value,
          branch: isDeliverySelected() ? deliveryAreaInput.value : branchInput.value,
          delivery_area: isDeliverySelected() ? deliveryAreaInput.value : '',
          delivery_address: isDeliverySelected() ? deliveryAddressInput.value.trim() : '',
          payment_method: getPaymentMethod(),
          momo_phone: getPaymentMethod() === 'momo' ? momoPhoneInput.value.trim() : '',
          items: Array.from(cart.entries(), function (entry) {
            return { id: entry[0], quantity: entry[1].quantity };
          })
        };

        try {
          const response = await fetch('api/shop.php', {
            method: 'POST',
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(order)
          });
          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'We could not place your order. Please try again.');
          }

          if (
            !result
            || !result.order
            || typeof result.order.reference !== 'string'
            || typeof result.order.total !== 'number'
            || typeof result.order.delivery_fee !== 'number'
          ) {
            throw new Error('The shop returned an invalid order confirmation. Please contact the shop before trying again.');
          }

          cart.clear();
          pendingBagProductIds.clear();
          checkoutForm.reset();
          updateFulfillmentFields();
          updatePaymentFields();
          renderCart();
          checkoutStatus.replaceChildren(
            document.createTextNode(`Order ${result.order.reference} saved. Total: ${formatPrice(result.order.total)}. `),
            createWhatsAppOrderLink(order, result.order.reference)
          );
          showOrderConfirmation(order, result);
        } catch (error) {
          console.error('Submitting shop order failed:', error);
          if (error instanceof TypeError || error instanceof SyntaxError) {
            checkoutStatus.textContent = 'The live host could not save this order. It has not been recorded.';
            showOrderConfirmation(order, null);
          } else {
            checkoutStatus.textContent = error instanceof Error
              ? error.message
              : 'We could not place your order. Please try again.';
          }
        } finally {
          checkoutInProgress = false;
          renderCart();
          renderProducts(loadedProducts);
        }
      });

      fulfillmentInputs.forEach(function (input) {
        if (input.checked) {
          updateFulfillmentFields();
        }
      });
      window.addEventListener('resize', positionCartBagWidget);
      updatePaymentFields();
      positionCartBagWidget();
      renderCart();
      renderProducts(staticProducts);
      loadProducts();
    }

    // CUSTOM LINK
    $('.smoothscroll').on('click', function(event){
      var target = $(this).attr('href');
      if (!target || target.charAt(0) !== '#' || !$(target).length) {
        return;
      }

      event.preventDefault();
      $('html, body').stop().animate({
        scrollTop: $(target).offset().top
      }, 300);
    });
  
  })(window.jQuery);

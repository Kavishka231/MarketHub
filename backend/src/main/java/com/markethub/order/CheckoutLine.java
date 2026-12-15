package com.markethub.order;

import com.markethub.product.Product;

record CheckoutLine(Product product, int quantity) {
}

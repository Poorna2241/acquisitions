import crypto from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '#config/database.js';
import { carts, cartItems } from '#models/cart.model.js';
import { orders, orderItems } from '#models/order.model.js';
import { products, productVariants } from '#models/product.model.js';

const allowedTransitions = {
  pending: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled', 'refunded'],
  processing: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

const getCartDetails = async userId => {
  const [cart] = await db
    .select()
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);
  if (!cart) return [];

  return db
    .select({
      id: cartItems.id,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      productStock: products.stockQuantity,
      productActive: products.isActive,
      basePrice: products.basePrice,
      salePrice: products.salePrice,
      variantStock: productVariants.stockQuantity,
      priceAdjustment: productVariants.priceAdjustment,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cart.id));
};

const formatOrder = (order, items = []) => ({
  ...order,
  subtotal: Number(order.subtotal).toFixed(2),
  tax: Number(order.tax).toFixed(2),
  shipping: Number(order.shipping).toFixed(2),
  total: Number(order.total).toFixed(2),
  items,
});

const getOrderItems = async orderId =>
  db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      variantId: orderItems.variantId,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

export const checkout = async (userId, data, idempotencyKey) => {
  const key =
    idempotencyKey?.trim() || `checkout-${userId}-${crypto.randomUUID()}`;

  const [existing] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.idempotencyKey, key)))
    .limit(1);
  if (existing) {
    const items = await getOrderItems(existing.id);
    return { ...formatOrder(existing, items), replayed: true };
  }

  const cartRows = await getCartDetails(userId);
  if (cartRows.length === 0) throw new Error('Cart is empty');

  for (const item of cartRows) {
    if (!item.productActive) throw new Error('Product is not available');
    const stock = item.variantId ? item.variantStock : item.productStock;
    if (stock === null || item.quantity > stock) {
      throw new Error(
        `Insufficient stock for product ${item.productId}; only ${stock ?? 0} available`
      );
    }
  }

  let subtotal = 0;
  for (const item of cartRows) {
    const unitPrice =
      Number(item.salePrice ?? item.basePrice) +
      Number(item.variantId ? (item.priceAdjustment ?? 0) : 0);
    subtotal += unitPrice * item.quantity;
  }
  const tax = Number(data.tax);
  const shipping = Number(data.shipping);
  const total = subtotal + tax + shipping;

  const orderValues = {
    userId,
    status: 'pending',
    subtotal: subtotal.toFixed(2),
    tax: tax.toFixed(2),
    shipping: shipping.toFixed(2),
    total: total.toFixed(2),
    shippingAddress: data.shippingAddress,
    billingAddress: data.billingAddress || null,
    idempotencyKey: key,
  };

  const writes = [db.insert(orders).values(orderValues)];

  for (const item of cartRows) {
    if (item.variantId) {
      writes.push(
        db
          .update(productVariants)
          .set({
            stockQuantity: sql`${productVariants.stockQuantity} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, item.variantId),
              sql`${productVariants.stockQuantity} >= ${item.quantity}`
            )
          )
      );
    } else {
      writes.push(
        db
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(products.id, item.productId),
              sql`${products.stockQuantity} >= ${item.quantity}`
            )
          )
      );
    }
  }

  for (const item of cartRows) {
    const unitPrice =
      Number(item.salePrice ?? item.basePrice) +
      Number(item.variantId ? (item.priceAdjustment ?? 0) : 0);
    writes.push(
      db.insert(orderItems).values({
        orderId: sql`(SELECT id FROM orders WHERE idempotency_key = ${key})`,
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: item.quantity,
        unitPrice: unitPrice.toFixed(2),
        lineTotal: (unitPrice * item.quantity).toFixed(2),
      })
    );
  }

  writes.push(
    db
      .delete(cartItems)
      .where(
        eq(
          cartItems.cartId,
          sql`(SELECT id FROM carts WHERE user_id = ${userId})`
        )
      )
  );

  if (typeof db.batch === 'function') {
    await db.batch(writes);
  } else {
    await db.transaction(async _tx => {
      for (const query of writes) await query;
    });
  }

  const [created] = await db
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, key))
    .limit(1);
  const items = await getOrderItems(created.id);
  return { ...formatOrder(created, items), replayed: false };
};

export const getUserOrders = async userId => {
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(sql`${orders.createdAt} DESC`);

  const result = [];
  for (const order of userOrders) {
    result.push(formatOrder(order, await getOrderItems(order.id)));
  }
  return result;
};

export const getOrderById = async (orderId, userId, role) => {
  const condition =
    role === 'admin'
      ? eq(orders.id, orderId)
      : and(eq(orders.id, orderId), eq(orders.userId, userId));
  const [order] = await db.select().from(orders).where(condition).limit(1);
  if (!order) return null;
  return formatOrder(order, await getOrderItems(order.id));
};

export const updateOrderStatus = async (
  orderId,
  nextStatus,
  userId = null,
  role = 'admin'
) => {
  const condition =
    role === 'admin'
      ? eq(orders.id, orderId)
      : and(eq(orders.id, orderId), eq(orders.userId, userId));
  const [order] = await db.select().from(orders).where(condition).limit(1);
  if (!order) throw new Error('Order not found');

  if (!allowedTransitions[order.status].includes(nextStatus)) {
    throw new Error(
      `Invalid status transition from ${order.status} to ${nextStatus}`
    );
  }

  const restock =
    (nextStatus === 'cancelled' || nextStatus === 'refunded') &&
    order.status !== 'cancelled' &&
    order.status !== 'refunded';

  const items = await getOrderItems(orderId);
  const writes = [
    db
      .update(orders)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId)),
  ];

  if (restock) {
    for (const item of items) {
      if (item.variantId) {
        writes.push(
          db
            .update(productVariants)
            .set({
              stockQuantity: sql`${productVariants.stockQuantity} + ${item.quantity}`,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, item.variantId))
        );
      } else {
        writes.push(
          db
            .update(products)
            .set({
              stockQuantity: sql`${products.stockQuantity} + ${item.quantity}`,
              updatedAt: new Date(),
            })
            .where(eq(products.id, item.productId))
        );
      }
    }
  }

  if (typeof db.batch === 'function') {
    await db.batch(writes);
  } else {
    await db.transaction(async _tx => {
      for (const query of writes) await query;
    });
  }

  return getOrderById(orderId, userId, role);
};

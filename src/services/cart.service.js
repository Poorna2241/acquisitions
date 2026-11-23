import crypto from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '#config/database.js';
import { carts, cartItems } from '#models/cart.model.js';
import { products, productVariants } from '#models/product.model.js';

export const GUEST_CART_COOKIE = 'guest_cart_id';

export const createGuestCartId = () => crypto.randomUUID();

const itemKey = item =>
  `${item.productId}:${item.variantId === null ? 'base' : item.variantId}`;

const findCart = async (identity, executor = db) => {
  const condition = identity.userId
    ? eq(carts.userId, identity.userId)
    : eq(carts.guestId, identity.guestId);
  const [cart] = await executor.select().from(carts).where(condition).limit(1);
  return cart || null;
};

export const getOrCreateCart = async (identity, executor = db) => {
  if (!identity.userId && !identity.guestId) {
    throw new Error('Cart identity required');
  }

  const existing = await findCart(identity, executor);
  if (existing) return existing;

  const values = identity.userId
    ? { userId: identity.userId, guestId: null }
    : { userId: null, guestId: identity.guestId };
  const [cart] = await executor.insert(carts).values(values).returning();
  return cart;
};

export const ensureCartIdentity = (req, res) => {
  if (req.user?.id) {
    return {
      userId: req.user.id,
      guestId: req.cookies?.[GUEST_CART_COOKIE] || null,
    };
  }

  let guestId = req.cookies?.[GUEST_CART_COOKIE];
  if (!guestId) {
    guestId = createGuestCartId();
    res.cookie(GUEST_CART_COOKIE, guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
  return { userId: null, guestId };
};

const getCartItems = async cartId => {
  const rows = await db
    .select({
      id: cartItems.id,
      cartId: cartItems.cartId,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      productTitle: products.title,
      productSlug: products.slug,
      productBasePrice: products.basePrice,
      productSalePrice: products.salePrice,
      productStock: products.stockQuantity,
      productActive: products.isActive,
      variantTitle: productVariants.title,
      variantSku: productVariants.sku,
      variantAttributes: productVariants.attributes,
      variantAdjustment: productVariants.priceAdjustment,
      variantStock: productVariants.stockQuantity,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId));

  return rows;
};

export const formatCart = rows => {
  const items = rows.map(row => {
    const basePrice = Number(row.productSalePrice ?? row.productBasePrice);
    const unitPrice = basePrice + Number(row.variantAdjustment ?? 0);
    let variant = null;
    if (row.variantId) {
      variant = {
        title: row.variantTitle,
        sku: row.variantSku,
        attributes: row.variantAttributes,
      };
    }
    return {
      id: row.id,
      productId: row.productId,
      variantId: row.variantId,
      quantity: row.quantity,
      product: {
        title: row.productTitle,
        slug: row.productSlug,
        isActive: row.productActive,
      },
      variant,
      unitPrice: unitPrice.toFixed(2),
      lineTotal: (unitPrice * row.quantity).toFixed(2),
    };
  });

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal), 0);

  return {
    items,
    itemCount,
    subtotal: subtotal.toFixed(2),
  };
};

export const getCart = async identity => {
  const cart = await getOrCreateCart(identity);
  const rows = await getCartItems(cart.id);
  return { id: cart.id, ...formatCart(rows) };
};

const resolveStockItem = async (productId, variantId) => {
  if (variantId) {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, productId)
        )
      )
      .limit(1);
    if (!variant) throw new Error('Product variant not found');
    return { active: true, stock: variant.stockQuantity };
  }

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) throw new Error('Product not found');
  return { active: product.isActive, stock: product.stockQuantity };
};

export const addCartItem = async (identity, data) => {
  const cart = await getOrCreateCart(identity);
  const stockItem = await resolveStockItem(data.productId, data.variantId);
  if (!stockItem.active) throw new Error('Product is not available');
  if (stockItem.stock < data.quantity) {
    throw new Error(`Only ${stockItem.stock} items are in stock`);
  }

  const existingConditions = [
    eq(cartItems.cartId, cart.id),
    eq(cartItems.productId, data.productId),
  ];
  if (data.variantId) {
    existingConditions.push(eq(cartItems.variantId, data.variantId));
  } else {
    existingConditions.push(isNull(cartItems.variantId));
  }

  const [existing] = await db
    .select()
    .from(cartItems)
    .where(and(...existingConditions))
    .limit(1);

  if (existing) {
    const quantity = existing.quantity + data.quantity;
    if (quantity > stockItem.stock) {
      throw new Error(`Only ${stockItem.stock} items are in stock`);
    }
    await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({
      cartId: cart.id,
      productId: data.productId,
      variantId: data.variantId || null,
      quantity: data.quantity,
    });
  }

  return getCart(identity);
};

export const updateCartItem = async (identity, itemId, quantity) => {
  const cart = await getOrCreateCart(identity);
  const [item] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
    .limit(1);
  if (!item) throw new Error('Cart item not found');

  const stockItem = await resolveStockItem(item.productId, item.variantId);
  if (!stockItem.active) throw new Error('Product is not available');
  if (quantity > stockItem.stock) {
    throw new Error(`Only ${stockItem.stock} items are in stock`);
  }

  await db
    .update(cartItems)
    .set({ quantity, updatedAt: new Date() })
    .where(eq(cartItems.id, item.id));
  return getCart(identity);
};

export const removeCartItem = async (identity, itemId) => {
  const cart = await getOrCreateCart(identity);
  const result = await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
    .returning();
  if (result.length === 0) throw new Error('Cart item not found');
  return getCart(identity);
};

export const clearCart = async identity => {
  const cart = await getOrCreateCart(identity);
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  return getCart(identity);
};

export const mergeGuestCart = async (userId, guestId) => {
  if (!guestId) return null;

  const guestCart = await findCart({ userId: null, guestId });
  if (!guestCart) return null;

  const guestItems = await getCartItems(guestCart.id);
  if (guestItems.length === 0) {
    await db.delete(carts).where(eq(carts.id, guestCart.id));
    return getCart({ userId, guestId: null });
  }

  const userCart = await getOrCreateCart({ userId, guestId: null });
  const userItems = await getCartItems(userCart.id);
  const merged = new Map();

  for (const item of userItems) {
    merged.set(itemKey(item), { ...item, quantity: item.quantity });
  }

  for (const guestItem of guestItems) {
    const key = itemKey(guestItem);
    const stock = guestItem.variantId
      ? guestItem.variantStock
      : guestItem.productStock;
    const existing = merged.get(key);
    const quantity = existing
      ? existing.quantity + guestItem.quantity
      : guestItem.quantity;
    merged.set(key, {
      ...guestItem,
      id: existing?.id,
      quantity: Math.min(quantity, stock),
    });
  }

  const writes = [];
  for (const item of merged.values()) {
    if (item.id) {
      writes.push(
        db
          .update(cartItems)
          .set({ quantity: item.quantity, updatedAt: new Date() })
          .where(eq(cartItems.id, item.id))
      );
    } else {
      writes.push(
        db.insert(cartItems).values({
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })
      );
    }
  }
  writes.push(db.delete(cartItems).where(eq(cartItems.cartId, guestCart.id)));
  writes.push(db.delete(carts).where(eq(carts.id, guestCart.id)));

  if (typeof db.batch === 'function') {
    await db.batch(writes);
  } else if (typeof db.transaction === 'function') {
    await db.transaction(async _tx => {
      for (const query of writes) {
        await query;
      }
    });
  } else {
    for (const query of writes) await query;
  }

  return getCart({ userId, guestId: null });
};

export const mergeCart = mergeGuestCart;

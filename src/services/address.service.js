import { and, desc, eq } from 'drizzle-orm';
import { db } from '#config/database.js';
import { addresses } from '#models/address.model.js';

const executeAtomically = async queries => {
  if (typeof db.batch === 'function') {
    return db.batch(queries);
  }
  throw new Error('Database driver does not support atomic address updates');
};

const findAddress = async (userId, id, type) => {
  const conditions = [eq(addresses.userId, userId), eq(addresses.id, id)];
  if (type) conditions.push(eq(addresses.type, type));
  const [address] = await db
    .select()
    .from(addresses)
    .where(and(...conditions))
    .limit(1);
  return address || null;
};

const clearDefaultForType = (userId, type) =>
  db
    .update(addresses)
    .set({ isDefault: false, updatedAt: new Date() })
    .where(
      and(
        eq(addresses.userId, userId),
        eq(addresses.type, type),
        eq(addresses.isDefault, true)
      )
    );

export const getAddresses = async (userId, type) => {
  const conditions = [eq(addresses.userId, userId)];
  if (type) conditions.push(eq(addresses.type, type));
  return db
    .select()
    .from(addresses)
    .where(and(...conditions))
    .orderBy(desc(addresses.createdAt));
};

export const getAddressById = findAddress;

export const getDefaultAddress = async (userId, type) => {
  const [address] = await db
    .select()
    .from(addresses)
    .where(
      and(
        eq(addresses.userId, userId),
        eq(addresses.type, type),
        eq(addresses.isDefault, true)
      )
    )
    .limit(1);
  return address || null;
};

export const setDefaultAddress = async (userId, id) => {
  const address = await findAddress(userId, id);
  if (!address) return null;

  await executeAtomically([
    clearDefaultForType(userId, address.type),
    db
      .update(addresses)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(and(eq(addresses.userId, userId), eq(addresses.id, id))),
  ]);
  return findAddress(userId, id);
};

export const createAddress = async (userId, data) => {
  if (data.isDefault) {
    await executeAtomically([
      clearDefaultForType(userId, data.type),
      db.insert(addresses).values({ ...data, userId }),
    ]);
    return getDefaultAddress(userId, data.type);
  }

  const [address] = await db
    .insert(addresses)
    .values({ ...data, userId })
    .returning();
  return address;
};

export const updateAddress = async (userId, id, data) => {
  const current = await findAddress(userId, id);
  if (!current) return null;

  const becomesDefault =
    data.isDefault === true ||
    (data.type !== undefined &&
      data.type !== current.type &&
      current.isDefault);
  if (becomesDefault) {
    const type = data.type || current.type;
    await executeAtomically([
      clearDefaultForType(userId, type),
      db
        .update(addresses)
        .set({ ...data, isDefault: true, updatedAt: new Date() })
        .where(and(eq(addresses.userId, userId), eq(addresses.id, id))),
    ]);
    return findAddress(userId, id);
  }

  const [address] = await db
    .update(addresses)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(addresses.userId, userId), eq(addresses.id, id)))
    .returning();
  return address || null;
};

export const deleteAddress = async (userId, id) => {
  const deleted = await db
    .delete(addresses)
    .where(and(eq(addresses.userId, userId), eq(addresses.id, id)))
    .returning({ id: addresses.id });
  return deleted.length > 0;
};

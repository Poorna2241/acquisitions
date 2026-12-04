import {
  check,
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './user.model.js';
import { orders } from './order.model.js';
import { products } from './product.model.js';

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    verifiedOrderId: integer('verified_order_id').references(() => orders.id, {
      onDelete: 'set null',
    }),
    verifiedPurchase: boolean('verified_purchase').default(false).notNull(),
    rating: integer('rating').notNull(),
    title: varchar('title', { length: 150 }),
    body: text('body').notNull(),
    status: varchar('status', { length: 20 }).default('pending').notNull(),
    moderatedBy: integer('moderated_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    moderatedAt: timestamp('moderated_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => [
    uniqueIndex('reviews_user_product_idx').on(table.userId, table.productId),
    index('reviews_product_status_created_idx').on(
      table.productId,
      table.status,
      table.createdAt
    ),
    index('reviews_user_id_idx').on(table.userId),
    check('reviews_rating_valid', sql`rating BETWEEN 1 AND 5`),
    check(
      'reviews_status_valid',
      sql`status IN ('pending','approved','rejected')`
    ),
  ]
);

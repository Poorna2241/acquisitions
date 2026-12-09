import 'dotenv/config';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '#config/database.js';
import { users } from '#models/user.model.js';
import { categories } from '#models/category.model.js';
import { brands } from '#models/brand.model.js';
import { products, productVariants } from '#models/product.model.js';
import { addresses } from '#models/address.model.js';
import { reviews } from '#models/review.model.js';
import { hashPassword } from '#services/auth.service.js';

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Demo1234!';

const seedUsers = async passwordHash => {
  const userSpecs = [
    {
      name: 'Demo Customer',
      email: 'demo@acquisitions.shop',
      role: 'customer',
    },
    {
      name: 'Studio Vendor',
      email: 'vendor@acquisitions.shop',
      role: 'vendor',
    },
    {
      name: 'Store Admin',
      email: 'admin@acquisitions.shop',
      role: 'admin',
    },
    {
      name: 'Clara Vance',
      email: 'clara@acquisitions.shop',
      role: 'customer',
    },
    {
      name: 'Marcus Reed',
      email: 'marcus@acquisitions.shop',
      role: 'customer',
    },
  ];

  const byEmail = new Map();
  for (const spec of userSpecs) {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, spec.email))
      .limit(1);

    if (existing) {
      byEmail.set(spec.email, existing);
      continue;
    }

    const [created] = await db
      .insert(users)
      .values({
        name: spec.name,
        email: spec.email,
        password: passwordHash,
        role: spec.role,
      })
      .returning();
    byEmail.set(spec.email, created);
  }

  return byEmail;
};

const seedDemoAddress = async demoUserId => {
  const existing = await db
    .select({ id: addresses.id })
    .from(addresses)
    .where(eq(addresses.userId, demoUserId))
    .limit(1);

  if (existing.length > 0) return;

  await db.insert(addresses).values({
    userId: demoUserId,
    type: 'shipping',
    name: 'Demo Customer',
    line1: '248 Mercer Street, Apt 4B',
    city: 'New York',
    state: 'NY',
    postalCode: '10012',
    country: 'US',
    phone: '+1 212 555 0148',
    isDefault: true,
  });
};

const seedCategories = async () => {
  const categorySpecs = [
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Tactile objects and calm accents for daily living spaces.',
    },
    {
      name: 'Tableware & Kitchen',
      slug: 'tableware-kitchen',
      description: 'Stoneware vessels, pour-over tools, and dining essentials.',
    },
    {
      name: 'Stationery & Desk',
      slug: 'stationery-desk',
      description:
        'Refillable pens, brass organizers, and tactile paper goods.',
    },
    {
      name: 'Lighting',
      slug: 'lighting',
      description: 'Warm ambient lamps designed for quiet corners.',
    },
    {
      name: 'Textiles',
      slug: 'textiles',
      description: 'Washed linen throws, kitchen towels, and woven cotton.',
    },
  ];

  const bySlug = new Map();
  for (const spec of categorySpecs) {
    const [existing] = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, spec.slug))
      .limit(1);

    if (existing) {
      bySlug.set(spec.slug, existing);
      continue;
    }

    const [created] = await db.insert(categories).values(spec).returning();
    bySlug.set(spec.slug, created);
  }

  return bySlug;
};

const seedBrands = async () => {
  const brandSpecs = [
    {
      name: 'Hasami Clay',
      slug: 'hasami-clay',
      description:
        'Small-batch Japanese porcelain and raw stoneware fired in Nagasaki.',
      website: 'https://example.com/hasami-clay',
    },
    {
      name: 'Atelier Nord',
      slug: 'atelier-nord',
      description: 'Scandinavian architectural lighting and solid oak pieces.',
      website: 'https://example.com/atelier-nord',
    },
    {
      name: 'Kinto Studio',
      slug: 'kinto-studio',
      description: 'Balanced coffee rituals and quiet glassware.',
      website: 'https://example.com/kinto-studio',
    },
    {
      name: 'Paper & Co',
      slug: 'paper-co',
      description: 'Archival notebooks, machined brass pens, and desk tools.',
      website: 'https://example.com/paper-co',
    },
    {
      name: 'Solstice Goods',
      slug: 'solstice-goods',
      description: 'European flax linen and natural botanical home care.',
      website: 'https://example.com/solstice-goods',
    },
  ];

  const bySlug = new Map();
  for (const spec of brandSpecs) {
    const [existing] = await db
      .select()
      .from(brands)
      .where(eq(brands.slug, spec.slug))
      .limit(1);

    if (existing) {
      bySlug.set(spec.slug, existing);
      continue;
    }

    const [created] = await db.insert(brands).values(spec).returning();
    bySlug.set(spec.slug, created);
  }

  return bySlug;
};

const seedProducts = async ({ categoryMap, brandMap, vendorId }) => {
  const productSpecs = [
    {
      title: 'Fluted Stoneware Pour-Over Carafe',
      slug: 'fluted-stoneware-pour-over-carafe',
      description:
        'Wheel-thrown stoneware dripper and matching 500ml carafe finished in a matte mineral glaze for slow morning coffee.',
      categorySlug: 'tableware-kitchen',
      brandSlug: 'hasami-clay',
      basePrice: '68.00',
      salePrice: '58.00',
      sku: 'HC-CARAFE-01',
      stockQuantity: 18,
      variants: [
        {
          sku: 'HC-CARAFE-01-ASH',
          title: 'Ash Glaze (500ml)',
          attributes: { finish: 'Ash Glaze', capacity: '500ml' },
          priceAdjustment: '0.00',
          stockQuantity: 10,
        },
        {
          sku: 'HC-CARAFE-01-BLACK',
          title: 'Charcoal Clay (500ml)',
          attributes: { finish: 'Charcoal Clay', capacity: '500ml' },
          priceAdjustment: '6.00',
          stockQuantity: 8,
        },
      ],
    },
    {
      title: 'Amber Glass Bedside Table Lamp',
      slug: 'amber-glass-bedside-table-lamp',
      description:
        'Mouth-blown amber opal shade paired with a brushed brass rotary dimmer base and braided linen cord.',
      categorySlug: 'lighting',
      brandSlug: 'atelier-nord',
      basePrice: '185.00',
      salePrice: null,
      sku: 'AN-LAMP-02',
      stockQuantity: 9,
      variants: [
        {
          sku: 'AN-LAMP-02-AMBER',
          title: 'Warm Amber / Brushed Brass',
          attributes: { shade: 'Warm Amber', base: 'Brushed Brass' },
          priceAdjustment: '0.00',
          stockQuantity: 6,
        },
        {
          sku: 'AN-LAMP-02-MILK',
          title: 'Milk Opal / Smoked Bronze',
          attributes: { shade: 'Milk Opal', base: 'Smoked Bronze' },
          priceAdjustment: '15.00',
          stockQuantity: 3,
        },
      ],
    },
    {
      title: 'Heavyweight Washed Linen Throw',
      slug: 'heavyweight-washed-linen-throw',
      description:
        'Stone-washed 100% Baltic flax blanket with soft fringed edges. Breathable in summer, comforting through winter.',
      categorySlug: 'textiles',
      brandSlug: 'solstice-goods',
      basePrice: '128.00',
      salePrice: '104.00',
      sku: 'SG-LINEN-03',
      stockQuantity: 14,
      variants: [
        {
          sku: 'SG-LINEN-03-OAT',
          title: 'Oatmeal (140 x 200cm)',
          attributes: { color: 'Oatmeal', size: '140 x 200cm' },
          priceAdjustment: '0.00',
          stockQuantity: 9,
        },
        {
          sku: 'SG-LINEN-03-SAGE',
          title: 'Moss Sage (140 x 200cm)',
          attributes: { color: 'Moss Sage', size: '140 x 200cm' },
          priceAdjustment: '0.00',
          stockQuantity: 5,
        },
      ],
    },
    {
      title: 'Machined Solid Brass Rollerball Pen',
      slug: 'machined-solid-brass-rollerball-pen',
      description:
        'Precision-turned raw brass barrel that develops a rich natural patina over years of daily notes and sketches.',
      categorySlug: 'stationery-desk',
      brandSlug: 'paper-co',
      basePrice: '54.00',
      salePrice: null,
      sku: 'PC-BRASS-04',
      stockQuantity: 32,
      variants: [],
    },
    {
      title: 'Ribbed Borosilicate Water Pitcher',
      slug: 'ribbed-borosilicate-water-pitcher',
      description:
        'Lightweight heat-resistant glass carafe with an integrated stainless pour filter for iced tea or citrus water.',
      categorySlug: 'tableware-kitchen',
      brandSlug: 'kinto-studio',
      basePrice: '42.00',
      salePrice: null,
      sku: 'KS-PITCHER-05',
      stockQuantity: 25,
      variants: [],
    },
    {
      title: 'Turned White Oak Incense Holder',
      slug: 'turned-white-oak-incense-holder',
      description:
        'Minimal solid oak ash catcher with a removable brass insert, shaped on a lathe and finished in natural beeswax.',
      categorySlug: 'home-living',
      brandSlug: 'atelier-nord',
      basePrice: '34.00',
      salePrice: '28.00',
      sku: 'AN-OAK-06',
      stockQuantity: 21,
      variants: [],
    },
    {
      title: 'Lay-Flat Thread-Bound Studio Notebook',
      slug: 'lay-flat-thread-bound-studio-notebook',
      description:
        '192 pages of fountain-pen-friendly 100gsm Japanese cream paper wrapped in bookcloth that opens completely flat.',
      categorySlug: 'stationery-desk',
      brandSlug: 'paper-co',
      basePrice: '24.00',
      salePrice: null,
      sku: 'PC-NOTE-07',
      stockQuantity: 45,
      variants: [
        {
          sku: 'PC-NOTE-07-DOT',
          title: 'Dot Grid — Forest Cloth',
          attributes: { ruling: 'Dot Grid', cover: 'Forest Cloth' },
          priceAdjustment: '0.00',
          stockQuantity: 25,
        },
        {
          sku: 'PC-NOTE-07-BLANK',
          title: 'Blank — Natural Linen',
          attributes: { ruling: 'Blank', cover: 'Natural Linen' },
          priceAdjustment: '2.00',
          stockQuantity: 20,
        },
      ],
    },
    {
      title: 'Stackable Ceramic Espresso Cups (Set of 2)',
      slug: 'stackable-ceramic-espresso-cups',
      description:
        'Tactile unglazed foot with a satin interior glaze that retains warmth for morning espresso or cortado.',
      categorySlug: 'tableware-kitchen',
      brandSlug: 'hasami-clay',
      basePrice: '38.00',
      salePrice: null,
      sku: 'HC-ESPRESSO-08',
      stockQuantity: 16,
      variants: [],
    },
    {
      title: 'Portable Rechargeable Brass Lantern',
      slug: 'portable-rechargeable-brass-lantern',
      description:
        'Cordless warm-LED table lantern with three dimming levels and up to 24 hours of battery life for patio or desk.',
      categorySlug: 'lighting',
      brandSlug: 'kinto-studio',
      basePrice: '112.00',
      salePrice: '95.00',
      sku: 'KS-LANTERN-09',
      stockQuantity: 11,
      variants: [],
    },
    {
      title: 'Waffle-Weave Organic Cotton Bath Towel',
      slug: 'waffle-weave-organic-cotton-bath-towel',
      description:
        'Quick-drying honeycomb weave loomed from GOTS-certified organic Turkish cotton with a sewn hanging loop.',
      categorySlug: 'textiles',
      brandSlug: 'solstice-goods',
      basePrice: '46.00',
      salePrice: null,
      sku: 'SG-TOWEL-10',
      stockQuantity: 27,
      variants: [],
    },
    {
      title: 'Matte Ceramic Architectural Vase',
      slug: 'matte-ceramic-architectural-vase',
      description:
        'Sculptural narrow-neck vessel designed for single dried stems, olive branches, or quiet shelf display.',
      categorySlug: 'home-living',
      brandSlug: 'hasami-clay',
      basePrice: '76.00',
      salePrice: null,
      sku: 'HC-VASE-11',
      stockQuantity: 12,
      variants: [],
    },
    {
      title: 'Cast Iron Desk Paperweight & Tray',
      slug: 'cast-iron-desk-paperweight-tray',
      description:
        'Sand-cast iron valet tray for fountain pens, keys, and daily pocket essentials. Next batch arriving soon.',
      categorySlug: 'stationery-desk',
      brandSlug: 'atelier-nord',
      basePrice: '62.00',
      salePrice: null,
      sku: 'AN-TRAY-12',
      stockQuantity: 0,
      variants: [],
    },
  ];

  const bySlug = new Map();
  for (const spec of productSpecs) {
    const category = categoryMap.get(spec.categorySlug);
    const brand = brandMap.get(spec.brandSlug);
    const [existing] = await db
      .select()
      .from(products)
      .where(eq(products.slug, spec.slug))
      .limit(1);

    let product = existing;
    if (!product) {
      const [created] = await db
        .insert(products)
        .values({
          title: spec.title,
          slug: spec.slug,
          description: spec.description,
          categoryId: category.id,
          brandId: brand.id,
          vendorId,
          basePrice: spec.basePrice,
          salePrice: spec.salePrice,
          sku: spec.sku,
          stockQuantity: spec.stockQuantity,
          images: [],
          isActive: true,
        })
        .returning();
      product = created;
    }

    for (const variantSpec of spec.variants) {
      const [existingVariant] = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.sku, variantSpec.sku))
        .limit(1);
      if (!existingVariant) {
        await db.insert(productVariants).values({
          productId: product.id,
          sku: variantSpec.sku,
          title: variantSpec.title,
          attributes: variantSpec.attributes,
          priceAdjustment: variantSpec.priceAdjustment,
          stockQuantity: variantSpec.stockQuantity,
        });
      }
    }

    bySlug.set(spec.slug, product);
  }

  return bySlug;
};

const seedReviews = async ({ productMap, reviewerMap, adminId }) => {
  const reviewSpecs = [
    {
      productSlug: 'fluted-stoneware-pour-over-carafe',
      reviewerEmail: 'clara@acquisitions.shop',
      rating: 5,
      title: 'Balanced pour every morning',
      body: 'The matte stoneware holds heat surprisingly well and looks calm on the counter.',
      verifiedPurchase: true,
    },
    {
      productSlug: 'fluted-stoneware-pour-over-carafe',
      reviewerEmail: 'marcus@acquisitions.shop',
      rating: 4,
      title: 'Great texture and weight',
      body: 'Clean spout with zero drips. Slightly heavier than glass, which makes it feel sturdy.',
      verifiedPurchase: false,
    },
    {
      productSlug: 'amber-glass-bedside-table-lamp',
      reviewerEmail: 'clara@acquisitions.shop',
      rating: 5,
      title: 'Warm evening glow',
      body: 'The brass dimmer goes really low for late-night reading without feeling harsh.',
      verifiedPurchase: true,
    },
    {
      productSlug: 'heavyweight-washed-linen-throw',
      reviewerEmail: 'marcus@acquisitions.shop',
      rating: 5,
      title: 'Softens after the first wash',
      body: 'Substantial weave without feeling stiff. The sage tone is understated and natural.',
      verifiedPurchase: true,
    },
    {
      productSlug: 'machined-solid-brass-rollerball-pen',
      reviewerEmail: 'clara@acquisitions.shop',
      rating: 5,
      title: 'Effortless weight in hand',
      body: 'Already developing a subtle patina after two weeks at my desk.',
      verifiedPurchase: true,
    },
    {
      productSlug: 'lay-flat-thread-bound-studio-notebook',
      reviewerEmail: 'marcus@acquisitions.shop',
      rating: 5,
      title: 'Zero bleed-through',
      body: 'Tested with both rollerball and wet fountain pen nibs—stays crisp and lies flat.',
      verifiedPurchase: false,
    },
  ];

  const touchedProductIds = new Set();
  for (const spec of reviewSpecs) {
    const product = productMap.get(spec.productSlug);
    const reviewer = reviewerMap.get(spec.reviewerEmail);
    if (!product || !reviewer) continue;

    const [existing] = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(eq(reviews.productId, product.id), eq(reviews.userId, reviewer.id))
      )
      .limit(1);

    if (!existing) {
      await db.insert(reviews).values({
        productId: product.id,
        userId: reviewer.id,
        rating: spec.rating,
        title: spec.title,
        body: spec.body,
        verifiedPurchase: spec.verifiedPurchase,
        status: 'approved',
        moderatedBy: adminId,
        moderatedAt: new Date(),
      });
    }
    touchedProductIds.add(product.id);
  }

  for (const productId of touchedProductIds) {
    await db
      .update(products)
      .set({
        averageRating: sql`(
          SELECT COALESCE(AVG(${reviews.rating}), 0)::numeric(3, 2)
          FROM ${reviews}
          WHERE ${reviews.productId} = ${productId}
            AND ${reviews.status} = 'approved'
        )`,
        reviewCount: sql`(
          SELECT COUNT(*)::int
          FROM ${reviews}
          WHERE ${reviews.productId} = ${productId}
            AND ${reviews.status} = 'approved'
        )`,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId));
  }
};

const run = async () => {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const userMap = await seedUsers(passwordHash);
  const demoCustomer = userMap.get('demo@acquisitions.shop');
  const demoVendor = userMap.get('vendor@acquisitions.shop');
  const demoAdmin = userMap.get('admin@acquisitions.shop');

  await seedDemoAddress(demoCustomer.id);
  const categoryMap = await seedCategories();
  const brandMap = await seedBrands();
  const productMap = await seedProducts({
    categoryMap,
    brandMap,
    vendorId: demoVendor.id,
  });
  await seedReviews({
    productMap,
    reviewerMap: userMap,
    adminId: demoAdmin.id,
  });

  console.log('Seeded demo database successfully:');
  console.log(`- Users: ${userMap.size}`);
  console.log(`- Categories: ${categoryMap.size}`);
  console.log(`- Brands: ${brandMap.size}`);
  console.log(`- Products: ${productMap.size}`);
};

run()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  });

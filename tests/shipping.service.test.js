import { calculateShippingFee } from '#services/shipping.service.js';

describe('Shipping fee calculation hook', () => {
  const originalFlatRate = process.env.SHIPPING_FLAT_RATE;
  const originalFreeCountries = process.env.SHIPPING_FREE_COUNTRIES;

  afterEach(() => {
    if (originalFlatRate === undefined) {
      delete process.env.SHIPPING_FLAT_RATE;
    } else {
      process.env.SHIPPING_FLAT_RATE = originalFlatRate;
    }

    if (originalFreeCountries === undefined) {
      delete process.env.SHIPPING_FREE_COUNTRIES;
    } else {
      process.env.SHIPPING_FREE_COUNTRIES = originalFreeCountries;
    }
  });

  it('uses the configured flat rate for saved-address checkouts', async () => {
    process.env.SHIPPING_FLAT_RATE = '7.50';
    process.env.SHIPPING_FREE_COUNTRIES = '';

    await expect(
      calculateShippingFee({
        address: { country: 'Sri Lanka' },
        subtotal: 100,
        items: [],
      })
    ).resolves.toBe(7.5);
  });

  it('supports destinations configured for free shipping', async () => {
    process.env.SHIPPING_FLAT_RATE = '7.50';
    process.env.SHIPPING_FREE_COUNTRIES = ' Sri Lanka, US ';

    await expect(
      calculateShippingFee({
        address: { country: 'sri lanka' },
        subtotal: 100,
        items: [],
      })
    ).resolves.toBe(0);
  });

  it('rejects invalid shipping-rate configuration', async () => {
    process.env.SHIPPING_FLAT_RATE = '-1';

    await expect(
      calculateShippingFee({ address: { country: 'US' } })
    ).rejects.toThrow('SHIPPING_FLAT_RATE must be a non-negative number');
  });
});

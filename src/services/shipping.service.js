export const calculateShippingFee = async ({ address }) => {
  const configuredRate = Number(process.env.SHIPPING_FLAT_RATE ?? 0);
  if (!Number.isFinite(configuredRate) || configuredRate < 0) {
    throw new Error('SHIPPING_FLAT_RATE must be a non-negative number');
  }

  const freeCountries = (process.env.SHIPPING_FREE_COUNTRIES || '')
    .split(',')
    .map(country => country.trim().toLowerCase())
    .filter(Boolean);
  if (freeCountries.includes(address.country.trim().toLowerCase())) return 0;

  return configuredRate;
};

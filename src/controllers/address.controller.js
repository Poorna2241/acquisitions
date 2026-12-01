import logger from '#config/logger.js';
import { formatValidationError } from '#utils/format.js';
import {
  createAddress,
  deleteAddress,
  getAddressById,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from '#services/address.service.js';
import {
  addressIdSchema,
  addressQuerySchema,
  createAddressSchema,
  updateAddressSchema,
} from '#validations/address.validation.js';

const invalidRequest = (res, error) =>
  res.status(400).json({
    error: 'Validation failed',
    details: formatValidationError(error),
  });

export const getAddressesHandler = async (req, res) => {
  const validation = addressQuerySchema.safeParse(req.query);
  if (!validation.success) return invalidRequest(res, validation.error);

  try {
    const addresses = await getAddresses(req.user.id, validation.data.type);
    return res
      .status(200)
      .json({ message: 'Addresses retrieved successfully', addresses });
  } catch (error) {
    logger.error('Failed to retrieve addresses', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAddressHandler = async (req, res) => {
  const params = addressIdSchema.safeParse(req.params);
  if (!params.success) return invalidRequest(res, params.error);

  try {
    const address = await getAddressById(req.user.id, params.data.id);
    if (!address) return res.status(404).json({ error: 'Address not found' });
    return res
      .status(200)
      .json({ message: 'Address retrieved successfully', address });
  } catch (error) {
    logger.error('Failed to retrieve address', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createAddressHandler = async (req, res) => {
  const validation = createAddressSchema.safeParse(req.body);
  if (!validation.success) return invalidRequest(res, validation.error);

  try {
    const address = await createAddress(req.user.id, validation.data);
    return res
      .status(201)
      .json({ message: 'Address created successfully', address });
  } catch (error) {
    logger.error('Failed to create address', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAddressHandler = async (req, res) => {
  const params = addressIdSchema.safeParse(req.params);
  const body = updateAddressSchema.safeParse(req.body);
  if (!params.success || !body.success) {
    return invalidRequest(res, !params.success ? params.error : body.error);
  }

  try {
    const address = await updateAddress(req.user.id, params.data.id, body.data);
    if (!address) return res.status(404).json({ error: 'Address not found' });
    return res
      .status(200)
      .json({ message: 'Address updated successfully', address });
  } catch (error) {
    logger.error('Failed to update address', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const setDefaultAddressHandler = async (req, res) => {
  const params = addressIdSchema.safeParse(req.params);
  if (!params.success) return invalidRequest(res, params.error);

  try {
    const address = await setDefaultAddress(req.user.id, params.data.id);
    if (!address) return res.status(404).json({ error: 'Address not found' });
    return res
      .status(200)
      .json({ message: 'Default address updated successfully', address });
  } catch (error) {
    logger.error('Failed to set default address', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAddressHandler = async (req, res) => {
  const params = addressIdSchema.safeParse(req.params);
  if (!params.success) return invalidRequest(res, params.error);

  try {
    const deleted = await deleteAddress(req.user.id, params.data.id);
    if (!deleted) return res.status(404).json({ error: 'Address not found' });
    return res.status(204).end();
  } catch (error) {
    logger.error('Failed to delete address', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

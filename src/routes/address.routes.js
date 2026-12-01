import express from 'express';
import { authenticate } from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';
import {
  createAddressHandler,
  deleteAddressHandler,
  getAddressHandler,
  getAddressesHandler,
  setDefaultAddressHandler,
  updateAddressHandler,
} from '#controllers/address.controller.js';

const router = express.Router();
router.use(authenticate, requirePermission('addresses:manage'));

router.get('/', getAddressesHandler);
router.post('/', createAddressHandler);
router.get('/:id', getAddressHandler);
router.patch('/:id', updateAddressHandler);
router.put('/:id', updateAddressHandler);
router.put('/:id/default', setDefaultAddressHandler);
router.delete('/:id', deleteAddressHandler);

export default router;

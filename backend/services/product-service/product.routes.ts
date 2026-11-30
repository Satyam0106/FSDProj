import { Router } from 'express';
import { getProducts, getProductById, createProduct } from './product.controller';
import { authenticate, requireRole } from '../../shared/middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', authenticate, requireRole([Role.ADMIN, Role.MERCHANT]), createProduct);

export default router;

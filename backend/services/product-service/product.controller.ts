import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/database/prisma';
import { sendSuccess } from '../../shared/utils/response';
import { NotFoundError } from '../../shared/errors';
import { Prisma } from '@prisma/client';

export const createProductSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  description: z.string().min(5, 'Description is required'),
  price: z.number().int().positive('Price must be a positive integer representing paise'),
  currency: z.string().default('INR'),
  imageUrl: z.string().url('Valid image URL is required'),
  category: z.string().min(1, 'Category is required'),
  initialStock: z.number().int().min(0).default(50),
});

export async function getProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const { category, sort, search } = req.query;

    const whereClause: Prisma.ProductWhereInput = {};

    if (category && typeof category === 'string' && category.toLowerCase() !== 'all') {
      whereClause.category = {
        equals: category,
        mode: 'insensitive',
      };
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { created_at: 'desc' };
    if (sort === 'price-low') {
      orderBy = { price: 'asc' };
    } else if (sort === 'price-high') {
      orderBy = { price: 'desc' };
    } else if (sort === 'newest') {
      orderBy = { created_at: 'desc' };
    }

    const products = await prisma.product.findMany({
      where: whereClause,
      orderBy,
      include: {
        inventory: {
          select: {
            available_quantity: true,
            reserved_quantity: true,
            sold_quantity: true,
          },
        },
      },
    });

    const formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price, // Integer in paise
      currency: p.currency,
      imageUrl: p.image_url,
      category: p.category,
      inventory: {
        availableQuantity: p.inventory?.available_quantity ?? 0,
        reservedQuantity: p.inventory?.reserved_quantity ?? 0,
        soldQuantity: p.inventory?.sold_quantity ?? 0,
      },
      createdAt: p.created_at,
    }));

    return sendSuccess(res, { products: formattedProducts, total: formattedProducts.length });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        inventory: {
          select: {
            available_quantity: true,
            reserved_quantity: true,
            sold_quantity: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundError(`Product with id '${id}' not found`);
    }

    const formatted = {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      currency: product.currency,
      imageUrl: product.image_url,
      category: product.category,
      inventory: {
        availableQuantity: product.inventory?.available_quantity ?? 0,
        reservedQuantity: product.inventory?.reserved_quantity ?? 0,
        soldQuantity: product.inventory?.sold_quantity ?? 0,
      },
      createdAt: product.created_at,
    };

    return sendSuccess(res, { product: formatted });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createProductSchema.parse(req.body);

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: validated.name,
          description: validated.description,
          price: validated.price,
          currency: validated.currency,
          image_url: validated.imageUrl,
          category: validated.category,
        },
      });

      const inventory = await tx.inventory.create({
        data: {
          product_id: product.id,
          available_quantity: validated.initialStock,
          reserved_quantity: 0,
          sold_quantity: 0,
        },
      });

      return { product, inventory };
    });

    return sendSuccess(
      res,
      {
        product: {
          id: result.product.id,
          name: result.product.name,
          description: result.product.description,
          price: result.product.price,
          currency: result.product.currency,
          imageUrl: result.product.image_url,
          category: result.product.category,
          inventory: {
            availableQuantity: result.inventory.available_quantity,
          },
          createdAt: result.product.created_at,
        },
      },
      'Product created successfully',
      201
    );
  } catch (err) {
    next(err);
  }
}

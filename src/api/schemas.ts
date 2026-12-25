import { z } from 'zod';

/**
 * Response contracts. Every API call is parsed through one of these, so a
 * breaking change in the app fails loudly at the boundary instead of as a
 * confusing `undefined` three steps later.
 * Objects are non-strict: extra fields are allowed, missing/mistyped ones are not.
 */
export const envelope = <T extends z.ZodType>(data: T) =>
  z.object({ status: z.literal('success'), data });

export const ProductSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  description: z.string(),
  price: z.number().nonnegative(),
  deluxePrice: z.number().nonnegative(),
  image: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

export const UserSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  role: z.enum(['customer', 'deluxe', 'accounting', 'admin']),
});
export type User = z.infer<typeof UserSchema>;

export const LoginSchema = z.object({
  authentication: z.object({
    token: z.string().min(1),
    bid: z.number().int().positive(),
    umail: z.email(),
  }),
});

export const WhoAmISchema = z.object({
  user: z.object({ id: z.number().int().positive(), email: z.email() }),
});

export const BasketItemSchema = z.object({
  id: z.number().int().positive(),
  ProductId: z.number().int().positive(),
  BasketId: z.coerce.number().int().positive(),
  quantity: z.number().int().positive(),
});
export type BasketItem = z.infer<typeof BasketItemSchema>;

export const BasketSchema = z.object({
  id: z.number().int().positive(),
  Products: z.array(ProductSchema.extend({ BasketItem: BasketItemSchema })),
});
export type Basket = z.infer<typeof BasketSchema>;

export const AddressSchema = z.object({
  id: z.number().int().positive(),
  fullName: z.string(),
  mobileNum: z.number().int(),
  zipCode: z.string(),
  streetAddress: z.string(),
  city: z.string(),
  state: z.string().nullable(),
  country: z.string(),
});
export type Address = z.infer<typeof AddressSchema>;

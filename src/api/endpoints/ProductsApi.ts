import { z } from 'zod';
import { Endpoint } from '../http';
import { ProductSchema, envelope, type Product } from '../schemas';

export class ProductsApi extends Endpoint {
  async search(query: string): Promise<Product[]> {
    const res = await this.request.get('/rest/products/search', { params: { q: query } });
    return (await this.parse(res, envelope(z.array(ProductSchema)))).data;
  }

  async byId(id: number): Promise<Product> {
    return (
      await this.parse(await this.request.get(`/api/Products/${id}`), envelope(ProductSchema))
    ).data;
  }

  /** Looks a product up by exact name, so tests can speak in product names, not ids. */
  async byName(name: string): Promise<Product> {
    const match = (await this.search(name)).find((p) => p.name === name);
    if (!match) throw new Error(`No product named "${name}" in the catalogue`);
    return match;
  }
}

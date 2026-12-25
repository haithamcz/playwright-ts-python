import type { APIResponse } from '@playwright/test';
import { Endpoint } from '../http';
import { BasketItemSchema, BasketSchema, envelope, type Basket, type BasketItem } from '../schemas';

export class BasketApi extends Endpoint {
  sendGet(withAuth = true): Promise<APIResponse> {
    return this.request.get(`/rest/basket/${this.requireSession().basketId}`, {
      headers: withAuth ? this.authHeaders : {},
    });
  }

  async get(): Promise<Basket> {
    return (await this.parse(await this.sendGet(), envelope(BasketSchema))).data;
  }

  async addItem(productId: number, quantity = 1): Promise<BasketItem> {
    const res = await this.request.post('/api/BasketItems', {
      headers: this.authHeaders,
      data: { ProductId: productId, BasketId: String(this.requireSession().basketId), quantity },
    });
    return (await this.parse(res, envelope(BasketItemSchema))).data;
  }

  async setQuantity(itemId: number, quantity: number): Promise<BasketItem> {
    const res = await this.request.put(`/api/BasketItems/${itemId}`, {
      headers: this.authHeaders,
      data: { quantity },
    });
    return (await this.parse(res, envelope(BasketItemSchema))).data;
  }

  async removeItem(itemId: number, opts?: { ignoreMissing?: boolean }): Promise<void> {
    const res = await this.request.delete(`/api/BasketItems/${itemId}`, {
      headers: this.authHeaders,
    });
    await this.expectDeleted(res, `basket item ${itemId}`, opts);
  }

  private requireSession() {
    if (!this.session) throw new Error('BasketApi requires an authenticated session');
    return this.session;
  }
}

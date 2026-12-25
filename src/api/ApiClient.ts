import type { APIRequestContext } from '@playwright/test';
import { AddressesApi } from './endpoints/AddressesApi';
import { BasketApi } from './endpoints/BasketApi';
import { ProductsApi } from './endpoints/ProductsApi';
import { UsersApi } from './endpoints/UsersApi';
import type { Session } from './http';

export type { Session } from './http';

/** Anonymous API surface: what any visitor can call. */
export class ApiClient {
  readonly users: UsersApi;
  readonly products: ProductsApi;

  constructor(private readonly request: APIRequestContext) {
    this.users = new UsersApi(request);
    this.products = new ProductsApi(request);
  }

  /** Same client, acting as a logged-in customer. */
  as(session: Session): CustomerApiClient {
    return new CustomerApiClient(this.request, session);
  }
}

export class CustomerApiClient extends ApiClient {
  readonly basket: BasketApi;
  readonly addresses: AddressesApi;

  constructor(
    request: APIRequestContext,
    readonly session: Session,
  ) {
    super(request);
    this.basket = new BasketApi(request, session);
    this.addresses = new AddressesApi(request, session);
  }
}

import { randomUUID } from 'node:crypto';

// A type alias (not an interface) so it is assignable to Record<string, unknown> in matchers.
export type NewAddress = {
  fullName: string;
  mobileNum: number;
  zipCode: string;
  streetAddress: string;
  city: string;
  state: string;
  country: string;
};

/** Unique street per address so UI assertions can find "this test's" row unambiguously. */
export class AddressBuilder {
  private address: NewAddress;

  constructor() {
    const id = randomUUID().slice(0, 6);
    this.address = {
      fullName: `Test Customer ${id}`,
      mobileNum: 1_000_000_000 + Math.floor(Math.random() * 8_999_999_999),
      zipCode: '10115',
      streetAddress: `${id} Test Street`,
      city: 'Berlin',
      state: 'BE',
      country: 'Germany',
    };
  }

  in(city: string, country: string): this {
    this.address.city = city;
    this.address.country = country;
    return this;
  }

  build(): NewAddress {
    return { ...this.address };
  }
}

export const anAddress = (): AddressBuilder => new AddressBuilder();

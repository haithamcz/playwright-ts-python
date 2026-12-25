import { z } from 'zod';
import type { NewAddress } from '@src/data/AddressBuilder';
import { Endpoint } from '../http';
import { AddressSchema, envelope, type Address } from '../schemas';

/** Note: the app's REST resource really is spelled `Addresss`. */
export class AddressesApi extends Endpoint {
  async create(address: NewAddress): Promise<Address> {
    const res = await this.request.post('/api/Addresss', {
      headers: this.authHeaders,
      data: address,
    });
    return (await this.parse(res, envelope(AddressSchema))).data;
  }

  async list(): Promise<Address[]> {
    const res = await this.request.get('/api/Addresss', { headers: this.authHeaders });
    return (await this.parse(res, envelope(z.array(AddressSchema)))).data;
  }

  async remove(id: number, opts?: { ignoreMissing?: boolean }): Promise<void> {
    const res = await this.request.delete(`/api/Addresss/${id}`, { headers: this.authHeaders });
    await this.expectDeleted(res, `address ${id}`, opts);
  }
}

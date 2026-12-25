import { expect, test } from '@fixtures';
import { anAddress } from '@src/data/AddressBuilder';

test.describe('Addresses API', { tag: '@api' }, () => {
  test('address lifecycle: create, list, delete', async ({ customerApi }) => {
    const input = anAddress().in('Vienna', 'Austria').build();

    const created = await customerApi.addresses.create(input);
    expect(created).toMatchObject(input);
    expect((await customerApi.addresses.list()).map((a) => a.id)).toContain(created.id);

    await customerApi.addresses.remove(created.id);
    expect((await customerApi.addresses.list()).map((a) => a.id)).not.toContain(created.id);
  });
});

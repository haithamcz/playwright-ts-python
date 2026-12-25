import type { APIResponse } from '@playwright/test';
import type { Customer } from '@src/data/CustomerBuilder';
import { Endpoint, type Session } from '../http';
import { LoginSchema, UserSchema, WhoAmISchema, envelope, type User } from '../schemas';

export class UsersApi extends Endpoint {
  /** Raw call for negative tests that assert on status and error body. */
  sendRegister(customer: Customer): Promise<APIResponse> {
    return this.request.post('/api/Users', {
      data: {
        email: customer.email,
        password: customer.password,
        passwordRepeat: customer.password,
        securityQuestion: { id: customer.securityQuestionId },
        securityAnswer: customer.securityAnswer,
      },
    });
  }

  async register(customer: Customer): Promise<User> {
    return (await this.parse(await this.sendRegister(customer), envelope(UserSchema))).data;
  }

  sendLogin(email: string, password: string): Promise<APIResponse> {
    return this.request.post('/rest/user/login', { data: { email, password } });
  }

  async login(email: string, password: string): Promise<Session> {
    const { authentication } = await this.parse(await this.sendLogin(email, password), LoginSchema);
    return {
      token: authentication.token,
      basketId: authentication.bid,
      email: authentication.umail,
    };
  }

  async whoAmI(token: string): Promise<{ id: number; email: string }> {
    const res = await this.request.get('/rest/user/whoami', {
      headers: { Authorization: `Bearer ${token}`, Cookie: `token=${token}` },
    });
    return (await this.parse(res, WhoAmISchema)).user;
  }
}

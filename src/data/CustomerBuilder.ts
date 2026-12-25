import { randomUUID } from 'node:crypto';

/** Seeded security questions (id → text shown in the registration form). */
export const SECURITY_QUESTIONS = {
  1: 'Your eldest siblings middle name?',
  2: "Mother's maiden name?",
} as const;
export type SecurityQuestionId = keyof typeof SECURITY_QUESTIONS;

export interface Customer {
  email: string;
  password: string;
  securityQuestionId: SecurityQuestionId;
  securityAnswer: string;
}

/**
 * Builds unique customers so parallel workers and retries never collide.
 * Tests state only what matters to them: `aCustomer().withPassword('x').build()`.
 */
export class CustomerBuilder {
  private customer: Customer;

  constructor() {
    const id = randomUUID().slice(0, 8);
    this.customer = {
      email: `customer.${id}@example.test`,
      password: `Pw-${randomUUID()}`.slice(0, 20),
      securityQuestionId: 1,
      securityAnswer: `answer-${id}`,
    };
  }

  withEmail(email: string): this {
    this.customer.email = email;
    return this;
  }

  withPassword(password: string): this {
    this.customer.password = password;
    return this;
  }

  build(): Customer {
    return { ...this.customer };
  }
}

export const aCustomer = (): CustomerBuilder => new CustomerBuilder();

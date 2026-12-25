import { defineConfig } from 'allure';

export default defineConfig({
  name: 'Playwright TS reference: Juice Shop',
  output: 'reports/allure-report',
  plugins: {
    awesome: { options: { reportLanguage: 'en', groupBy: ['parentSuite', 'suite'] } },
  },
});

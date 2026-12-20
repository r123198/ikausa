import type * as Payments from '@/lib/payments';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));

const originalUrl = process.env.EXPO_PUBLIC_GCASH_QR_URL;

function loadPaymentsOn(os: string): typeof Payments {
  let payments!: typeof Payments;
  jest.isolateModules(() => {
    jest.doMock('react-native', () => ({ Platform: { OS: os } }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- reloads the module per platform
    payments = require('@/lib/payments');
  });
  return payments;
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_GCASH_QR_URL = 'https://example.com/qr.jpg';
});

afterAll(() => {
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_GCASH_QR_URL;
  else process.env.EXPO_PUBLIC_GCASH_QR_URL = originalUrl;
});

test.each(['android', 'ios'])('never offers GCash on %s, even with a QR configured', (os) => {
  expect(loadPaymentsOn(os).canPayWithGcash).toBe(false);
});

test('offers GCash on the web', () => {
  expect(loadPaymentsOn('web').canPayWithGcash).toBe(true);
});

test('falls back to the bundled QR on the web', () => {
  delete process.env.EXPO_PUBLIC_GCASH_QR_URL;
  expect(loadPaymentsOn('web').GCASH_QR_URL).toBe('/gcash-qr.jpg');
});

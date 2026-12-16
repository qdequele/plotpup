import { deleteAccount } from '../cloud';

const mockGetUser = jest.fn();
const mockApple = jest.fn();
const mockInvoke = jest.fn();
const mockSignOut = jest.fn();
jest.mock('expo-apple-authentication', () => ({ signInAsync: () => mockApple() }));
jest.mock('../supabase', () => ({
  getSession: () => ({ user: { id: 'owner' } }),
  supabase: {
    auth: { getUser: () => mockGetUser(), signOut: () => mockSignOut() },
    functions: { invoke: (...args: unknown[]) => mockInvoke(...args) },
  },
}));
jest.mock('../db', () => ({}));
jest.mock('../history', () => ({}));
jest.mock('../meili', () => ({}));
jest.mock('../sync', () => ({}));

beforeEach(() => {
  jest.resetAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: { id: 'owner', identities: [
    { provider: 'email' }, { provider: 'apple', identity_data: { sub: 'linked' } },
  ] } } });
  mockApple.mockResolvedValue({ user: 'linked', authorizationCode: 'one-use' });
  mockInvoke.mockResolvedValue({ data: { deleted: true } });
  mockSignOut.mockResolvedValue({});
});

it('confirms a linked Apple identity even when email is also available', async () => {
  await expect(deleteAccount()).resolves.toBe(true);
  expect(mockInvoke).toHaveBeenCalledWith('delete-account', {
    body: { appleCode: 'one-use', expectedUserId: 'owner' },
  });
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

it('leaves email-only accounts independent of Apple', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'owner', identities: [{ provider: 'email' }] } } });
  await expect(deleteAccount()).resolves.toBe(true);
  expect(mockApple).not.toHaveBeenCalled();
  expect(mockSignOut).toHaveBeenCalled();
});

it('leaves the account alone when the Apple dialog is cancelled', async () => {
  mockApple.mockRejectedValue({ code: 'ERR_REQUEST_CANCELED' });
  await expect(deleteAccount()).resolves.toBe(false);
  expect(mockInvoke).not.toHaveBeenCalled();
  expect(mockSignOut).not.toHaveBeenCalled();
});

it('rejects a different Apple account', async () => {
  mockApple.mockResolvedValue({ user: 'other', authorizationCode: 'one-use' });
  await expect(deleteAccount()).rejects.toThrow();
  expect(mockInvoke).not.toHaveBeenCalled();
});

it('does not sign out on failed revocation', async () => {
  mockInvoke.mockResolvedValue({ error: new Error('revocation failed') });
  await expect(deleteAccount()).rejects.toThrow();
  expect(mockSignOut).not.toHaveBeenCalled();
});

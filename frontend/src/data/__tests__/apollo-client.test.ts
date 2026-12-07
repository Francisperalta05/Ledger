import { MY_ACCOUNTS } from '../graphql/operations';
import { createApolloClient } from '../apollo-client';
import { lastSyncedAt } from '../sync-status';

const jsonResponse = (body: object) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }),
  );

describe('createApolloClient', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock;
    lastSyncedAt(null);
  });

  it('envía el JWT y registra la última sincronización', async () => {
    fetchMock.mockReturnValue(jsonResponse({ data: { myAccounts: [] } }));
    const client = createApolloClient({
      uri: 'http://api.test/graphql',
      getToken: () => 'jwt-123',
      onUnauthenticated: jest.fn(),
    });

    await client.query({ query: MY_ACCOUNTS });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer jwt-123');
    expect(lastSyncedAt()).toBeInstanceOf(Date);
  });

  it('avisa que la sesión expiró ante UNAUTHENTICATED', async () => {
    fetchMock.mockReturnValue(
      jsonResponse({
        data: null,
        errors: [{ message: 'x', extensions: { code: 'UNAUTHENTICATED' } }],
      }),
    );
    const onUnauthenticated = jest.fn();
    const client = createApolloClient({
      uri: 'http://api.test/graphql',
      getToken: () => null,
      onUnauthenticated,
    });

    await expect(client.query({ query: MY_ACCOUNTS })).rejects.toBeDefined();

    expect(onUnauthenticated).toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBeUndefined();
  });
});

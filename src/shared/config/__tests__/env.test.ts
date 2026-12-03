describe('env', () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
    jest.resetModules();
  });

  const load = () => {
    jest.resetModules();
    return jest.requireActual<typeof import('../env')>('../env').env.API_URL;
  };

  it('uses the local API by default', () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(load()).toBe('http://localhost:3000/api/v1');
  });

  it('removes trailing slashes', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.pk/api/v1//';

    expect(load()).toBe('https://api.example.pk/api/v1');
  });

  it('rejects a value that is not a URL', () => {
    process.env.EXPO_PUBLIC_API_URL = 'not a url';

    expect(load).toThrow();
  });

  it('requires https in production unless the server is on the local network', () => {
    process.env.NODE_ENV = 'production';
    process.env.EXPO_PUBLIC_API_URL = 'http://api.example.pk/api/v1';
    expect(load).toThrow(/https/);

    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.20:3000/api/v1';
    expect(load()).toBe('http://192.168.1.20:3000/api/v1');
  });
});

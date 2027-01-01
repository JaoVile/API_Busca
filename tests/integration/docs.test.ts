import http from 'http';
import { AddressInfo } from 'net';
import app from '../../src/app';

describe('OpenAPI & Swagger UI endpoints', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it('serves /api/openapi.json with OpenAPI 3.0 spec and all real routes', async () => {
    const res = await fetch(`${baseUrl}/api/openapi.json`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');

    const spec = await res.json();
    expect(spec.openapi).toMatch(/^3\.0\./);
    expect(spec.components?.securitySchemes?.BearerAuth?.type).toBe('http');

    const expectedPaths = [
      '/api/health',
      '/api/auth/register',
      '/api/auth/login',
      '/api/credentials',
      '/api/credentials/status',
      '/api/reports/last-status',
      '/api/reports/history',
      '/api/reports/trigger',
    ];
    for (const p of expectedPaths) {
      expect(spec.paths).toHaveProperty(p);
    }
    expect(spec.paths['/api/credentials']).toHaveProperty('put');
    expect(spec.paths['/api/credentials']).toHaveProperty('delete');
  });

  it('serves Swagger UI HTML at /api/docs/', async () => {
    const res = await fetch(`${baseUrl}/api/docs/`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html.toLowerCase()).toContain('swagger');
  });

  it('responds ok at /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeDefined();
  });
});

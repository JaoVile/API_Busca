import express from 'express';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import routes from './routes';
import { openApiSpec } from './docs/openapi';

const app = express();

// Middlewares globais
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Documentação OpenAPI / Swagger UI
app.get('/api/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, { customSiteTitle: 'API Busca — Swagger UI' })
);

// Rotas da API
app.use('/api', routes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;

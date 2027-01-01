export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API Busca',
    version: '1.0.0',
    description:
      'Multi-tenant REST API for automated daily reporting with AES-256-GCM encrypted credentials, PostgreSQL/Prisma persistence, JWT auth, optional Claude executive summaries, and WhatsApp delivery via Quepasa.',
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: '/',
      description: 'Current server',
    },
  ],
  tags: [
    { name: 'System', description: 'Health check and API metadata' },
    { name: 'Auth', description: 'Tenant registration and JWT login' },
    { name: 'Credentials', description: 'Encrypted external provider and WhatsApp credentials' },
    { name: 'Reports', description: 'Report execution status, history, and manual trigger' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Mensagem de erro' },
        },
        required: ['error'],
      },
      HealthResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          timestamp: { type: 'string', format: 'date-time' },
        },
        required: ['status', 'timestamp'],
      },
      RegisterRequest: {
        type: 'object',
        properties: {
          companyName: { type: 'string', example: 'Empresa Demo Ltda' },
          email: { type: 'string', format: 'email', example: 'demo@apibusca.local' },
          password: { type: 'string', minLength: 6, example: 'demo123456' },
        },
        required: ['companyName', 'email', 'password'],
      },
      LoginRequest: {
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email', example: 'demo@apibusca.local' },
          password: { type: 'string', example: 'demo123456' },
        },
        required: ['email', 'password'],
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          tenant: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              companyName: { type: 'string' },
              email: { type: 'string', format: 'email' },
            },
          },
        },
      },
      CredentialsUpsertRequest: {
        type: 'object',
        description:
          'On first setup, providerToken, providerUser, providerPass, quepasaToken, and whatsappNumber are required. Subsequent updates may send only the fields to modify.',
        properties: {
          providerToken: { type: 'string' },
          providerUser: { type: 'string', example: 'usuario.api' },
          providerPass: { type: 'string' },
          providerCodigoRegional: { type: 'string', nullable: true, example: '01' },
          providerCodigoCooperativa: { type: 'string', nullable: true, example: '10' },
          quepasaToken: { type: 'string' },
          quepasaBaseUrl: { type: 'string', example: 'http://localhost:31000' },
          whatsappNumber: { type: 'string', example: '5511999999999' },
          messageTemplate: {
            type: 'string',
            example: '📊 {{empresa}} — {{data}}\nAtivos: {{ativos}}',
          },
        },
      },
      CredentialsStatusResponse: {
        type: 'object',
        properties: {
          whatsappNumber: { type: 'string' },
          quepasaBaseUrl: { type: 'string' },
          providerUser: { type: 'string' },
          providerCodigoRegional: { type: 'string', nullable: true },
          providerCodigoCooperativa: { type: 'string', nullable: true },
          hasProviderToken: { type: 'boolean' },
          hasProviderPass: { type: 'boolean' },
          hasQuepasaToken: { type: 'boolean' },
          messageTemplate: { type: 'string', nullable: true },
          updatedAt: { type: 'string', format: 'date-time' },
          configured: { type: 'boolean', description: 'Returned as false when no credentials exist yet' },
        },
      },
      ReportLog: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          tenantId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['SUCCESS', 'PARTIAL_FAILURE', 'FAILURE'] },
          message: { type: 'string', nullable: true },
          errorDetail: { type: 'string', nullable: true },
          executedAt: { type: 'string', format: 'date-time' },
        },
      },
      MessageResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
        required: ['message'],
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Check API health',
        responses: {
          '200': {
            description: 'Service is healthy',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' } },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new tenant',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
          },
        },
        responses: {
          '201': {
            description: 'Tenant registered and JWT issued',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } },
            },
          },
          '400': {
            description: 'Validation error or duplicate email',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate tenant and obtain JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Authentication succeeded',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } },
            },
          },
          '400': {
            description: 'Missing email or password',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
          '401': {
            description: 'Invalid credentials',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
        },
      },
    },
    '/api/credentials': {
      put: {
        tags: ['Credentials'],
        summary: 'Create or partially update encrypted tenant credentials',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CredentialsUpsertRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Credentials saved',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/MessageResponse' } },
            },
          },
          '400': {
            description: 'Missing required fields on first setup',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
          '500': {
            description: 'Server error',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
        },
      },
      delete: {
        tags: ['Credentials'],
        summary: 'Remove stored credentials for the authenticated tenant',
        security: [{ BearerAuth: [] }],
        responses: {
          '200': {
            description: 'Credentials removed',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/MessageResponse' } },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
          '500': {
            description: 'Server error',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
            },
          },
        },
      },
    },
    '/api/credentials/status': {
      get: {
        tags: ['Credentials'],
        summary: 'Get credential configuration status (secrets are never returned)',
        security: [{ BearerAuth: [] }],
        responses: {
          '200': {
            description: 'Current status or { configured: false }',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CredentialsStatusResponse' } },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
        },
      },
    },
    '/api/reports/last-status': {
      get: {
        tags: ['Reports'],
        summary: 'Get the most recent report execution log',
        security: [{ BearerAuth: [] }],
        responses: {
          '200': {
            description: 'Latest ReportLog or placeholder message',
            content: {
              'application/json': {
                schema: {
                  oneOf: [
                    { $ref: '#/components/schemas/ReportLog' },
                    { $ref: '#/components/schemas/MessageResponse' },
                  ],
                },
              },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
        },
      },
    },
    '/api/reports/history': {
      get: {
        tags: ['Reports'],
        summary: 'List report execution logs for the authenticated tenant',
        security: [{ BearerAuth: [] }],
        responses: {
          '200': {
            description: 'List of ReportLog entries',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/ReportLog' } },
              },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
        },
      },
    },
    '/api/reports/trigger': {
      post: {
        tags: ['Reports'],
        summary: 'Trigger a manual report pipeline execution asynchronously',
        security: [{ BearerAuth: [] }],
        responses: {
          '200': {
            description: 'Report execution queued',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/MessageResponse' } },
            },
          },
          '401': { description: 'Missing or invalid Bearer token' },
        },
      },
    },
  },
} as const;

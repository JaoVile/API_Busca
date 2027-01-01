import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/database/prismaClient';
import { encrypt } from '../src/utils/encryption';

// Dados fictícios exclusivamente para desenvolvimento / demonstração local.
const DEMO_EMAIL = 'demo@apibusca.local';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo123456';
const DEMO_COMPANY = 'Empresa Demo Ltda';

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Demo seed blocked in production. Set ALLOW_DEMO_SEED=true to override.');
  }

  if (!process.env.ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY is required in .env to run the demo seed.');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const tenant = await prisma.tenant.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      companyName: DEMO_COMPANY,
      passwordHash,
      isActive: true,
    },
    create: {
      companyName: DEMO_COMPANY,
      email: DEMO_EMAIL,
      passwordHash,
      isActive: true,
    },
  });

  const sampleTemplate = [
    '📊 *Relatório Diário — {{empresa}}*',
    '📅 {{data}}',
    '',
    '🚗 *Resumo do Dia*',
    '  • Ativos: {{ativos}}',
    '  • Vendas hoje: {{vendasHoje}}',
    '  • Cancelados hoje: {{canceladosHoje}}',
    '',
    '📋 *Financeiro Hoje*',
    '  • Recebido: {{recebidoHoje}} ({{qtdRecebidoHoje}} boletos) — {{pctRecebidoHoje}}',
    '  • Em aberto: {{abertoHoje}} ({{qtdAbertoHoje}} boletos) — {{pctAbertoHoje}}',
    '  • Total: {{totalDia}} ({{qtdTotalDia}} boletos)',
  ].join('\n');

  await prisma.tenantCredentials.upsert({
    where: { tenantId: tenant.id },
    update: {
      providerUserEncrypted: encrypt('usuario.demo'),
      quepasaBaseUrl: 'http://localhost:31000',
      whatsappNumber: '5511999999999',
      providerCodigoRegional: '01',
      messageTemplate: sampleTemplate,
    },
    create: {
      tenantId: tenant.id,
      providerTokenEncrypted: encrypt('demo-provider-token-placeholder'),
      providerUserEncrypted: encrypt('usuario.demo'),
      providerPassEncrypted: encrypt('demo-provider-pass-placeholder'),
      quepasaTokenEncrypted: encrypt('demo-quepasa-token-placeholder'),
      quepasaBaseUrl: 'http://localhost:31000',
      whatsappNumber: '5511999999999',
      providerCodigoRegional: '01',
      messageTemplate: sampleTemplate,
    },
  });

  const existingLogs = await prisma.reportLog.count({ where: { tenantId: tenant.id } });
  if (existingLogs === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    await prisma.reportLog.createMany({
      data: [
        {
          tenantId: tenant.id,
          status: 'SUCCESS',
          message:
            '📊 Relatório Diário — Empresa Demo Ltda\n• Ativos: 1.240\n• Vendas hoje: 8\n• Cancelados hoje: 2\n• Recebido hoje: R$ 12.450,00 (68.4%)',
          executedAt: new Date(now - 2 * 60 * 60 * 1000),
        },
        {
          tenantId: tenant.id,
          status: 'SUCCESS',
          message:
            '📊 Relatório Diário — Empresa Demo Ltda\n• Ativos: 1.234\n• Vendas hoje: 5\n• Cancelados hoje: 1\n• Recebido hoje: R$ 9.820,00 (61.2%)',
          executedAt: new Date(now - 1 * day),
        },
        {
          tenantId: tenant.id,
          status: 'PARTIAL_FAILURE',
          message: 'Relatório enviado sem o módulo financeiro (timeout no provedor).',
          errorDetail: 'GET /boletos timeout after 15000ms',
          executedAt: new Date(now - 2 * day),
        },
        {
          tenantId: tenant.id,
          status: 'FAILURE',
          message: null,
          errorDetail: 'Simulated demo failure: invalid external API credentials.',
          executedAt: new Date(now - 3 * day),
        },
      ],
    });
  }

  console.log(`Demo seed completed for ${DEMO_EMAIL} (password: ${DEMO_PASSWORD})`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

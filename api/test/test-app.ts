import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// The real app (routing, guards, validation) with PrismaService swapped for
// a mock, so e2e tests need no database.
export const users = {
  1: { id: 1, email: 'admin@trippass.test', role: 'ADMIN' },
  2: { id: 2, email: 'customer@trippass.test', role: 'CUSTOMER' },
} as const;

export async function createTestApp(models: Record<string, unknown>) {
  process.env.JWT_SECRET ??= 'e2e-test-secret';
  process.env.DATABASE_URL ??= 'postgresql://unused';

  const prismaMock: Record<string, unknown> = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    // JwtStrategy loads the user named in the token
    user: {
      findUnique: jest.fn(({ where }: { where: { id: number } }) =>
        Promise.resolve(users[where.id as 1 | 2] ?? null),
      ),
    },
    ...models,
  };
  // Interactive transactions run against the same mock
  prismaMock.$transaction ??= jest.fn((cb: (tx: unknown) => unknown) =>
    Promise.resolve(cb(prismaMock)),
  );

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prismaMock)
    .compile();

  const app: INestApplication<App> = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  const jwt = moduleRef.get(JwtService);
  const sign = (id: 1 | 2) =>
    jwt.signAsync({ sub: id, email: users[id].email, role: users[id].role });

  return {
    app,
    prismaMock,
    adminToken: await sign(1),
    customerToken: await sign(2),
  };
}

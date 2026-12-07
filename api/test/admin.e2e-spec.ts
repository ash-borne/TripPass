import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

const noSales = { _sum: { quantity: null, total: null } };

describe('Admin summary (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    ({ app, adminToken, customerToken } = await createTestApp({
      event: { count: jest.fn().mockResolvedValue(3) },
      ticketOrder: { aggregate: jest.fn().mockResolvedValue(noSales) },
      stayBooking: {
        aggregate: jest.fn().mockResolvedValue(noSales),
        count: jest.fn().mockResolvedValue(0),
      },
      rentalBooking: {
        aggregate: jest.fn().mockResolvedValue(noSales),
        count: jest.fn().mockResolvedValue(0),
      },
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (token?: string) => {
    const req = request(app.getHttpServer()).get('/admin/summary');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req;
  };

  it('needs a login (401)', () => get().expect(401));

  it('is closed to customers (403)', () => get(customerToken).expect(403));

  it('gives admins the numbers (200)', async () => {
    const res = await get(adminToken).expect(200);
    expect(res.body).toMatchObject({
      upcomingEvents: 3,
      ticketsSold: 0,
      sales: { total: 0 },
    });
  });
});

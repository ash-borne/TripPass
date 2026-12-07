import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

const future = new Date('2099-06-01');

describe('Ticket orders (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let customerToken: string;

  // VIP: 3 seats, 2 already sold
  const ticketType = {
    findUnique: jest.fn().mockResolvedValue({
      id: 3,
      eventId: 2,
      name: 'VIP',
      price: 5000,
      quantity: 3,
      sold: 2,
      event: { id: 2, startDate: future, endDate: future },
    }),
    update: jest.fn(({ data }: { data: { sold: { increment: number } } }) =>
      Promise.resolve({ quantity: 3, sold: 2 + data.sold.increment }),
    ),
  };
  const ticketOrder = {
    create: jest.fn(({ data }: { data: object }) =>
      Promise.resolve({ id: 50, ...data }),
    ),
    findMany: jest.fn().mockResolvedValue([]),
  };

  beforeAll(async () => {
    ({ app, adminToken, customerToken } = await createTestApp({
      ticketType,
      ticketOrder,
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  const buy = (token: string | null, body: object) => {
    const req = request(app.getHttpServer()).post('/orders');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body);
  };

  it('needs a login to buy tickets (401)', () => {
    return buy(null, { ticketTypeId: 3, quantity: 1 }).expect(401);
  });

  it('rejects 0 or more than 10 tickets (400)', async () => {
    await buy(customerToken, { ticketTypeId: 3, quantity: 0 }).expect(400);
    await buy(customerToken, { ticketTypeId: 3, quantity: 11 }).expect(400);
  });

  it('sells the last VIP ticket with the right total (201)', async () => {
    const res = await buy(customerToken, { ticketTypeId: 3, quantity: 1 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      quantity: 1,
      unitPrice: 5000,
      total: 5000,
    });
  });

  it('refuses to oversell (409)', async () => {
    const res = await buy(customerToken, { ticketTypeId: 3, quantity: 2 });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ message: 'Only 1 VIP ticket left' });
  });

  it('only admins can list every order (403 / 200)', async () => {
    await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('only admins can add ticket types (403)', () => {
    return request(app.getHttpServer())
      .post('/events/2/ticket-types')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Free', price: 0, quantity: 10 })
      .expect(403);
  });
});

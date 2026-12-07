import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

const event = {
  id: 2,
  city: 'Nairobi',
  startDate: new Date('2099-04-20'),
  endDate: new Date('2099-04-21'),
};
const vehicle = {
  id: 5,
  name: 'Toyota Axio',
  city: 'Nairobi',
  pricePerDay: 5000,
  driverPricePerDay: 3000,
};
const rental = {
  vehicleId: 5,
  eventId: 2,
  startDate: '2099-04-20',
  endDate: '2099-04-22',
  withDriver: false,
};

describe('Car rentals (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let customerToken: string;

  const rentalBooking = {
    // The first rental finds no clash; the second finds the first
    findFirst: jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValue({ id: 1 }),
    create: jest.fn(({ data }: { data: object }) =>
      Promise.resolve({ id: 1, ...data }),
    ),
    findMany: jest.fn().mockResolvedValue([]),
  };

  beforeAll(async () => {
    ({ app, adminToken, customerToken } = await createTestApp({
      event: { findUnique: jest.fn().mockResolvedValue(event) },
      vehicle: { findUnique: jest.fn().mockResolvedValue(vehicle) },
      ticketOrder: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      rentalBooking,
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (token: string | null, body: object) => {
    const req = request(app.getHttpServer()).post('/rentals');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body);
  };

  it('needs a login (401)', () => {
    return post(null, rental).expect(401);
  });

  it('needs withDriver to be true or false (400)', () => {
    return post(customerToken, { ...rental, withDriver: 'yes' }).expect(400);
  });

  it('rents the car (201), then refuses overlapping days (409)', async () => {
    const first = await post(customerToken, rental);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ days: 2, total: 10000 });

    await post(customerToken, { ...rental, startDate: '2099-04-21' }).expect(
      409,
    );
  });

  it('only admins can list or approve rentals (403 / 200)', async () => {
    await request(app.getHttpServer())
      .patch('/rentals/1/approve')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/rentals?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});

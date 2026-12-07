import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

const event = {
  id: 2,
  latitude: -1.2884,
  longitude: 36.8233,
  startDate: new Date('2099-04-20'),
  endDate: new Date('2099-04-21'),
};
const room = {
  id: 10,
  name: 'Double',
  capacity: 2,
  pricePerNight: 9500,
  accommodation: { name: 'City Hotel', latitude: -1.286, longitude: 36.82 },
};
const booking = {
  roomId: 10,
  eventId: 2,
  checkIn: '2099-04-20',
  checkOut: '2099-04-22',
  guests: 2,
};

describe('Stay bookings (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let customerToken: string;

  const stayBooking = {
    // The first booking finds no clash; the second finds the first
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
      room: { findUnique: jest.fn().mockResolvedValue(room) },
      ticketOrder: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      stayBooking,
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (token: string | null, body: object) => {
    const req = request(app.getHttpServer()).post('/stay-bookings');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.send(body);
  };

  it('needs a login (401)', () => {
    return post(null, booking).expect(401);
  });

  it('rejects a stay that ends before it starts (400)', () => {
    return post(customerToken, { ...booking, checkOut: '2099-04-19' }).expect(
      400,
    );
  });

  it('books the room (201), then refuses an overlapping booking (409)', async () => {
    const first = await post(customerToken, booking);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ nights: 2, total: 19000 });

    await post(customerToken, { ...booking, checkIn: '2099-04-21' }).expect(
      409,
    );
  });

  it('only admins can list all bookings or approve (403)', async () => {
    await request(app.getHttpServer())
      .get('/stay-bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch('/stay-bookings/1/approve')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/stay-bookings?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('rejects an unknown status filter (400)', () => {
    return request(app.getHttpServer())
      .get('/stay-bookings?status=MAYBE')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });
});

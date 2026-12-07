import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

const newEvent = {
  title: 'Test Event',
  description: 'An event made by the e2e test',
  category: 'MUSIC',
  city: 'Nairobi',
  venue: 'KICC',
  latitude: -1.2884,
  longitude: 36.8233,
  startDate: '2027-05-01',
  endDate: '2027-05-02',
};

describe('Admin role checks (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    ({ app, adminToken, customerToken } = await createTestApp({
      event: {
        create: jest.fn(({ data }: { data: object }) =>
          Promise.resolve({ id: 10, ...data }),
        ),
      },
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / is public', () => {
    return request(app.getHttpServer()).get('/').expect(200);
  });

  it('POST /events without a token is 401', () => {
    return request(app.getHttpServer())
      .post('/events')
      .send(newEvent)
      .expect(401);
  });

  it('POST /events as a customer is 403', () => {
    return request(app.getHttpServer())
      .post('/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(newEvent)
      .expect(403);
  });

  it('POST /events as an admin is 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newEvent)
      .expect(201);
    expect(res.body).toMatchObject({ id: 10, title: 'Test Event' });
  });

  it('POST /events with invalid data is 400', () => {
    return request(app.getHttpServer())
      .post('/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...newEvent, latitude: 500 })
      .expect(400);
  });
});

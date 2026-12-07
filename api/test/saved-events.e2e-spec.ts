import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './test-app';

describe('Saved events (e2e)', () => {
  let app: INestApplication<App>;
  let customerToken: string;

  const savedEvent = {
    findMany: jest.fn().mockResolvedValue([]),
    upsert: jest.fn(),
    createMany: jest.fn(),
  };
  const event = {
    findUnique: jest.fn(({ where }: { where: { id: number } }) =>
      Promise.resolve(where.id === 4 ? { id: 4 } : null),
    ),
    findMany: jest.fn().mockResolvedValue([]),
  };

  beforeAll(async () => {
    ({ app, customerToken } = await createTestApp({ savedEvent, event }));
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${customerToken}` });

  it('needs a login (401)', () => {
    return request(app.getHttpServer()).get('/saved-events').expect(401);
  });

  it('saves an event for the logged-in user (200)', async () => {
    await request(app.getHttpServer())
      .put('/saved-events/4')
      .set(auth())
      .expect(200);
    // The user id comes from the token, never from the request
    expect(savedEvent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { userId: 2, eventId: 4 } }),
    );
  });

  it('returns 404 for an unknown event', () => {
    return request(app.getHttpServer())
      .put('/saved-events/99')
      .set(auth())
      .expect(404);
  });

  it('rejects a merge body that is not a list of ids (400)', () => {
    return request(app.getHttpServer())
      .post('/saved-events/merge')
      .set(auth())
      .send({ eventIds: ['abc'] })
      .expect(400);
  });
});

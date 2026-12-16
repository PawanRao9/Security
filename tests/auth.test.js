import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { createAuthApp } from '../services/auth-service/src/app.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue_test_auth';

describe('Phase 2 Auth, Refresh Rotation, OTP & RBAC', () => {
  let app;
  let conn;

  beforeAll(async () => {
    conn = await mongoose.createConnection(MONGO_URI).asPromise();
    // Connect default mongoose for service models
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.dropDatabase();
    app = createAuthApp({
      jwtSecret: 'test-access-secret',
      jwtRefreshSecret: 'test-refresh-secret',
    }).app;
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await conn.close();
    await mongoose.disconnect();
  });

  it('registers a customer, enforces CUSTOMER role, and rotates refresh tokens with reuse detection', async () => {
    const reg = await request(app).post('/register').send({
      fullName: 'Priya Das',
      email: 'priya@example.com',
      phone: '9205535973',
      password: 'Password@123',
      role: 'SUPER_ADMIN', // Attempted privilege escalation must be ignored
    });

    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('CUSTOMER');
    const firstRefresh = reg.body.data.refreshToken;
    const accessToken = reg.body.data.accessToken;

    // Customer cannot access admin users list
    const forbidden = await request(app)
      .get('/admin/users')
      .set('authorization', `Bearer ${accessToken}`);
    expect(forbidden.status).toBe(403);

    // Rotate refresh token
    const refreshed = await request(app).post('/refresh').send({ refreshToken: firstRefresh });
    expect(refreshed.status).toBe(200);
    const secondRefresh = refreshed.body.data.refreshToken;
    expect(secondRefresh).not.toBe(firstRefresh);

    // Replaying firstRefresh must trigger reuse detection and revoke family
    const replay = await request(app).post('/refresh').send({ refreshToken: firstRefresh });
    expect(replay.status).toBe(401);

    const revokedFamily = await request(app).post('/refresh').send({ refreshToken: secondRefresh });
    expect(revokedFamily.status).toBe(401);
  });

  it('sends and verifies phone OTP via sandbox provider', async () => {
    const login = await request(app).post('/login').send({
      email: 'priya@example.com',
      password: 'Password@123',
    });
    expect(login.status).toBe(200);
    const token = login.body.data.accessToken;

    const sendOtp = await request(app).post('/otp/send').send({ phone: '9205535973' });
    expect(sendOtp.status).toBe(200);
    const otp = sendOtp.body.data.devPreviewOtp;
    expect(otp).toMatch(/^\d{6}$/);

    const verify = await request(app)
      .post('/otp/verify')
      .set('authorization', `Bearer ${token}`)
      .send({ phone: '9205535973', otp });
    expect(verify.status).toBe(200);
    expect(verify.body.data.verified).toBe(true);
  });

  it('locks account temporarily after 5 failed login attempts', async () => {
    for (let i = 0; i < 5; i += 1) {
      const fail = await request(app).post('/login').send({
        email: 'priya@example.com',
        password: 'WrongPassword!',
      });
      expect(fail.status).toBe(401);
    }

    const locked = await request(app).post('/login').send({
      email: 'priya@example.com',
      password: 'Password@123',
    });
    expect(locked.status).toBe(401);
    expect(locked.body.error.message).toMatch(/locked/i);
  });
});

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { signAccessToken } from '../packages/shared/src/auth.js';
import { createAuthApp, bootstrapSubmissionsAdminUser } from '../services/auth-service/src/app.js';
import { createUserApp } from '../services/user-service/src/app.js';
import { createBookingApp } from '../services/booking-service/src/app.js';
import { createNotificationApp } from '../services/notification-service/src/app.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue_test_phase3';
const JWT_SECRET = 'test-phase3-secret';

describe('Phase 3 Admin, Employee Portal, Scheduling Conflict & Analytics', () => {
  let userApp;
  let bookingApp;
  let notifApp;
  let adminToken;
  let employeeToken;
  let otherEmployeeToken;
  let customerToken;

  beforeAll(async () => {
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.dropDatabase();

    userApp = createUserApp({ jwtSecret: JWT_SECRET }).app;
    bookingApp = createBookingApp({ jwtSecret: JWT_SECRET, notificationServiceUrl: null }).app;
    notifApp = createNotificationApp({ jwtSecret: JWT_SECRET }).app;

    adminToken = signAccessToken(
      { sub: 'admin-1', email: 'admin@safetrue.local', role: 'ADMIN', fullName: 'Admin' },
      JWT_SECRET
    );
    employeeToken = signAccessToken(
      { sub: 'emp-user-1', email: 'emp1@safetrue.local', role: 'EMPLOYEE', fullName: 'Guard One' },
      JWT_SECRET
    );
    otherEmployeeToken = signAccessToken(
      { sub: 'emp-user-2', email: 'emp2@safetrue.local', role: 'EMPLOYEE', fullName: 'Guard Two' },
      JWT_SECRET
    );
    customerToken = signAccessToken(
      { sub: 'cust-1', email: 'cust1@example.com', role: 'CUSTOMER', fullName: 'Cust One' },
      JWT_SECRET
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('creates employee profile, enforces role isolation, and allows self-service availability update', async () => {
    // Customer cannot view employees list
    const denied = await request(userApp)
      .get('/employees')
      .set('authorization', `Bearer ${customerToken}`);
    expect(denied.status).toBe(403);

    const created = await request(userApp)
      .post('/employees')
      .set('authorization', `Bearer ${adminToken}`)
      .send({
        userId: 'emp-user-1',
        fullName: 'Guard One',
        email: 'emp1@safetrue.local',
        phone: '9205535973',
        designation: 'Senior Security Guard',
        identityType: 'AADHAAR',
        identityLast4: '4321',
        skills: ['Gate Control', 'CCTV'],
        emergencyContact: { name: 'Rita', relation: 'Spouse', phone: '8260543220' },
      });
    expect(created.status).toBe(201);
    expect(created.body.data.employeeCode).toMatch(/^EMP-/);

    const selfProfile = await request(userApp)
      .get('/employees/me')
      .set('authorization', `Bearer ${employeeToken}`);
    expect(selfProfile.status).toBe(200);
    expect(selfProfile.body.data.identityLast4).toBe('4321');

    const avail = await request(userApp)
      .patch('/employees/me/availability')
      .set('authorization', `Bearer ${employeeToken}`)
      .send({ availabilityStatus: 'ON_DUTY' });
    expect(avail.status).toBe(200);
    expect(avail.body.data.availabilityStatus).toBe('ON_DUTY');
  });

  it('prevents overlapping duty shift assignments and validates attendance & leave workflow', async () => {
    const shift1 = await request(bookingApp)
      .post('/shifts')
      .set('authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Hospital Main Gate Day Shift',
        location: 'Bhadrak Hospital',
        startTime: '2026-12-21T08:00:00.000Z',
        endTime: '2026-12-21T16:00:00.000Z',
        requiredCount: 1,
        assignedEmployeeIds: ['emp-user-1'],
      });
    expect(shift1.status).toBe(201);
    const shiftId = shift1.body.data._id;

    // Overlapping shift for emp-user-1 must fail with 409 Conflict
    const overlap = await request(bookingApp)
      .post('/shifts')
      .set('authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Overlapping Mall Shift',
        location: 'Charampa Complex',
        startTime: '2026-12-21T12:00:00.000Z',
        endTime: '2026-12-21T20:00:00.000Z',
        requiredCount: 1,
        assignedEmployeeIds: ['emp-user-1'],
      });
    expect(overlap.status).toBe(409);

    // Unassigned employee cannot check in to shift1
    const badCheckIn = await request(bookingApp)
      .post('/attendance/check-in')
      .set('authorization', `Bearer ${otherEmployeeToken}`)
      .send({ shiftId, locationConsent: false });
    expect(badCheckIn.status).toBe(403);

    // Assigned employee checks in and checks out
    const checkIn = await request(bookingApp)
      .post('/attendance/check-in')
      .set('authorization', `Bearer ${employeeToken}`)
      .send({ shiftId, locationConsent: true, geo: { lat: 21.0695, lng: 86.4956 } });
    expect(checkIn.status).toBe(201);

    const checkOut = await request(bookingApp)
      .post('/attendance/check-out')
      .set('authorization', `Bearer ${employeeToken}`)
      .send({ attendanceId: checkIn.body.data._id });
    expect(checkOut.status).toBe(200);
    expect(checkOut.body.data.status).toBe('CHECKED_OUT');

    // Employee requests leave -> Admin approves
    const leaveReq = await request(bookingApp)
      .post('/leaves')
      .set('authorization', `Bearer ${employeeToken}`)
      .send({
        leaveType: 'CASUAL',
        startDate: '2026-12-25',
        endDate: '2026-12-26',
        reason: 'Family function in Bhadrak.',
      });
    expect(leaveReq.status).toBe(201);

    const leaveApprove = await request(bookingApp)
      .patch(`/admin/leaves/${leaveReq.body.data._id}`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVE', reviewNote: 'Approved with coverage' });
    expect(leaveApprove.status).toBe(200);
    expect(leaveApprove.body.data.status).toBe('APPROVED');
  });

  it('computes real operational analytics, exports CSV/PDF, and broadcasts announcements', async () => {
    const summary = await request(bookingApp)
      .get('/analytics/summary')
      .set('authorization', `Bearer ${adminToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.totalShifts).toBe(1);
    expect(summary.body.data.attendanceCount).toBe(1);

    const csv = await request(bookingApp)
      .get('/analytics/export/csv')
      .set('authorization', `Bearer ${adminToken}`);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');

    const pdf = await request(bookingApp)
      .get('/analytics/export/pdf')
      .set('authorization', `Bearer ${adminToken}`);
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');

    const broadcast = await request(notifApp)
      .post('/admin/broadcast')
      .set('authorization', `Bearer ${adminToken}`)
      .send({
        targetRole: 'ALL',
        title: 'Winter Shift Safety Briefing',
        message: 'All field supervisors must verify night-patrol logbooks.',
        sendEmail: true,
      });
    expect(broadcast.status).toBe(201);
  });

  it('restricts /admin/user-submissions to admin panel roles and supports dedicated submissions admin user', async () => {
    const authApp = createAuthApp({ jwtSecret: JWT_SECRET }).app;
    await bootstrapSubmissionsAdminUser();

    const loginRes = await request(authApp).post('/login').send({
      email: process.env.SUBMISSIONS_ADMIN_EMAIL || 'submissions.admin@safetrue.local',
      password: process.env.SUBMISSIONS_ADMIN_PASSWORD || 'Safetrue@Submissions2026',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('ADMIN');
    const submissionsToken = loginRes.body.data.accessToken;

    // Submit user inquiry
    const inqRes = await request(bookingApp).post('/inquiries').send({
      fullName: 'Portal Submitter',
      phone: '9205535973',
      category: 'quotation',
      message: 'Need 2 guards for night shift.',
    });
    expect(inqRes.status).toBe(201);

    // Unauthenticated must fail (401)
    const unauth = await request(bookingApp).get('/admin/user-submissions');
    expect(unauth.status).toBe(401);

    // Customer role must fail (403)
    const custDenied = await request(bookingApp)
      .get('/admin/user-submissions')
      .set('authorization', `Bearer ${customerToken}`);
    expect(custDenied.status).toBe(403);

    // Submissions admin can access user-provided data only
    const allowed = await request(bookingApp)
      .get('/admin/user-submissions')
      .set('authorization', `Bearer ${submissionsToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.inquiries.length).toBeGreaterThanOrEqual(1);
    expect(allowed.body.data.inquiries[0].adminNotes).toBeUndefined();
  });
});

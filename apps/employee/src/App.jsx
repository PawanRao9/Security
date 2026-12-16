import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, LogOut, MapPin, ShieldCheck } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorBoundary,
  NotificationBell,
  Table,
  Tabs,
  ToastContainer,
  useToastStore,
} from '@safetrue/ui';
import { employeeApi, useEmployeeAuthStore } from './employeeApi.js';

const queryClient = new QueryClient();

function EmployeeLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const setSession = useEmployeeAuthStore((s) => s.setSession);
  const addToast = useToastStore((s) => s.addToast);

  const loginMutation = useMutation({
    mutationFn: employeeApi.login,
    onSuccess: (data) => {
      setSession(data.token || data.accessToken, data.user);
      addToast({ variant: 'success', title: 'Signed In', message: `Welcome ${data.user.fullName}` });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Login Failed', message: err.message }),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#071C42] p-4">
      <Card className="max-w-md w-full p-8 space-y-6">
        <div className="text-center">
          <div className="h-12 w-12 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#071C42]">SAFETRUE Employee Portal</h1>
          <p className="text-xs text-slate-500 mt-1">View assigned duties, attendance check-in, leave &amp; schedule</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loginMutation.mutate({ email, password });
          }}
          className="space-y-4"
        >
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Employee Email" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          <Button type="submit" variant="accent" className="w-full" loading={loginMutation.isPending}>
            Sign In
          </Button>
        </form>
      </Card>
    </div>
  );
}

function EmployeeDashboard() {
  const { token, user, clearSession } = useEmployeeAuthStore();
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);

  const [geoConsent, setGeoConsent] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
  const [changeReason, setChangeReason] = useState('');

  const { data: profile } = useQuery({
    queryKey: ['emp-profile'],
    queryFn: () => employeeApi.getMyProfile(token),
    retry: false,
  });
  const { data: shifts = [] } = useQuery({ queryKey: ['emp-shifts'], queryFn: () => employeeApi.getMyShifts(token) });
  const { data: attendance = [] } = useQuery({ queryKey: ['emp-attendance'], queryFn: () => employeeApi.getMyAttendance(token) });
  const { data: leaves = [] } = useQuery({ queryKey: ['emp-leaves'], queryFn: () => employeeApi.getMyLeaves(token) });
  const { data: notifications = [] } = useQuery({ queryKey: ['emp-notifs'], queryFn: () => employeeApi.getMyNotifications(token) });
  const { data: announcements = [] } = useQuery({ queryKey: ['emp-announcements'], queryFn: employeeApi.getPublicAnnouncements });

  const availMutation = useMutation({
    mutationFn: (status) => employeeApi.updateAvailability(token, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emp-profile'] });
      addToast({ variant: 'success', title: 'Availability Updated' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const checkInMutation = useMutation({
    mutationFn: async (shiftId) => {
      let geo;
      if (geoConsent && typeof navigator !== 'undefined' && navigator.geolocation) {
        geo = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve(undefined),
            { timeout: 3000 }
          );
        });
      }
      return employeeApi.checkIn(token, { shiftId, locationConsent: geoConsent, geo });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emp-attendance'] });
      addToast({ variant: 'success', title: 'Checked In' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Check-In Failed', message: err.message }),
  });

  const checkOutMutation = useMutation({
    mutationFn: (attendanceId) => employeeApi.checkOut(token, { attendanceId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emp-attendance'] });
      addToast({ variant: 'success', title: 'Checked Out' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const leaveMutation = useMutation({
    mutationFn: () => employeeApi.requestLeave(token, leaveForm),
    onSuccess: () => {
      setLeaveForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
      qc.invalidateQueries({ queryKey: ['emp-leaves'] });
      addToast({ variant: 'success', title: 'Leave Request Submitted' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const shiftChangeMutation = useMutation({
    mutationFn: (shiftId) => employeeApi.requestShiftChange(token, { shiftId, reason: changeReason }),
    onSuccess: () => {
      setChangeReason('');
      addToast({ variant: 'success', title: 'Shift Change Requested' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const openAttendance = attendance.find((a) => a.status === 'CHECKED_IN');

  const tabs = [
    {
      id: 'duties',
      label: `Assigned Duties (${shifts.length})`,
      content: (
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200">
            <input type="checkbox" checked={geoConsent} onChange={(e) => setGeoConsent(e.target.checked)} />
            <span>I consent to share optional GPS coordinates for attendance verification during check-in</span>
          </label>

          {shifts.length === 0 ? (
            <EmptyState title="No duties assigned yet" description="Assigned shifts from operations will appear here." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shifts.map((s) => (
                <Card key={s._id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#071C42] text-[#F5C928]">
                      {s.shiftCode}
                    </span>
                    <span className="text-xs font-semibold text-[#19A7A0]">{s.status}</span>
                  </div>
                  <h3 className="font-bold text-base text-[#071C42]">{s.title}</h3>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#19A7A0]" /> {s.location}
                  </p>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#123D78]" />
                    {new Date(s.startTime).toLocaleString()} → {new Date(s.endTime).toLocaleString()}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {!openAttendance ? (
                      <Button variant="accent" size="sm" onClick={() => checkInMutation.mutate(s._id)}>
                        <Clock className="h-4 w-4" /> Check In
                      </Button>
                    ) : openAttendance.shiftId?._id === s._id || openAttendance.shiftId === s._id ? (
                      <Button variant="teal" size="sm" onClick={() => checkOutMutation.mutate(openAttendance._id)}>
                        Check Out
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'attendance',
      label: `Attendance & History (${attendance.length})`,
      content: (
        <Table
          data={attendance}
          emptyTitle="No attendance records"
          columns={[
            { key: 'checkInAt', header: 'Check-In', render: (r) => new Date(r.checkInAt).toLocaleString() },
            { key: 'checkOutAt', header: 'Check-Out', render: (r) => (r.checkOutAt ? new Date(r.checkOutAt).toLocaleString() : 'Active') },
            { key: 'locationConsent', header: 'Geo Consent', render: (r) => (r.locationConsent ? 'Yes' : 'No') },
            { key: 'status', header: 'Status' },
          ]}
        />
      ),
    },
    {
      id: 'leaves',
      label: `Leaves (${leaves.length})`,
      content: (
        <div className="space-y-5">
          <Card className="p-5 space-y-3 max-w-xl">
            <h3 className="font-bold text-sm text-[#071C42]">Request Leave</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
                <option value="CASUAL">Casual</option>
                <option value="SICK">Sick</option>
                <option value="EARNED">Earned</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
              <input type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <input type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <textarea rows={2} placeholder="Reason for leave *" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5 text-xs" />
            <Button variant="accent" size="sm" loading={leaveMutation.isPending} onClick={() => leaveMutation.mutate()}>Submit Leave Request</Button>
          </Card>

          <Table
            data={leaves}
            emptyTitle="No leave requests"
            columns={[
              { key: 'leaveRef', header: 'Ref' },
              { key: 'leaveType', header: 'Type' },
              { key: 'startDate', header: 'From', render: (r) => new Date(r.startDate).toLocaleDateString() },
              { key: 'endDate', header: 'To', render: (r) => new Date(r.endDate).toLocaleDateString() },
              { key: 'status', header: 'Status' },
            ]}
          />
        </div>
      ),
    },
    {
      id: 'profile',
      label: 'Profile & Emergency Contact',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3 text-sm">
            <h3 className="font-bold text-base text-[#071C42]">Personal &amp; Duty Profile</h3>
            <p><span className="text-slate-500">Name:</span> {profile?.fullName || user?.fullName}</p>
            <p><span className="text-slate-500">Employee Code:</span> {profile?.employeeCode || 'Pending HR Link'}</p>
            <p><span className="text-slate-500">Designation:</span> {profile?.designation || user?.role}</p>
            <p><span className="text-slate-500">Emergency Contact:</span> {profile?.emergencyContact ? `${profile.emergencyContact.name} (${profile.emergencyContact.phone})` : '-'}</p>
            {profile && (
              <div className="pt-2">
                <label className="block text-xs font-semibold mb-1">Availability Status</label>
                <select
                  value={profile.availabilityStatus}
                  onChange={(e) => availMutation.mutate(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="ON_DUTY">ON_DUTY</option>
                  <option value="UNAVAILABLE">UNAVAILABLE</option>
                </select>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="font-bold text-base text-[#071C42]">Request Shift Change</h3>
            <textarea rows={2} placeholder="Reason for shift change..." value={changeReason} onChange={(e) => setChangeReason(e.target.value)} className="w-full rounded-xl border border-slate-200 p-2.5 text-xs" />
            {shifts[0] && (
              <Button variant="outline" size="sm" disabled={changeReason.trim().length < 5} onClick={() => shiftChangeMutation.mutate(shifts[0]._id)}>
                Request Change for {shifts[0].shiftCode}
              </Button>
            )}
          </Card>
        </div>
      ),
    },
    {
      id: 'announcements',
      label: `Announcements (${announcements.length})`,
      content: (
        <div className="space-y-3">
          {announcements.length === 0 ? (
            <EmptyState title="No announcements" />
          ) : (
            announcements.map((a) => (
              <Card key={a._id} className="p-4">
                <p className="font-bold text-sm text-[#071C42]">{a.title}</p>
                <p className="text-xs text-slate-600 mt-1">{a.message}</p>
              </Card>
            ))
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <header className="bg-[#071C42] text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-[#F5C928]" />
          <span className="font-display font-bold">SAFETRUE Employee Portal</span>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell notifications={notifications} dark />
          <Button variant="outline" size="sm" onClick={clearSession}>
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Tabs tabs={tabs} defaultTab="duties" />
      </main>
    </div>
  );
}

function AppRoot() {
  const token = useEmployeeAuthStore((s) => s.token);
  const setSession = useEmployeeAuthStore((s) => s.setSession);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sso=')) return;
    try {
      const payload = JSON.parse(decodeURIComponent(hash.slice(5)));
      if (payload?.token && payload?.user) {
        setSession(payload.token, payload.user);
      }
    } catch {
      // Ignore malformed SSO payload
    } finally {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [setSession]);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {token ? <EmployeeDashboard /> : <EmployeeLoginScreen />}
          <ToastContainer />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default AppRoot;

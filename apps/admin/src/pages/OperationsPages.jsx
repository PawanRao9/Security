import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Modal, SearchBar, Table, Tabs, useToastStore } from '@safetrue/ui';
import { adminApi, useAdminAuthStore } from '../adminApi.js';

export function CustomersPage() {
  const token = useAdminAuthStore((s) => s.token);
  const addToast = useToastStore((s) => s.addToast);
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [noteText, setNoteText] = useState('');

  const { data: customers = [] } = useQuery({
    queryKey: ['admin-customers', search],
    queryFn: () => adminApi.getCustomers(token, search),
  });
  const { data: detail, refetch: refetchDetail } = useQuery({
    queryKey: ['admin-customer-detail', selectedUserId],
    queryFn: () => adminApi.getCustomerDetail(token, selectedUserId),
    enabled: Boolean(selectedUserId),
  });

  const noteMutation = useMutation({
    mutationFn: () => adminApi.addCustomerNote(token, selectedUserId, noteText),
    onSuccess: () => {
      setNoteText('');
      refetchDetail();
      addToast({ variant: 'success', title: 'Note Added' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Customer Management</h1>
        <SearchBar value={search} onChange={setSearch} placeholder="Search customers..." className="w-72" />
      </div>

      <Table
        data={customers}
        emptyTitle="No customers found"
        columns={[
          { key: 'fullName', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'phone', header: 'Phone' },
          { key: 'organization', header: 'Organization' },
          {
            key: 'actions',
            header: 'Profile',
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelectedUserId(r.userId)}>
                View &amp; Notes
              </Button>
            ),
          },
        ]}
      />

      <Modal open={Boolean(selectedUserId)} onClose={() => setSelectedUserId(null)} title="Customer Profile & Notes" maxWidth="max-w-xl">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-[#F7FAFF]">
              <p className="font-bold text-[#071C42]">{detail.profile?.fullName}</p>
              <p className="text-xs text-slate-600">{detail.profile?.email} • {detail.profile?.phone || 'No phone'}</p>
              <p className="text-xs text-slate-500 mt-1">Addresses: {detail.addresses?.length || 0}</p>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-xs uppercase text-slate-500">Internal Notes</p>
              {detail.notes?.map((n) => (
                <div key={n._id} className="p-2.5 rounded-lg bg-slate-50 text-xs">
                  <p>{n.note}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{n.authorEmail}</p>
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add internal note..." className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <Button variant="accent" size="sm" onClick={() => noteMutation.mutate()}>Add</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function EmployeesPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    designation: 'Security Guard',
    department: 'Physical Security Operations',
    identityType: 'AADHAAR',
    identityLast4: '',
    skills: 'Access Control, Patrolling',
    assignedLocations: 'Bhadrak',
    emergencyName: '',
    emergencyRelation: 'Spouse',
    emergencyPhone: '',
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['admin-employees', search],
    queryFn: () => adminApi.getEmployees(token, search),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createEmployee(token, {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        designation: form.designation,
        department: form.department,
        identityType: form.identityType,
        identityLast4: form.identityLast4,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        assignedLocations: form.assignedLocations.split(',').map((s) => s.trim()).filter(Boolean),
        emergencyContact: {
          name: form.emergencyName,
          relation: form.emergencyRelation,
          phone: form.emergencyPhone,
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-employees'] });
      addToast({ variant: 'success', title: 'Employee Added' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-xs';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Employee Management</h1>
        <div className="flex gap-2">
          <SearchBar value={search} onChange={setSearch} placeholder="Search employees..." className="w-64" />
          <Button variant="accent" size="sm" onClick={() => setModalOpen(true)}>+ Add Employee</Button>
        </div>
      </div>

      <Table
        data={employees}
        emptyTitle="No employees registered yet"
        columns={[
          { key: 'employeeCode', header: 'Code' },
          { key: 'fullName', header: 'Name' },
          { key: 'designation', header: 'Designation' },
          { key: 'phone', header: 'Phone' },
          { key: 'employmentStatus', header: 'Status' },
          { key: 'availabilityStatus', header: 'Availability' },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Employee" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <input required placeholder="Full Name *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} />
          <input required type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
          <input required placeholder="10-digit Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          <input required placeholder="Designation *" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputClass} />
          <input required placeholder="ID Last 4 Digits (e.g. 4321) *" value={form.identityLast4} onChange={(e) => setForm({ ...form, identityLast4: e.target.value })} className={inputClass} />
          <input placeholder="Skills (comma-separated)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className={inputClass} />
          <input required placeholder="Emergency Contact Name *" value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} className={inputClass} />
          <input required placeholder="Emergency Contact Phone *" value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} className={inputClass} />
          <div className="sm:col-span-2 pt-2">
            <Button type="submit" variant="accent" className="w-full" loading={createMutation.isPending}>Save Employee</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SchedulingPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [unfilledOnly, setUnfilledOnly] = useState(false);
  const [form, setForm] = useState({
    title: 'Main Gate Security Shift',
    location: 'Charampa, Bhadrak',
    startTime: '',
    endTime: '',
    requiredCount: 1,
    assignedEmployeeIds: '',
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ['admin-shifts', unfilledOnly],
    queryFn: () => adminApi.getShifts(token, unfilledOnly),
  });
  const { data: changeRequests = [] } = useQuery({
    queryKey: ['admin-shift-changes'],
    queryFn: () => adminApi.getShiftChangeRequests(token),
  });
  const { data: leaves = [] } = useQuery({
    queryKey: ['admin-leaves'],
    queryFn: () => adminApi.getLeaves(token),
  });
  const { data: attendance = [] } = useQuery({
    queryKey: ['admin-attendance'],
    queryFn: () => adminApi.getAttendance(token),
  });

  const createShiftMutation = useMutation({
    mutationFn: () =>
      adminApi.createShift(token, {
        ...form,
        assignedEmployeeIds: form.assignedEmployeeIds
          ? form.assignedEmployeeIds.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-shifts'] });
      addToast({ variant: 'success', title: 'Shift Created' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Conflict / Error', message: err.message }),
  });

  const leaveMutation = useMutation({
    mutationFn: ({ id, decision }) => adminApi.decideLeave(token, id, decision),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-leaves'] }),
  });

  const shiftChangeMutation = useMutation({
    mutationFn: ({ id, decision }) => adminApi.decideShiftChange(token, id, decision),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-shift-changes'] }),
  });

  const inputClass = 'rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white';

  const tabs = [
    {
      id: 'shifts',
      label: `Shifts (${shifts.length})`,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#071C42]">
              <input type="checkbox" checked={unfilledOnly} onChange={(e) => setUnfilledOnly(e.target.checked)} />
              Show Unfilled Duties Only
            </label>
          </div>
          <Table
            data={shifts}
            emptyTitle="No duty shifts scheduled"
            columns={[
              { key: 'shiftCode', header: 'Code' },
              { key: 'title', header: 'Title' },
              { key: 'location', header: 'Location' },
              { key: 'startTime', header: 'Start', render: (r) => new Date(r.startTime).toLocaleString() },
              { key: 'endTime', header: 'End', render: (r) => new Date(r.endTime).toLocaleString() },
              {
                key: 'assigned',
                header: 'Coverage',
                render: (r) => `${r.assignedEmployeeIds?.length || 0} / ${r.requiredCount}`,
              },
              { key: 'status', header: 'Status' },
            ]}
          />
        </div>
      ),
    },
    {
      id: 'leaves',
      label: `Leave Requests (${leaves.length})`,
      content: (
        <Table
          data={leaves}
          emptyTitle="No leave requests"
          columns={[
            { key: 'leaveRef', header: 'Ref' },
            { key: 'employeeName', header: 'Employee' },
            { key: 'leaveType', header: 'Type' },
            { key: 'reason', header: 'Reason' },
            { key: 'status', header: 'Status' },
            {
              key: 'actions',
              header: 'Decision',
              render: (r) =>
                r.status === 'PENDING' ? (
                  <div className="flex gap-1.5">
                    <Button variant="teal" size="sm" onClick={() => leaveMutation.mutate({ id: r._id, decision: 'APPROVE' })}>Approve</Button>
                    <Button variant="danger" size="sm" onClick={() => leaveMutation.mutate({ id: r._id, decision: 'REJECT' })}>Reject</Button>
                  </div>
                ) : null,
            },
          ]}
        />
      ),
    },
    {
      id: 'changes',
      label: `Shift Changes (${changeRequests.length})`,
      content: (
        <Table
          data={changeRequests}
          emptyTitle="No shift change requests"
          columns={[
            { key: 'employeeName', header: 'Employee' },
            { key: 'reason', header: 'Reason' },
            { key: 'status', header: 'Status' },
            {
              key: 'actions',
              header: 'Decision',
              render: (r) =>
                r.status === 'PENDING' ? (
                  <div className="flex gap-1.5">
                    <Button variant="teal" size="sm" onClick={() => shiftChangeMutation.mutate({ id: r._id, decision: 'APPROVE' })}>Approve</Button>
                    <Button variant="danger" size="sm" onClick={() => shiftChangeMutation.mutate({ id: r._id, decision: 'REJECT' })}>Reject</Button>
                  </div>
                ) : null,
            },
          ]}
        />
      ),
    },
    {
      id: 'attendance',
      label: `Attendance (${attendance.length})`,
      content: (
        <Table
          data={attendance}
          emptyTitle="No attendance records yet"
          columns={[
            { key: 'employeeEmail', header: 'Employee' },
            { key: 'checkInAt', header: 'Check-In', render: (r) => new Date(r.checkInAt).toLocaleString() },
            { key: 'checkOutAt', header: 'Check-Out', render: (r) => (r.checkOutAt ? new Date(r.checkOutAt).toLocaleString() : 'Active') },
            { key: 'status', header: 'Status' },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Duty &amp; Shift Scheduling</h1>

      <Card className="p-5 space-y-3">
        <h2 className="font-bold text-sm text-[#071C42]">Create Shift (Overlap-Protected)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <input placeholder="Shift Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
          <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputClass} />
          <input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className={inputClass} />
          <input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className={inputClass} />
          <input placeholder="Employee User IDs (comma)" value={form.assignedEmployeeIds} onChange={(e) => setForm({ ...form, assignedEmployeeIds: e.target.value })} className={inputClass} />
          <Button variant="accent" size="sm" loading={createShiftMutation.isPending} onClick={() => createShiftMutation.mutate()}>Create Shift</Button>
        </div>
      </Card>

      <Tabs tabs={tabs} defaultTab="shifts" />
    </div>
  );
}

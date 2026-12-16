import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Table, Tabs, useToastStore } from '@safetrue/ui';
import { ROLE_LIST } from '@safetrue/config/constants';
import { adminApi, useAdminAuthStore } from '../adminApi.js';

export function ServicesAndCmsPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const { data: services = [] } = useQuery({ queryKey: ['admin-services'], queryFn: adminApi.getServices });
  const { data: publicConfig } = useQuery({ queryKey: ['admin-public-config'], queryFn: adminApi.getPublicConfig });
  const [emailInput, setEmailInput] = useState('');
  const [hoursInput, setHoursInput] = useState('');
  const [bannerText, setBannerText] = useState('');

  useEffect(() => {
    if (publicConfig) {
      setEmailInput(publicConfig.email || '');
      setHoursInput(publicConfig.officeHours || '');
      setBannerText(publicConfig.cmsContent?.bannerText || '');
    }
  }, [publicConfig]);

  const configMutation = useMutation({
    mutationFn: (payload) => adminApi.updatePublicConfig(token, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-public-config'] });
      addToast({ variant: 'success', title: 'CMS & Config Saved' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const archiveMutation = useMutation({
    mutationFn: (id) => adminApi.archiveService(token, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-services'] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Services &amp; Content Management</h1>
      <Tabs
        defaultTab="services"
        tabs={[
          {
            id: 'services',
            label: `Services (${services.length})`,
            content: (
              <Table
                data={services}
                columns={[
                  { key: 'title', header: 'Service Title' },
                  { key: 'category', header: 'Category' },
                  { key: 'isActive', header: 'Active', render: (r) => (r.isActive ? 'Yes' : 'Archived') },
                  {
                    key: 'actions',
                    header: 'Action',
                    render: (r) =>
                      r.isActive && r._id ? (
                        <Button variant="danger" size="sm" onClick={() => archiveMutation.mutate(r._id)}>Archive</Button>
                      ) : null,
                  },
                ]}
              />
            ),
          },
          {
            id: 'cms',
            label: 'Company Info & CMS',
            content: (
              <Card className="p-6 max-w-xl space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Official Email</label>
                  <input value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Office Hours</label>
                  <input value={hoursInput} onChange={(e) => setHoursInput(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Homepage Banner Announcement</label>
                  <input value={bannerText} onChange={(e) => setBannerText(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <Button
                  variant="accent"
                  loading={configMutation.isPending}
                  onClick={() =>
                    configMutation.mutate({
                      email: emailInput.trim() || null,
                      officeHours: hoursInput.trim() || null,
                      cmsContent: { bannerText: bannerText.trim() || null },
                    })
                  }
                >
                  Save CMS Settings
                </Button>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}

export function CareersAndSupportPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const { data: applications = [] } = useQuery({ queryKey: ['admin-applications'], queryFn: () => adminApi.getApplications(token) });
  const { data: tickets = [] } = useQuery({ queryKey: ['admin-tickets'], queryFn: () => adminApi.getTickets(token) });

  const appStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateApplicationStatus(token, id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-applications'] }),
  });

  const ticketStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateTicket(token, id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tickets'] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Careers &amp; Support Administration</h1>
      <Tabs
        defaultTab="applications"
        tabs={[
          {
            id: 'applications',
            label: `Job Applications (${applications.length})`,
            content: (
              <Table
                data={applications}
                emptyTitle="No job applications yet"
                columns={[
                  { key: 'referenceCode', header: 'Ref' },
                  { key: 'fullName', header: 'Applicant' },
                  { key: 'positionTitle', header: 'Position' },
                  { key: 'city', header: 'City' },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (r) => (
                      <select
                        value={r.status || 'new'}
                        onChange={(e) => appStatusMutation.mutate({ id: r._id, status: e.target.value })}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      >
                        {['new', 'shortlisted', 'interviewing', 'hired', 'archived'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ),
                  },
                ]}
              />
            ),
          },
          {
            id: 'tickets',
            label: `Support Tickets (${tickets.length})`,
            content: (
              <Table
                data={tickets}
                emptyTitle="No support tickets yet"
                columns={[
                  { key: 'ticketNumber', header: 'Ticket #' },
                  { key: 'category', header: 'Category' },
                  { key: 'priority', header: 'Priority' },
                  { key: 'subject', header: 'Subject' },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (r) => (
                      <select
                        value={r.status}
                        onChange={(e) => ticketStatusMutation.mutate({ id: r._id, status: e.target.value })}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      >
                        {['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ),
                  },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

export function NotificationsAndSystemPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [broadcast, setBroadcast] = useState({ targetRole: 'ALL', title: '', message: '', sendEmail: false });

  const { data: users = [] } = useQuery({ queryKey: ['admin-users'], queryFn: () => adminApi.getUsers(token) });
  const { data: auditLogs = [] } = useQuery({ queryKey: ['admin-audit-logs'], queryFn: () => adminApi.getAuditLogs(token) });
  const { data: notifications = [] } = useQuery({ queryKey: ['admin-notifications'], queryFn: () => adminApi.getNotifications(token) });

  const broadcastMutation = useMutation({
    mutationFn: () => adminApi.broadcastNotification(token, broadcast),
    onSuccess: () => {
      setBroadcast({ targetRole: 'ALL', title: '', message: '', sendEmail: false });
      qc.invalidateQueries({ queryKey: ['admin-notifications'] });
      addToast({ variant: 'success', title: 'Announcement Sent' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }) => adminApi.updateUserRole(token, userId, role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      addToast({ variant: 'success', title: 'Role Updated' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Notifications, RBAC &amp; Audit Logs</h1>
      <Tabs
        defaultTab="broadcast"
        tabs={[
          {
            id: 'broadcast',
            label: 'Send Announcement',
            content: (
              <Card className="p-6 max-w-xl space-y-3">
                <select value={broadcast.targetRole} onChange={(e) => setBroadcast({ ...broadcast, targetRole: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                  <option value="ALL">All Users (Public + Portals)</option>
                  <option value="CUSTOMER">Customers</option>
                  <option value="EMPLOYEE">Employees</option>
                  <option value="ADMIN">Admins</option>
                </select>
                <input placeholder="Announcement Title *" value={broadcast.title} onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <textarea rows={3} placeholder="Message *" value={broadcast.message} onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <Button variant="accent" loading={broadcastMutation.isPending} onClick={() => broadcastMutation.mutate()}>Broadcast Notification</Button>
              </Card>
            ),
          },
          {
            id: 'logs',
            label: `Delivery Logs (${notifications.length})`,
            content: (
              <Table
                data={notifications}
                emptyTitle="No notification logs"
                columns={[
                  { key: 'type', header: 'Type' },
                  { key: 'title', header: 'Title' },
                  { key: 'audience', header: 'Audience' },
                  { key: 'emailSent', header: 'Email', render: (r) => (r.channels?.emailSent ? 'Sent' : 'In-App Only') },
                ]}
              />
            ),
          },
          {
            id: 'users',
            label: `Roles & Users (${users.length})`,
            content: (
              <Table
                data={users}
                columns={[
                  { key: 'fullName', header: 'Name' },
                  { key: 'email', header: 'Email' },
                  {
                    key: 'role',
                    header: 'Role',
                    render: (r) => (
                      <select
                        value={r.role}
                        onChange={(e) => roleMutation.mutate({ userId: r._id, role: e.target.value })}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      >
                        {ROLE_LIST.map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    ),
                  },
                ]}
              />
            ),
          },
          {
            id: 'audit',
            label: `Audit Logs (${auditLogs.length})`,
            content: (
              <Table
                data={auditLogs}
                emptyTitle="No audit events yet"
                columns={[
                  { key: 'action', header: 'Action' },
                  { key: 'resource', header: 'Resource' },
                  { key: 'actorId', header: 'Actor' },
                  { key: 'createdAt', header: 'Timestamp', render: (r) => new Date(r.createdAt).toLocaleString() },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { Button, Card, Table } from '@safetrue/ui';
import { formatCurrencyINR } from '@safetrue/localization';
import { adminApi, downloadProtectedFile, useAdminAuthStore } from '../adminApi.js';

export function DashboardOverviewPage() {
  const token = useAdminAuthStore((s) => s.token);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const qs =
    fromDate || toDate
      ? `?${new URLSearchParams({ ...(fromDate ? { from: fromDate } : {}), ...(toDate ? { to: toDate } : {}) })}`
      : '';

  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics', fromDate, toDate],
    queryFn: () => adminApi.getAnalytics(token, qs),
  });
  const { data: revenue } = useQuery({
    queryKey: ['admin-revenue', fromDate, toDate],
    queryFn: () => adminApi.getRevenueAnalytics(token, qs),
  });
  const { data: customers = [] } = useQuery({ queryKey: ['admin-customers'], queryFn: () => adminApi.getCustomers(token) });
  const { data: employees = [] } = useQuery({ queryKey: ['admin-employees'], queryFn: () => adminApi.getEmployees(token) });
  const { data: bookings = [] } = useQuery({ queryKey: ['admin-bookings'], queryFn: () => adminApi.getBookings(token) });
  const { data: shifts = [] } = useQuery({ queryKey: ['admin-shifts'], queryFn: () => adminApi.getShifts(token) });

  const availableEmployees = employees.filter((e) => e.availabilityStatus === 'AVAILABLE').length;

  const kpis = [
    { label: 'Total Customers', value: customers.length },
    { label: 'Total Employees', value: `${employees.length} (${availableEmployees} Avail)` },
    { label: 'Total Inquiries', value: analytics?.totalInquiries ?? 0 },
    { label: 'Total Bookings', value: analytics?.totalBookings ?? 0 },
    { label: 'Active Bookings', value: analytics?.activeBookings ?? 0 },
    { label: 'Pending Bookings', value: analytics?.pendingBookings ?? 0 },
    { label: 'Completed Bookings', value: analytics?.completedBookings ?? 0 },
    { label: 'Payments Received', value: formatCurrencyINR(revenue?.totalPaymentsReceived ?? 0) },
    { label: 'Pending Payments', value: formatCurrencyINR(revenue?.pendingPaymentsAmount ?? 0) },
    { label: 'Refund Totals', value: formatCurrencyINR(revenue?.refundTotals ?? 0) },
  ];

  const monthlyData = revenue?.monthlyRevenue?.length ? revenue.monthlyRevenue : [{ month: 'Current', revenue: 0 }];
  const serviceData = analytics?.servicePopularity?.length
    ? analytics.servicePopularity
    : [{ serviceSlug: 'No bookings', count: 0 }];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Executive Operations Dashboard</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white" />
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white" />
          <Button variant="outline" size="sm" onClick={() => downloadProtectedFile(`/analytics/export/csv${qs}`, token, 'safetrue-analytics.csv')}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => downloadProtectedFile(`/analytics/export/pdf${qs}`, token, 'safetrue-analytics.pdf')}>
            <Download className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">{k.label}</p>
            <p className="font-display text-xl font-extrabold text-[#071C42] mt-1">{k.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="font-bold text-sm text-[#071C42] mb-4">Monthly Revenue (INR)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#19A7A0" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold text-sm text-[#071C42] mb-4">Bookings by Service</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="serviceSlug" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#123D78" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#071C42]">Recent Bookings</h2>
          <Table
            data={bookings.slice(0, 5)}
            emptyTitle="No bookings yet"
            columns={[
              { key: 'referenceCode', header: 'Ref' },
              { key: 'customerName', header: 'Customer' },
              { key: 'serviceSlug', header: 'Service' },
              { key: 'status', header: 'Status' },
            ]}
          />
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-[#071C42]">Upcoming Duty Shifts</h2>
          <Table
            data={shifts.slice(0, 5)}
            emptyTitle="No shifts scheduled"
            columns={[
              { key: 'shiftCode', header: 'Shift' },
              { key: 'title', header: 'Title' },
              { key: 'location', header: 'Location' },
              { key: 'status', header: 'Status' },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

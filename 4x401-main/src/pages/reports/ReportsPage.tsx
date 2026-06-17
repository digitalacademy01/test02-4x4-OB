import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Download, FileText, TrendingUp, Users, RefreshCw, DollarSign, Target } from 'lucide-react';
import * as XLSX from 'xlsx';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];

export function ReportsPage() {
  const { user } = useAuth();
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const [serviceReport, setServiceReport] = useState<any[]>([]);
  const [customerReport, setCustomerReport] = useState<any[]>([]);
  const [commissionReport, setCommissionReport] = useState<any[]>([]);
  const [leadsReport, setLeadsReport] = useState<any[]>([]);
  const [commissionPaymentsReport, setCommissionPaymentsReport] = useState<any[]>([]);
  const [categoryChart, setCategoryChart] = useState<any[]>([]);
  const [statusChart, setStatusChart] = useState<any[]>([]);
  const [leadsSourceChart, setLeadsSourceChart] = useState<any[]>([]);

  useEffect(() => { fetchReports(); }, [user, dateFrom, dateTo]);

  const fetchReports = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Services report
      let svcQ = supabase.from('services')
        .select('*, customers(name, customer_id, mobile)')
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo + 'T23:59:59')
        .order('created_at', { ascending: false });
      if (user.role === 'retailer') svcQ = svcQ.eq('retailer_id', user.id);
      if (user.role === 'distributor') svcQ = svcQ.eq('distributor_id', user.id);
      const { data: svcs } = await svcQ;

      setServiceReport(svcs || []);

      // Category breakdown
      const catMap: Record<string, number> = {};
      svcs?.forEach(s => { catMap[s.category || 'Uncategorized'] = (catMap[s.category || 'Uncategorized'] || 0) + 1; });
      setCategoryChart(Object.entries(catMap).map(([name, value]) => ({ name, value })));

      // Status breakdown
      const statusMap: Record<string, number> = {};
      svcs?.forEach(s => { statusMap[s.status] = (statusMap[s.status] || 0) + 1; });
      setStatusChart(Object.entries(statusMap).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value })));

      // Customers report
      let custQ = supabase.from('customers')
        .select('*')
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo + 'T23:59:59')
        .order('created_at', { ascending: false });
      if (user.role === 'retailer') custQ = custQ.eq('retailer_id', user.id);
      if (user.role === 'distributor') custQ = custQ.eq('distributor_id', user.id);
      const { data: custs } = await custQ;
      setCustomerReport(custs || []);

      // Commission report (simplified - just commission_amount per service)
      const commData = (svcs || []).map(s => ({
        service_id: s.service_id,
        name: s.name,
        commission_amount: s.commission_amount || 0,
        date: s.created_at,
      }));
      setCommissionReport(commData);

      // Leads report
      let leadsQ = supabase.from('leads')
        .select('*')
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo + 'T23:59:59')
        .order('created_at', { ascending: false });
      if (user.role === 'retailer') leadsQ = leadsQ.eq('retailer_id', user.id);
      if (user.role === 'distributor') leadsQ = leadsQ.eq('distributor_id', user.id);
      const { data: leads } = await leadsQ;
      setLeadsReport(leads || []);

      // Leads by source chart
      const sourceMap: Record<string, number> = {};
      leads?.forEach(l => { sourceMap[l.source || 'Unknown'] = (sourceMap[l.source || 'Unknown'] || 0) + 1; });
      setLeadsSourceChart(Object.entries(sourceMap).map(([name, value]) => ({ name, value })));

      // Commission payments report
      const { data: payments } = await supabase.from('commission_payments')
        .select('*, commissions(*)')
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo + 'T23:59:59')
        .order('created_at', { ascending: false });
      setCommissionPaymentsReport(payments || []);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = (data: any[], filename: string, headers: { key: string; label: string }[]) => {
    const rows = data.map(row => {
      const obj: Record<string, any> = {};
      headers.forEach(h => { obj[h.label] = row[h.key]; });
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `${filename}_${dateFrom}_${dateTo}.xlsx`);
  };

  const exportToCSV = (data: any[], filename: string, headers: { key: string; label: string }[]) => {
    const csvRows = [headers.map(h => h.label).join(',')];
    data.forEach(row => {
      const values = headers.map(h => {
        const val = row[h.key] ?? '';
        return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
      });
      csvRows.push(values.join(','));
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${dateFrom}_${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalRevenue = serviceReport.reduce((s, r) => s + (r.selling_price || 0), 0);
  const totalServices = serviceReport.length;
  const totalCommission = commissionReport.reduce((s, r) => s + r.commission_amount, 0);
  const leadsConverted = leadsReport.filter(l => l.status === 'converted').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Business analytics and exportable reports</p>
        </div>
        <Button variant="outline" onClick={fetchReports} isLoading={loading}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <Input label="From Date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
            <Input label="To Date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
            <Button onClick={fetchReports} isLoading={loading}>Generate Report</Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: <TrendingUp className="h-5 w-5" />, color: 'bg-green-50 text-green-600 dark:bg-green-900/20' },
          { label: 'Total Services', value: totalServices.toString(), icon: <FileText className="h-5 w-5" />, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20' },
          { label: 'Pending Commission', value: formatCurrency(totalCommission), icon: <DollarSign className="h-5 w-5" />, color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20' },
          { label: 'Leads Converted', value: leadsConverted.toString(), icon: <Target className="h-5 w-5" />, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20' },
        ].map(card => (
          <Card key={card.label}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>{card.icon}</div>
                <div>
                  <p className="text-xs text-muted-foreground">{card.label}</p>
                  <p className="text-xl font-bold">{card.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold">Services by Category</CardTitle></CardHeader>
          <CardContent>
            {categoryChart.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">No data in range</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categoryChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {categoryChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold">Services by Status</CardTitle></CardHeader>
          <CardContent>
            {statusChart.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">No data in range</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={statusChart} margin={{ bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-30} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {leadsSourceChart.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Leads by Source</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={leadsSourceChart} margin={{ bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-30} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs defaultTab="services">
        <TabList>
          <TabTrigger value="services">Services ({serviceReport.length})</TabTrigger>
          <TabTrigger value="commission">Commission</TabTrigger>
          <TabTrigger value="leads">Leads ({leadsReport.length})</TabTrigger>
          <TabTrigger value="customers">Customers ({customerReport.length})</TabTrigger>
          <TabTrigger value="commission-payments">Commission Payments ({commissionPaymentsReport.length})</TabTrigger>
        </TabList>

        <TabContent value="services">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Service Report</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportToExcel(serviceReport, 'services_report', [
                    { key: 'service_id', label: 'Service ID' }, { key: 'name', label: 'Service Name' },
                    { key: 'customers.name', label: 'Customer' }, { key: 'status', label: 'Status' },
                    { key: 'payment_status', label: 'Payment Status' }, { key: 'selling_price', label: 'Selling Price' },
                    { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportToCSV(serviceReport, 'services_report', [
                    { key: 'service_id', label: 'Service ID' }, { key: 'name', label: 'Service Name' },
                    { key: 'customers.name', label: 'Customer' }, { key: 'status', label: 'Status' },
                    { key: 'payment_status', label: 'Payment Status' }, { key: 'selling_price', label: 'Selling Price' },
                    { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Selling Price</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : serviceReport.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No services in this date range</TableCell></TableRow>
                  ) : serviceReport.map(s => (
                    <TableRow key={s.id}>
                      <TableCell><span className="font-mono text-xs">{s.service_id}</span></TableCell>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-sm">{s.customers?.name}</TableCell>
                      <TableCell><Badge className={getStatusColor(s.status)}>{s.status.replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell><Badge className={getStatusColor(s.payment_status)}>{s.payment_status.replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell className="font-semibold">{formatCurrency(s.selling_price)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(s.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>

        <TabContent value="commission">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Commission Report</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportToExcel(commissionReport, 'commission_report', [
                    { key: 'service_id', label: 'Service ID' }, { key: 'name', label: 'Service' },
                    { key: 'commission_amount', label: 'Commission Amount' }, { key: 'date', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportToCSV(commissionReport, 'commission_report', [
                    { key: 'service_id', label: 'Service ID' }, { key: 'name', label: 'Service' },
                    { key: 'commission_amount', label: 'Commission Amount' }, { key: 'date', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Commission Amount</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissionReport.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No data</TableCell></TableRow>
                  ) : commissionReport.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <p className="font-medium text-sm">{r.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{r.service_id}</p>
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(r.commission_amount)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(r.date)}</TableCell>
                    </TableRow>
                  ))}
                  {commissionReport.length > 0 && (
                    <TableRow className="bg-muted/30 font-bold">
                      <TableCell>TOTAL</TableCell>
                      <TableCell>{formatCurrency(totalCommission)}</TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>

        <TabContent value="leads">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Leads Report</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportToExcel(leadsReport, 'leads_report', [
                    { key: 'id', label: 'Lead ID' }, { key: 'name', label: 'Name' },
                    { key: 'phone', label: 'Phone' }, { key: 'source', label: 'Source' },
                    { key: 'status', label: 'Status' }, { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportToCSV(leadsReport, 'leads_report', [
                    { key: 'id', label: 'Lead ID' }, { key: 'name', label: 'Name' },
                    { key: 'phone', label: 'Phone' }, { key: 'source', label: 'Source' },
                    { key: 'status', label: 'Status' }, { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lead ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leadsReport.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No leads in this date range</TableCell></TableRow>
                  ) : leadsReport.map(l => (
                    <TableRow key={l.id}>
                      <TableCell><span className="font-mono text-xs">{l.id}</span></TableCell>
                      <TableCell className="font-medium">{l.name}</TableCell>
                      <TableCell>{l.phone}</TableCell>
                      <TableCell><Badge variant="outline">{l.source || 'Unknown'}</Badge></TableCell>
                      <TableCell><Badge className={getStatusColor(l.status)}>{l.status.replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(l.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>

        <TabContent value="customers">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Customers Report</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportToExcel(customerReport, 'customers_report', [
                    { key: 'customer_id', label: 'Customer ID' }, { key: 'name', label: 'Name' },
                    { key: 'mobile', label: 'Mobile' }, { key: 'email', label: 'Email' },
                    { key: 'occupation', label: 'Occupation' }, { key: 'created_at', label: 'Registration Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportToCSV(customerReport, 'customers_report', [
                    { key: 'customer_id', label: 'Customer ID' }, { key: 'name', label: 'Name' },
                    { key: 'mobile', label: 'Mobile' }, { key: 'email', label: 'Email' },
                    { key: 'occupation', label: 'Occupation' }, { key: 'created_at', label: 'Registration Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Registered</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customerReport.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No new customers in range</TableCell></TableRow>
                  ) : customerReport.map(c => (
                    <TableRow key={c.id}>
                      <TableCell><span className="font-mono text-xs text-primary">{c.customer_id}</span></TableCell>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.mobile}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.email || '—'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>

        <TabContent value="commission-payments">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Commission Payments Report</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportToExcel(commissionPaymentsReport, 'commission_payments_report', [
                    { key: 'id', label: 'Payment ID' }, { key: 'amount', label: 'Amount' },
                    { key: 'status', label: 'Status' }, { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export Excel
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportToCSV(commissionPaymentsReport, 'commission_payments_report', [
                    { key: 'id', label: 'Payment ID' }, { key: 'amount', label: 'Amount' },
                    { key: 'status', label: 'Status' }, { key: 'created_at', label: 'Date' },
                  ])}>
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissionPaymentsReport.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No commission payments in range</TableCell></TableRow>
                  ) : commissionPaymentsReport.map(p => (
                    <TableRow key={p.id}>
                      <TableCell><span className="font-mono text-xs">{p.id}</span></TableCell>
                      <TableCell className="font-semibold">{formatCurrency(p.amount)}</TableCell>
                      <TableCell><Badge className={getStatusColor(p.status)}>{p.status.replace(/_/g, ' ')}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(p.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>
      </Tabs>
    </div>
  );
}

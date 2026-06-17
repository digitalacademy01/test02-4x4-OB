import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/utils';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Users, FileText, Clock,
  CheckCircle, Plus, Upload, ExternalLink,
  ArrowUpRight, ArrowDownRight, Bot, Target, DollarSign,
} from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    todayIncome: 0, todayExpense: 0, todayProfit: 0,
    monthlyIncome: 0, monthlyExpense: 0, monthlyProfit: 0,
    totalCustomers: 0, activeCustomers: 0,
    totalServices: 0, pendingServices: 0, completedServices: 0,
    totalLeads: 0, assignedLeads: 0,
    pendingCommission: 0, overdueCommission: 0,
    todayCommission: 0, monthlyCommission: 0,
  });
  const [pendingServices, setPendingServices] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [serviceStatusData, setServiceStatusData] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    fetchSettings();
  }, [user]);

  const fetchSettings = async () => {
    const { data } = await supabase.from('settings').select('key, value');
    if (data) {
      setSettings(Object.fromEntries(data.map((s: any) => [s.key, s.value])));
    }
  };

  const fetchDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

      // Customers
      let cq = supabase.from('customers').select('*', { count: 'exact', head: true });
      if (user.role === 'retailer') cq = cq.eq('retailer_id', user.id);
      if (user.role === 'distributor') cq = cq.eq('distributor_id', user.id);
      const { count: totalCustomers } = await cq;

      // Services
      let sq = supabase.from('services').select('*');
      if (user.role === 'retailer') sq = sq.eq('retailer_id', user.id);
      if (user.role === 'distributor') sq = sq.eq('distributor_id', user.id);
      const { data: servicesData } = await sq;

      const totalServices = servicesData?.length || 0;
      const pending = servicesData?.filter(s => !['completed', 'delivered'].includes(s.status)).length || 0;
      const completed = servicesData?.filter(s => ['completed', 'delivered'].includes(s.status)).length || 0;

      // Service status breakdown for chart
      const statusCounts: Record<string, number> = {};
      servicesData?.forEach(s => { statusCounts[s.status] = (statusCounts[s.status] || 0) + 1; });
      const statusChartData = Object.entries(statusCounts).map(([name, count]) => ({ name: name.replace(/_/g, ' '), count }));

      // Leads
      const { count: totalLeads } = await supabase.from('leads').select('*', { count: 'exact', head: true });
      const { count: assignedLeads } = await supabase.from('leads').select('*', { count: 'exact', head: true }).in('status', ['assigned', 'in_progress']);

      // Finance
      const { data: todayIncomeData } = await supabase.from('income_expenses').select('amount').eq('type', 'income').gte('date', today);
      const { data: todayExpenseData } = await supabase.from('income_expenses').select('amount').eq('type', 'expense').gte('date', today);
      const { data: monthlyIncomeData } = await supabase.from('income_expenses').select('amount').eq('type', 'income').gte('date', firstDayOfMonth);
      const { data: monthlyExpenseData } = await supabase.from('income_expenses').select('amount').eq('type', 'expense').gte('date', firstDayOfMonth);

      const todayIncome = todayIncomeData?.reduce((s, i) => s + i.amount, 0) || 0;
      const todayExpense = todayExpenseData?.reduce((s, i) => s + i.amount, 0) || 0;
      const monthlyIncome = monthlyIncomeData?.reduce((s, i) => s + i.amount, 0) || 0;
      const monthlyExpense = monthlyExpenseData?.reduce((s, i) => s + i.amount, 0) || 0;

      // Commission (super_admin only)
      let pendingCommissionAmount = 0;
      let overdueCommissionAmount = 0;
      let todayCommissionAmount = 0;
      let monthlyCommissionAmount = 0;

      if (user.role === 'super_admin') {
        const { data: pendingCommissions } = await supabase.from('commissions').select('amount, created_at').eq('status', 'pending');
        const { data: overdueCommissions } = await supabase.from('commissions').select('amount, created_at').eq('status', 'overdue');
        const { data: todayCommissions } = await supabase.from('commissions').select('amount, created_at').gte('created_at', today).eq('status', 'completed');
        const { data: monthlyCommissions } = await supabase.from('commissions').select('amount, created_at').gte('created_at', firstDayOfMonth).eq('status', 'completed');

        pendingCommissionAmount = pendingCommissions?.reduce((s, c) => s + (c.amount || 0), 0) || 0;
        overdueCommissionAmount = overdueCommissions?.reduce((s, c) => s + (c.amount || 0), 0) || 0;
        todayCommissionAmount = todayCommissions?.reduce((s, c) => s + (c.amount || 0), 0) || 0;
        monthlyCommissionAmount = monthlyCommissions?.reduce((s, c) => s + (c.amount || 0), 0) || 0;
      }

      // 7-day revenue chart
      const last7 = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split('T')[0];
      });

      const chartPromises = last7.map(async (date) => {
        const { data: inc } = await supabase.from('income_expenses').select('amount').eq('type', 'income').gte('date', date).lt('date', date + 'T23:59:59');
        const { data: exp } = await supabase.from('income_expenses').select('amount').eq('type', 'expense').gte('date', date).lt('date', date + 'T23:59:59');
        const income = inc?.reduce((s, i) => s + i.amount, 0) || 0;
        const expense = exp?.reduce((s, i) => s + i.amount, 0) || 0;
        return { date: new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), income, expense, profit: income - expense };
      });
      const chartRes = await Promise.all(chartPromises);

      // Pending services list
      let pendingQ = supabase.from('services').select('*, customers(name, mobile)').not('status', 'in', '("completed","delivered")').order('created_at', { ascending: false }).limit(5);
      if (user.role === 'retailer') pendingQ = pendingQ.eq('retailer_id', user.id);
      if (user.role === 'distributor') pendingQ = pendingQ.eq('distributor_id', user.id);
      const { data: pendingData } = await pendingQ;

      // Recent activity
      const { data: activities } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(8);

      setStats({
        todayIncome, todayExpense, todayProfit: todayIncome - todayExpense,
        monthlyIncome, monthlyExpense, monthlyProfit: monthlyIncome - monthlyExpense,
        totalCustomers: totalCustomers || 0, activeCustomers: totalCustomers || 0,
        totalServices, pendingServices: pending, completedServices: completed,
        totalLeads: totalLeads || 0, assignedLeads: assignedLeads || 0,
        pendingCommission: pendingCommissionAmount, overdueCommission: overdueCommissionAmount,
        todayCommission: todayCommissionAmount, monthlyCommission: monthlyCommissionAmount,
      });
      setChartData(chartRes);
      setServiceStatusData(statusChartData);
      setPendingServices(pendingData || []);
      setRecentActivities(activities || []);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const aiName = settings.ai_name || 'Believe Genie AI';
  const aiUrl = settings.ai_url || 'https://chatgpt.com/g/g-69ca64dfcf688191b3f500364e2d7c29-believe-digital-smart-assistant';
  const aiEnabled = settings.ai_enabled !== 'false';
  const websiteUrl = settings.website || 'https://bawri-online.odoo.com/';

  const statCards = [
    { title: "Today's Income", value: formatCurrency(stats.todayIncome), icon: <TrendingUp className="h-5 w-5" />, color: 'bg-green-50 text-green-600 dark:bg-green-900/20', trend: 'up' },
    { title: "Today's Expense", value: formatCurrency(stats.todayExpense), icon: <TrendingDown className="h-5 w-5" />, color: 'bg-red-50 text-red-600 dark:bg-red-900/20', trend: 'down' },
    { title: "Monthly Profit", value: formatCurrency(stats.monthlyProfit), icon: stats.monthlyProfit >= 0 ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />, color: stats.monthlyProfit >= 0 ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20' : 'bg-orange-50 text-orange-600 dark:bg-orange-900/20' },
    { title: 'Total Leads', value: stats.totalLeads.toString(), icon: <Target className="h-5 w-5" />, color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20' },
    { title: 'Total Customers', value: stats.totalCustomers.toString(), icon: <Users className="h-5 w-5" />, color: 'bg-teal-50 text-teal-600 dark:bg-teal-900/20' },
    { title: 'Total Services', value: stats.totalServices.toString(), icon: <FileText className="h-5 w-5" />, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20' },
    { title: 'Pending Services', value: stats.pendingServices.toString(), icon: <Clock className="h-5 w-5" />, color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20' },
    { title: 'Completed', value: stats.completedServices.toString(), icon: <CheckCircle className="h-5 w-5" />, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20' },
  ];

  if (user?.role === 'super_admin') {
    statCards.push(
      { title: 'Pending Commission', value: formatCurrency(stats.pendingCommission), icon: <DollarSign className="h-5 w-5" />, color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20' },
      { title: 'Overdue Commission', value: formatCurrency(stats.overdueCommission), icon: <TrendingDown className="h-5 w-5" />, color: 'bg-red-50 text-red-600 dark:bg-red-900/20' },
    );
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.full_name}</h1>
          <p className="text-muted-foreground">Here's your business overview for today</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.open(websiteUrl, '_blank')}>
            <ExternalLink className="mr-2 h-4 w-4" /> Visit Website
          </Button>
          {aiEnabled && (
            <Button size="sm" onClick={() => window.open(aiUrl, '_blank')} className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-700 hover:to-cyan-600 border-0">
              <Bot className="mr-2 h-4 w-4" /> {aiName}
            </Button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(card => (
          <Card key={card.title}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{card.title}</p>
                  <p className="mt-1 text-2xl font-bold">{card.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
                  {card.icon}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Commission Dashboard (super_admin only) */}
      {user?.role === 'super_admin' && (
        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold">Commission Dashboard</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Today Commission</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(stats.todayCommission)}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Monthly Commission</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(stats.monthlyCommission)}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Pending Commission</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(stats.pendingCommission)}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Overdue Commission</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(stats.overdueCommission)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">7-Day Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${v}`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="income" stroke="#22c55e" fill="url(#incomeGrad)" name="Income" />
                <Area type="monotone" dataKey="expense" stroke="#ef4444" fill="url(#expenseGrad)" name="Expense" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Service Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {serviceStatusData.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">No service data</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={serviceStatusData} margin={{ top: 5, right: 10, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-30} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Services" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader><CardTitle className="text-sm font-semibold">Quick Actions</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {[
              { label: 'Add Customer', icon: <Plus className="h-4 w-4" />, path: '/customers', color: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border-blue-200 dark:border-blue-800' },
              { label: 'Create Service', icon: <FileText className="h-4 w-4" />, path: '/services', color: 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300 border-green-200 dark:border-green-800' },
              { label: 'Upload Docs', icon: <Upload className="h-4 w-4" />, path: '/documents', color: 'bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300 border-orange-200 dark:border-orange-800' },
              { label: 'Leads', icon: <Target className="h-4 w-4" />, path: '/leads', color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' },
              { label: 'Reports', icon: <TrendingUp className="h-4 w-4" />, path: '/reports', color: 'bg-teal-50 text-teal-700 dark:bg-teal-900/20 dark:text-teal-300 border-teal-200 dark:border-teal-800' },
              { label: 'Visit Website', icon: <ExternalLink className="h-4 w-4" />, action: () => window.open(websiteUrl, '_blank'), color: 'bg-gray-50 text-gray-700 dark:bg-gray-900/20 dark:text-gray-300 border-gray-200 dark:border-gray-800' },
            ].map(action => (
              <Button
                key={action.label}
                variant="outline"
                size="sm"
                className={`gap-2 border ${action.color}`}
                onClick={() => action.path ? navigate(action.path) : action.action?.()}
              >
                {action.icon} {action.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Services + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="h-4 w-4 text-yellow-500" /> Pending Services
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingServices.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">All services up to date</p>
              ) : pendingServices.map(svc => (
                <div key={svc.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="font-medium text-sm">{svc.name}</p>
                    <p className="text-xs text-muted-foreground">{svc.customers?.name} · {svc.customers?.mobile}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(svc.created_at)}</p>
                  </div>
                  <Badge className={getStatusColor(svc.status)}>{svc.status.replace(/_/g, ' ')}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm font-semibold">Recent Activity</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivities.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No recent activity</p>
              ) : recentActivities.map(activity => (
                <div key={activity.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                  <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                  <div>
                    <p className="text-sm">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(activity.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

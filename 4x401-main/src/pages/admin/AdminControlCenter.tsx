import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Select } from '../../components/ui/Select';
import { formatCurrency, formatDate, getRoleLabel } from '../../lib/utils';
import {
  Users, Phone, Mail, TrendingUp, DollarSign,
  Clock, AlertCircle, BarChart3, UserCheck,
} from 'lucide-react';

interface UserStats {
  id: string;
  full_name: string;
  user_id: string;
  role: string;
  email: string;
  mobile: string;
  is_active: boolean;
  totalLeads: number;
  activeLeads: number;
  completedServices: number;
  pendingServices: number;
  pendingCommission: number;
}

export function AdminControlCenter() {
  const { user } = useAuth();
  const [userStats, setUserStats] = useState<UserStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    if (user?.role === 'super_admin') fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all non-super_admin profiles
      const { data: profiles } = await supabase.from('profiles')
        .select('*')
        .neq('role', 'super_admin')
        .order('created_at', { ascending: false });

      if (!profiles) { setLoading(false); return; }

      // Bulk fetch leads, services, commissions
      const [leadsRes, servicesRes, commissionsRes] = await Promise.all([
        supabase.from('leads').select('assigned_to, status'),
        supabase.from('services').select('retailer_id, distributor_id, status'),
        supabase.from('commissions').select('user_id, amount, status'),
      ]);

      const leads = leadsRes.data || [];
      const services = servicesRes.data || [];
      const commissions = commissionsRes.data || [];

      const stats: UserStats[] = profiles.map(p => {
        const userLeads = leads.filter(l => l.assigned_to === p.id);
        const userServices = services.filter(s => s.retailer_id === p.id || s.distributor_id === p.id);
        const userCommissions = commissions.filter(c => c.user_id === p.id && c.status === 'pending');

        return {
          id: p.id,
          full_name: p.full_name,
          user_id: p.user_id,
          role: p.role,
          email: p.email || '',
          mobile: p.mobile || '',
          is_active: p.is_active,
          totalLeads: userLeads.length,
          activeLeads: userLeads.filter(l => ['new', 'assigned', 'in_progress'].includes(l.status)).length,
          completedServices: userServices.filter(s => ['completed', 'delivered'].includes(s.status)).length,
          pendingServices: userServices.filter(s => !['completed', 'delivered'].includes(s.status)).length,
          pendingCommission: userCommissions.reduce((s, c) => s + c.amount, 0),
        };
      });

      setUserStats(stats);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'super_admin') {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-lg">Only Super Admins can access this page</p>
        </div>
      </div>
    );
  }

  const filtered = userStats.filter(u => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = u.full_name.toLowerCase().includes(q) || u.user_id.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const totalLeads = userStats.reduce((s, u) => s + u.totalLeads, 0);
  const totalActiveLeads = userStats.reduce((s, u) => s + u.activeLeads, 0);
  const totalPendingComm = userStats.reduce((s, u) => s + u.pendingCommission, 0);
  const overdueComm = userStats.filter(u => u.pendingCommission > 0).length;

  const roleOptions = [
    { value: '', label: 'All Roles' },
    { value: 'distributor', label: 'Distributor' },
    { value: 'retailer', label: 'Retailer' },
    { value: 'staff', label: 'Staff' },
  ];

  const getRoleBadgeVariant = (role: string) => {
    if (role === 'distributor') return 'default' as const;
    if (role === 'retailer') return 'secondary' as const;
    return 'outline' as const;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Control Center</h1>
        <p className="text-muted-foreground">User overview and performance tracking</p>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Users', value: userStats.length, sub: `${userStats.filter(u => u.is_active).length} active`, icon: <Users className="h-5 w-5" />, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20' },
          { label: 'Total Leads', value: totalLeads, sub: `${totalActiveLeads} active`, icon: <BarChart3 className="h-5 w-5" />, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20' },
          { label: 'Pending Commission', value: formatCurrency(totalPendingComm), sub: `${overdueComm} users`, icon: <DollarSign className="h-5 w-5" />, color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20' },
          { label: 'Active Users', value: userStats.filter(u => u.is_active).length, sub: `${Math.round((userStats.filter(u => u.is_active).length / (userStats.length || 1)) * 100)}%`, icon: <UserCheck className="h-5 w-5" />, color: 'bg-green-50 text-green-600 dark:bg-green-900/20' },
        ].map(card => (
          <Card key={card.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{card.label}</p>
                  <p className="text-xl font-bold">{card.value}</p>
                  <p className="text-xs text-muted-foreground">{card.sub}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>{card.icon}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search by name, user ID, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background pl-4 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Select options={roleOptions} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-full sm:w-44" />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>User ID</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Total Leads</TableHead>
                  <TableHead>Active Leads</TableHead>
                  <TableHead>Completed Services</TableHead>
                  <TableHead>Pending Services</TableHead>
                  <TableHead>Pending Commission</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
                ) : filtered.map(u => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {u.full_name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{u.full_name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><span className="font-mono text-xs font-semibold text-primary">{u.user_id}</span></TableCell>
                    <TableCell><Badge variant={getRoleBadgeVariant(u.role)}>{getRoleLabel(u.role)}</Badge></TableCell>
                    <TableCell className="text-center">{u.totalLeads}</TableCell>
                    <TableCell className="text-center">{u.activeLeads}</TableCell>
                    <TableCell className="text-center">{u.completedServices}</TableCell>
                    <TableCell className="text-center">
                      <span className={u.pendingServices > 0 ? 'text-red-600 font-semibold' : ''}>{u.pendingServices}</span>
                    </TableCell>
                    <TableCell className="font-semibold">{u.pendingCommission > 0 ? formatCurrency(u.pendingCommission) : '—'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {u.mobile && (
                          <a href={`tel:${u.mobile}`}>
                            <Button variant="ghost" size="sm" title="Call"><Phone className="h-4 w-4" /></Button>
                          </a>
                        )}
                        {u.email && (
                          <a href={`mailto:${u.email}`}>
                            <Button variant="ghost" size="sm" title="Email"><Mail className="h-4 w-4" /></Button>
                          </a>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Shield(props: React.SVGProps<SVGSVGElement> & { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2-1 4-1 6-1 2.5 0 5 .5 7 1a1 1 0 0 1 1 1v7z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  );
}

import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { getRoleLabel, formatDateTime, formatDate } from '../../lib/utils';
import {
  Plus, Search, Eye, ToggleLeft, ToggleRight, Key, Users,
  UserCheck, UserX, Clock, Phone, Calendar, Mail,
} from 'lucide-react';

export function UsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    role: 'retailer',
    mobile: '',
    password: '',
    confirm_password: '',
  });
  const [resetPassword, setResetPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [createdUserId, setCreatedUserId] = useState('');
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, distributors: 0, retailers: 0, staff: 0 });

  useEffect(() => {
    fetchUsers();
  }, [user]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (user?.role === 'distributor') query = query.eq('role', 'retailer');
      if (user?.role !== 'super_admin') query = query.neq('role', 'super_admin');
      const { data, error } = await query;
      if (error) throw error;
      const list = data || [];
      setUsers(list);
      setStats({
        total: list.length,
        active: list.filter(u => u.is_active).length,
        inactive: list.filter(u => !u.is_active).length,
        distributors: list.filter(u => u.role === 'distributor').length,
        retailers: list.filter(u => u.role === 'retailer').length,
        staff: list.filter(u => u.role === 'staff').length,
      });
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreatedUserId('');

    if (!formData.full_name.trim()) {
      setError('Full Name is required');
      return;
    }
    if (!formData.email.trim()) {
      setError('Email is required');
      return;
    }
    if (!formData.mobile.trim()) {
      setError('Mobile is required');
      return;
    }
    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setCreating(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('create-user', {
        body: {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          mobile: formData.mobile,
          password: formData.password,
        },
      });

      if (fnError) throw new Error(fnError.message);
      if (data?.error) throw new Error(data.error);

      setCreatedUserId(data?.user_id || '');
      setFormData({ full_name: '', email: '', role: 'retailer', mobile: '', password: '', confirm_password: '' });

      // Fetch users after a short delay to ensure data is written
      setTimeout(() => {
        fetchUsers();
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Failed to create user');
    } finally {
      setCreating(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await supabase.from('profiles').update({ is_active: !currentStatus }).eq('id', userId);
      fetchUsers();
      if (selectedUser?.id === userId) setSelectedUser({ ...selectedUser, is_active: !currentStatus });
    } catch (err) {
      console.error('Error toggling user status:', err);
    }
  };

  const viewUser = async (u: any) => {
    setSelectedUser(u);
    setShowDetailModal(true);
    // Fetch login history
    const { data } = await supabase
      .from('login_history')
      .select('*')
      .eq('user_id', u.id)
      .order('login_at', { ascending: false })
      .limit(20);
    setLoginHistory(data || []);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setResetting(true);
    setError('');
    try {
      const { data, error: fnError } = await supabase.functions.invoke('reset-user-password', {
        body: { target_user_id: selectedUser.id, new_password: resetPassword },
      });
      if (fnError || data?.error) throw new Error(data?.error || fnError?.message || 'Failed to reset password');
      setShowResetModal(false);
      setResetPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.user_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.mobile?.includes(searchQuery);
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const roleOptions = [
    { value: 'retailer', label: 'Retailer (RET)' },
    { value: 'distributor', label: 'Distributor (DST)' },
    { value: 'staff', label: 'Staff (STF)' },
  ];
  if (user?.role === 'super_admin') {
    roleOptions.push({ value: 'super_admin', label: 'Super Admin (ADM)' });
  }

  const filterRoleOptions = [
    { value: '', label: 'All Roles' },
    { value: 'distributor', label: 'Distributor' },
    { value: 'retailer', label: 'Retailer' },
    { value: 'staff', label: 'Staff' },
  ];

  const getRoleBadgeVariant = (role: string) => {
    if (role === 'super_admin') return 'destructive' as const;
    if (role === 'distributor') return 'default' as const;
    if (role === 'retailer') return 'secondary' as const;
    return 'outline' as const;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage system users and access roles</p>
        </div>
        {user?.role === 'super_admin' && (
          <Button onClick={() => { setError(''); setCreatedUserId(''); setShowAddModal(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Add User
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Users', value: stats.total, icon: <Users className="h-4 w-4" />, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Active', value: stats.active, icon: <UserCheck className="h-4 w-4" />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
          { label: 'Inactive', value: stats.inactive, icon: <UserX className="h-4 w-4" />, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
          { label: 'Distributors', value: stats.distributors, icon: <Users className="h-4 w-4" />, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
          { label: 'Retailers', value: stats.retailers, icon: <Users className="h-4 w-4" />, color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
          { label: 'Staff', value: stats.staff, icon: <Users className="h-4 w-4" />, color: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20' },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>{stat.icon}</div>
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, user ID, or mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Select
              options={filterRoleOptions}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full sm:w-44"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No users found</TableCell></TableRow>
              ) : (
                filteredUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <span className="font-mono font-semibold text-primary">{u.user_id}</span>
                    </TableCell>
                    <TableCell className="font-medium">{u.full_name}</TableCell>
                    <TableCell>
                      <Badge variant={getRoleBadgeVariant(u.role)}>{getRoleLabel(u.role)}</Badge>
                    </TableCell>
                    <TableCell>{u.mobile || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>
                      <Badge variant={u.is_active ? 'success' : 'secondary'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(u.created_at)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => viewUser(u)} title="View Details">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleUserStatus(u.id, u.is_active)} title="Toggle Status">
                          {u.is_active
                            ? <ToggleRight className="h-4 w-4 text-green-500" />
                            : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedUser(u); setError(''); setShowResetModal(true); }} title="Reset Password">
                          <Key className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add User Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New User" size="md">
        <form onSubmit={handleCreateUser} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">{error}</div>
          )}
          {createdUserId && (
            <div className="rounded-md bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3">
              <p className="text-sm font-medium text-green-900 dark:text-green-100">User created successfully!</p>
              <p className="text-sm text-green-800 dark:text-green-200 mt-1">
                User ID: <span className="font-mono font-semibold">{createdUserId}</span>
              </p>
            </div>
          )}
          <Input
            label="Full Name *"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            required
            placeholder="Enter full name"
          />
          <Input
            label="Email *"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            placeholder="Enter email address"
          />
          <Select
            label="Role *"
            options={roleOptions}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            required
          />
          <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
            User ID will be auto-generated: Distributor → DST0001, Retailer → RET0001, Staff → STF0001, Super Admin → ADM0001
          </div>
          <Input
            label="Mobile *"
            value={formData.mobile}
            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
            required
            placeholder="Enter mobile number"
          />
          <Input
            label="Password *"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
            placeholder="Min 6 characters"
          />
          <Input
            label="Confirm Password *"
            type="password"
            value={formData.confirm_password}
            onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
            required
            placeholder="Repeat password"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => { setShowAddModal(false); setError(''); setCreatedUserId(''); }}>Cancel</Button>
            <Button type="submit" isLoading={creating}>Create User</Button>
          </div>
        </form>
      </Modal>

      {/* User Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="User Details" size="lg">
        {selectedUser && (
          <Tabs defaultTab="profile">
            <TabList>
              <TabTrigger value="profile">Profile</TabTrigger>
              <TabTrigger value="activity">Login History</TabTrigger>
            </TabList>

            <TabContent value="profile">
              <div className="space-y-6">
                <div className="flex items-center gap-4 rounded-lg bg-muted/30 p-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                    {selectedUser.full_name[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{selectedUser.full_name}</h3>
                    <p className="font-mono text-sm text-primary">{selectedUser.user_id}</p>
                    <Badge variant={getRoleBadgeVariant(selectedUser.role)} className="mt-1">{getRoleLabel(selectedUser.role)}</Badge>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> Email</p>
                    <p className="font-medium text-sm">{selectedUser.email || '—'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" /> Mobile</p>
                    <p className="font-medium">{selectedUser.mobile || '—'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <Badge variant={selectedUser.is_active ? 'success' : 'secondary'}>
                      {selectedUser.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> Joined</p>
                    <p className="font-medium">{formatDate(selectedUser.created_at)}</p>
                  </div>
                </div>

                <div className="flex gap-3 border-t border-border pt-4">
                  <Button
                    variant={selectedUser.is_active ? 'outline' : 'primary'}
                    size="sm"
                    onClick={() => toggleUserStatus(selectedUser.id, selectedUser.is_active)}
                  >
                    {selectedUser.is_active ? <UserX className="mr-2 h-4 w-4" /> : <UserCheck className="mr-2 h-4 w-4" />}
                    {selectedUser.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setError(''); setShowResetModal(true); }}>
                    <Key className="mr-2 h-4 w-4" /> Reset Password
                  </Button>
                </div>
              </div>
            </TabContent>

            <TabContent value="activity">
              <div className="space-y-3">
                {loginHistory.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                    <Clock className="h-8 w-8" />
                    <p>No login history found</p>
                  </div>
                ) : (
                  loginHistory.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                      <div className="mt-0.5 h-2 w-2 rounded-full bg-green-500 shrink-0" />
                      <div>
                        <p className="text-sm font-medium">Login</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(log.login_at)}</p>
                        {log.ip_address && <p className="text-xs text-muted-foreground">IP: {log.ip_address}</p>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabContent>
          </Tabs>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={showResetModal} onClose={() => setShowResetModal(false)} title="Reset Password" size="sm">
        <form onSubmit={handleResetPassword} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">{error}</div>
          )}
          <p className="text-sm text-muted-foreground">
            Set a new password for <strong>{selectedUser?.full_name}</strong> ({selectedUser?.user_id})
          </p>
          <Input
            label="New Password *"
            type="password"
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            required
            placeholder="Min 6 characters"
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowResetModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={resetting}>Reset Password</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

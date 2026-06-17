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
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/utils';
import {
  Plus, Search, Eye, UserPlus, RefreshCw, Phone, Mail,
  Globe, MessageSquare, TrendingUp, Clock, CheckCircle, XCircle, Target, Users,
} from 'lucide-react';

const sourceOptions = [
  { value: 'website', label: 'Website' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'reference', label: 'Reference' },
];

const statusOptions = [
  { value: 'new', label: 'New' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'converted', label: 'Converted' },
  { value: 'closed', label: 'Closed' },
];

const sourceIcons: Record<string, React.ReactNode> = {
  website: <Globe className="h-4 w-4" />,
  whatsapp: <MessageSquare className="h-4 w-4" />,
  phone_call: <Phone className="h-4 w-4" />,
  walk_in: <Target className="h-4 w-4" />,
  reference: <Users className="h-4 w-4" />,
};

export function LeadsPage() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '', mobile: '', email: '', source: 'website', notes: '',
  });
  const [assignUserId, setAssignUserId] = useState('');

  useEffect(() => {
    fetchLeads();
    fetchUsers();
  }, [user]);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      let query = supabase.from('leads')
        .select('*, assigned_user:profiles!leads_assigned_to_fkey(id, full_name, user_id, role, mobile, email)')
        .order('created_at', { ascending: false });
      if (user?.role !== 'super_admin') {
        query = query.or(`assigned_to.eq.${user.id},retailer_id.eq.${user.id}`);
      }
      const { data, error } = await query;
      if (error) throw error;
      setLeads(data || []);
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles')
      .select('id, full_name, user_id, role, mobile, email')
      .in('role', ['distributor', 'retailer', 'staff'])
      .eq('is_active', true)
      .order('full_name');
    setUsers(data || []);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const leadId = `LEAD${Math.floor(Math.random() * 90000 + 10000)}`;
      const { error } = await supabase.from('leads').insert({
        lead_id: leadId,
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email || null,
        source: formData.source,
        notes: formData.notes || null,
        status: 'new',
      });
      if (error) throw error;
      setShowAddModal(false);
      setFormData({ name: '', mobile: '', email: '', source: 'website', notes: '' });
      fetchLeads();
    } catch (err) {
      console.error('Error creating lead:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const assignLead = async () => {
    if (!selectedLead || !assignUserId) return;
    setSubmitting(true);
    try {
      const assignedUser = users.find(u => u.id === assignUserId);
      const updates: any = {
        assigned_to: assignUserId,
        status: 'assigned',
        updated_at: new Date().toISOString(),
      };
      if (assignedUser?.role === 'retailer' || assignedUser?.role === 'staff') {
        updates.retailer_id = assignUserId;
      } else if (assignedUser?.role === 'distributor') {
        updates.distributor_id = assignUserId;
      }
      await supabase.from('leads').update(updates).eq('id', selectedLead.id);
      setShowAssignModal(false);
      setAssignUserId('');
      fetchLeads();
      if (showDetailModal) {
        setSelectedLead({ ...selectedLead, ...updates, assigned_user: assignedUser, status: 'assigned' });
      }
    } catch (err) {
      console.error('Error assigning lead:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const convertToCustomer = async (lead: any) => {
    if (!confirm(`Convert lead "${lead.name}" to customer?`)) return;
    try {
      const customerId = `CUST${Math.floor(Math.random() * 90000 + 10000)}`;
      const { data: customer, error: custError } = await supabase.from('customers').insert({
        customer_id: customerId,
        name: lead.name,
        mobile: lead.mobile,
        email: lead.email,
        retailer_id: lead.retailer_id || lead.assigned_to,
        distributor_id: lead.distributor_id || null,
      }).select().single();
      if (custError) throw custError;

      // Update lead status
      await supabase.from('leads').update({ status: 'converted', updated_at: new Date().toISOString() }).eq('id', lead.id);

      // Create timeline event
      if (customer) {
        await supabase.from('customer_timeline').insert({
          customer_id: customer.id,
          event_type: 'customer_created',
          description: `Customer created from lead ${lead.lead_id}`,
          performed_by: user?.id,
        });
      }

      fetchLeads();
      if (showDetailModal) {
        setSelectedLead({ ...lead, status: 'converted' });
      }
    } catch (err) {
      console.error('Error converting lead:', err);
    }
  };

  const updateLeadStatus = async (leadId: string, newStatus: string) => {
    await supabase.from('leads').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', leadId);
    fetchLeads();
    if (selectedLead?.id === leadId) {
      setSelectedLead({ ...selectedLead, status: newStatus });
    }
  };

  const viewLead = (lead: any) => {
    setSelectedLead(lead);
    setShowDetailModal(true);
  };

  const filteredLeads = leads.filter(l => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = l.name.toLowerCase().includes(q) ||
      l.mobile.includes(searchQuery) ||
      l.lead_id.toLowerCase().includes(q) ||
      l.email?.toLowerCase().includes(q);
    const matchesStatus = !statusFilter || l.status === statusFilter;
    const matchesSource = !sourceFilter || l.source === sourceFilter;
    return matchesSearch && matchesStatus && matchesSource;
  });

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    assigned: leads.filter(l => l.status === 'assigned').length,
    inProgress: leads.filter(l => l.status === 'in_progress').length,
    converted: leads.filter(l => l.status === 'converted').length,
    closed: leads.filter(l => l.status === 'closed').length,
  };

  const userOptions = users.map(u => ({
    value: u.id,
    label: `${u.full_name} (${u.user_id}) - ${u.role}`,
    data: u,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Lead Management</h1>
          <p className="text-muted-foreground">Track and manage business leads</p>
        </div>
        {user?.role === 'super_admin' && (
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create Lead
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Leads', value: stats.total, icon: <Target className="h-4 w-4" />, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          { label: 'New', value: stats.new, icon: <Globe className="h-4 w-4" />, color: 'text-sky-600 bg-sky-50 dark:bg-sky-900/20' },
          { label: 'Assigned', value: stats.assigned, icon: <UserPlus className="h-4 w-4" />, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'In Progress', value: stats.inProgress, icon: <Clock className="h-4 w-4" />, color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
          { label: 'Converted', value: stats.converted, icon: <CheckCircle className="h-4 w-4" />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
          { label: 'Closed', value: stats.closed, icon: <XCircle className="h-4 w-4" />, color: 'text-gray-600 bg-gray-50 dark:bg-gray-900/20' },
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

      {/* Filters + Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, mobile, lead ID, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Select options={[{ value: '', label: 'All Statuses' }, ...statusOptions]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-40" />
            <Select options={[{ value: '', label: 'All Sources' }, ...sourceOptions]} value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="w-full sm:w-40" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredLeads.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No leads found</TableCell></TableRow>
              ) : filteredLeads.map(lead => (
                <TableRow key={lead.id}>
                  <TableCell><span className="font-mono font-semibold text-primary text-xs">{lead.lead_id}</span></TableCell>
                  <TableCell className="font-medium">{lead.name}</TableCell>
                  <TableCell>{lead.mobile}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {sourceIcons[lead.source]}
                      <span className="text-sm capitalize">{lead.source.replace(/_/g, ' ')}</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge className={getStatusColor(lead.status)}>{lead.status.replace(/_/g, ' ')}</Badge></TableCell>
                  <TableCell className="text-sm">{lead.assigned_user?.full_name || <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(lead.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => viewLead(lead)}><Eye className="h-4 w-4" /></Button>
                      {lead.status === 'new' && user?.role === 'super_admin' && (
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedLead(lead); setShowAssignModal(true); }} title="Assign">
                          <UserPlus className="h-4 w-4" />
                        </Button>
                      )}
                      {(lead.status === 'assigned' || lead.status === 'in_progress') && (
                        <Button variant="ghost" size="sm" onClick={() => convertToCustomer(lead)} title="Convert to Customer" className="text-green-600 hover:text-green-700">
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Lead Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Create New Lead" size="md">
        <form onSubmit={handleCreateLead} className="space-y-4">
          <Input label="Full Name *" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <Input label="Mobile Number *" value={formData.mobile} onChange={(e) => setFormData({ ...formData, mobile: e.target.value })} required />
          <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
          <Select label="Lead Source *" options={sourceOptions} value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value })} />
          <div>
            <label className="mb-1.5 block text-sm font-medium">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Any additional info..."
            />
          </div>
          <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
            Lead ID will be auto-generated. Status defaults to "New".
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Create Lead</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Lead Modal */}
      <Modal isOpen={showAssignModal} onClose={() => setShowAssignModal(false)} title="Assign Lead" size="md">
        <div className="space-y-4">
          <div className="rounded-lg bg-muted/30 p-3">
            <p className="text-sm"><strong>{selectedLead?.name}</strong> ({selectedLead?.lead_id})</p>
            <p className="text-xs text-muted-foreground">{selectedLead?.mobile} · Source: {selectedLead?.source}</p>
          </div>
          <SearchableSelect
            label="Assign To *"
            options={userOptions}
            value={assignUserId}
            onChange={(v) => setAssignUserId(v)}
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowAssignModal(false)}>Cancel</Button>
            <Button onClick={assignLead} isLoading={submitting} disabled={!assignUserId}>
              <UserPlus className="mr-2 h-4 w-4" /> Assign Lead
            </Button>
          </div>
        </div>
      </Modal>

      {/* Lead Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Lead Details" size="lg">
        {selectedLead && (
          <div className="space-y-4">
            <div className="flex items-start justify-between rounded-lg bg-muted/30 p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                  {selectedLead.name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedLead.name}</h3>
                  <p className="font-mono text-sm text-primary">{selectedLead.lead_id}</p>
                </div>
              </div>
              <Badge className={getStatusColor(selectedLead.status)}>{selectedLead.status.replace(/_/g, ' ')}</Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Mobile</p><p className="font-medium">{selectedLead.mobile}</p></div>
              </div>
              {selectedLead.email && (
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium">{selectedLead.email}</p></div>
                </div>
              )}
              <div className="flex items-start gap-3">
                {sourceIcons[selectedLead.source] || <Globe className="h-4 w-4 text-muted-foreground" />}
                <div><p className="text-xs text-muted-foreground">Source</p><p className="font-medium capitalize">{selectedLead.source.replace(/_/g, ' ')}</p></div>
              </div>
              <div className="flex items-start gap-3">
                <UserPlus className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Assigned To</p>
                  <p className="font-medium">{selectedLead.assigned_user?.full_name || 'Unassigned'}</p>
                </div>
              </div>
              {selectedLead.notes && (
                <div className="sm:col-span-2 rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{selectedLead.notes}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="font-medium">{formatDate(selectedLead.created_at)}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              {selectedLead.status === 'new' && user?.role === 'super_admin' && (
                <Button size="sm" onClick={() => { setShowDetailModal(false); setShowAssignModal(true); }}>
                  <UserPlus className="mr-2 h-4 w-4" /> Assign
                </Button>
              )}
              {(selectedLead.status === 'assigned' || selectedLead.status === 'in_progress') && (
                <Button size="sm" onClick={() => convertToCustomer(selectedLead)} className="bg-green-600 hover:bg-green-700 text-white">
                  <CheckCircle className="mr-2 h-4 w-4" /> Convert to Customer
                </Button>
              )}
              {selectedLead.status !== 'converted' && selectedLead.status !== 'closed' && (
                <Select
                  options={statusOptions}
                  value={selectedLead.status}
                  onChange={(e) => updateLeadStatus(selectedLead.id, e.target.value)}
                  className="w-40"
                />
              )}
              {selectedLead.status === 'assigned' && user?.role === 'super_admin' && (
                <Button variant="outline" size="sm" onClick={() => { setShowDetailModal(false); setShowAssignModal(true); }}>
                  Reassign
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

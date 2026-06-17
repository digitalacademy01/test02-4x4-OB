import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/utils';
import {
  Plus, Search, Eye, Phone, Mail, MapPin, User, FileText,
  Clock, CheckCircle, XCircle, MessageSquare, CreditCard, Edit2, Save, X, Activity,
} from 'lucide-react';

export function CustomersPage() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerServices, setCustomerServices] = useState<any[]>([]);
  const [customerLedger, setCustomerLedger] = useState<any[]>([]);
  const [customerDocuments, setCustomerDocuments] = useState<any[]>([]);
  const [customerNotes, setCustomerNotes] = useState<any[]>([]);
  const [customerTimeline, setCustomerTimeline] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [formData, setFormData] = useState({
    name: '', mobile: '', alternate_mobile: '', whatsapp: '', email: '',
    address: '', date_of_birth: '', occupation: '',
    aadhaar_number: '', pan_number: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchCustomers(); }, [user]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('customers')
        .select('*, profiles!retailer_id(full_name, user_id)')
        .order('created_at', { ascending: false });
      if (user?.role === 'retailer') query = query.eq('retailer_id', user.id);
      if (user?.role === 'distributor') query = query.eq('distributor_id', user.id);
      const { data, error } = await query;
      if (error) throw error;
      setCustomers(data || []);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomerDetails = async (customerId: string) => {
    const [servicesRes, ledgerRes, docsRes, notesRes, timelineRes] = await Promise.all([
      supabase.from('services').select('*').eq('customer_id', customerId).order('created_at', { ascending: false }),
      supabase.from('ledgers').select('*').eq('entity_type', 'customer').eq('entity_id', customerId).order('date', { ascending: true }),
      supabase.from('documents').select('*').eq('customer_id', customerId).order('created_at', { ascending: false }),
      supabase.from('customer_notes').select('*, profiles(full_name)').eq('customer_id', customerId).order('created_at', { ascending: false }),
      supabase.from('customer_timeline').select('*, profiles(full_name)').eq('customer_id', customerId).order('created_at', { ascending: false }),
    ]);
    setCustomerServices(servicesRes.data || []);
    setCustomerLedger(ledgerRes.data || []);
    setCustomerDocuments(docsRes.data || []);
    setCustomerNotes(notesRes.data || []);
    setCustomerTimeline(timelineRes.data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const customerId = `CUST${Math.floor(Math.random() * 90000 + 10000)}`;
      const { data: insertedData, error: insertError } = await supabase.from('customers').insert({
        ...formData,
        customer_id: customerId,
        retailer_id: user?.role === 'retailer' ? user.id : null,
        distributor_id: user?.role === 'distributor' ? user.id : null,
      }).select();

      if (insertError) throw insertError;

      // Create timeline event for customer creation
      if (insertedData && insertedData.length > 0) {
        const newCustomerId = insertedData[0].id;
        await supabase.from('customer_timeline').insert({
          customer_id: newCustomerId,
          event_type: 'customer_created',
          description: `Customer ${formData.name} was created`,
          performed_by: user?.id,
        });
      }

      setShowAddModal(false);
      setFormData({ name: '', mobile: '', alternate_mobile: '', whatsapp: '', email: '', address: '', date_of_birth: '', occupation: '', aadhaar_number: '', pan_number: '' });
      fetchCustomers();
    } catch (err) {
      console.error('Error creating customer:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const viewCustomer = async (customer: any) => {
    setSelectedCustomer(customer);
    setEditForm(customer);
    setEditingCustomer(false);
    setShowDetailModal(true);
    await fetchCustomerDetails(customer.id);
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      const { error } = await supabase.from('customers').update({
        name: editForm.name, mobile: editForm.mobile, alternate_mobile: editForm.alternate_mobile,
        whatsapp: editForm.whatsapp, email: editForm.email, address: editForm.address,
        occupation: editForm.occupation, aadhaar_number: editForm.aadhaar_number,
        pan_number: editForm.pan_number, date_of_birth: editForm.date_of_birth || null,
      }).eq('id', selectedCustomer.id);
      if (error) throw error;
      setSelectedCustomer({ ...selectedCustomer, ...editForm });
      setEditingCustomer(false);
      fetchCustomers();
    } catch (err) {
      console.error('Error updating customer:', err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    try {
      await supabase.from('customer_notes').insert({
        customer_id: selectedCustomer.id,
        note: newNote.trim(),
        note_type: 'staff',
        created_by: user?.id,
      });
      setNewNote('');
      const { data } = await supabase.from('customer_notes').select('*, profiles(full_name)').eq('customer_id', selectedCustomer.id).order('created_at', { ascending: false });
      setCustomerNotes(data || []);
    } catch (err) {
      console.error('Error adding note:', err);
    } finally {
      setAddingNote(false);
    }
  };

  const toggleStatus = async (id: string, current: boolean) => {
    await supabase.from('customers').update({ is_active: !current }).eq('id', id);
    fetchCustomers();
    if (selectedCustomer?.id === id) setSelectedCustomer({ ...selectedCustomer, is_active: !current });
  };

  const formatEventType = (eventType: string): string => {
    return eventType
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.mobile.includes(searchQuery) ||
    c.customer_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.aadhaar_number?.includes(searchQuery) ||
    c.pan_number?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Computed stats for selected customer
  const totalServices = customerServices.length;
  const totalPaid = customerServices.reduce((sum, s) => sum + (s.selling_price || 0), 0);
  const pendingServices = customerServices.filter(s => !['completed', 'delivered'].includes(s.status)).length;
  const completedServices = customerServices.filter(s => ['completed', 'delivered'].includes(s.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customer CRM</h1>
          <p className="text-muted-foreground">360° customer relationship management</p>
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Customer
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, mobile, customer ID, Aadhaar, PAN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead>Retailer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredCustomers.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No customers found</TableCell></TableRow>
              ) : (
                filteredCustomers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell><span className="font-mono font-semibold text-primary">{customer.customer_id}</span></TableCell>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell>{customer.mobile}</TableCell>
                    <TableCell>{customer.whatsapp || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{customer.profiles?.full_name || '—'}</TableCell>
                    <TableCell><Badge variant={customer.is_active ? 'success' : 'secondary'}>{customer.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(customer.created_at)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => viewCustomer(customer)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Customer Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Customer" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full Name *" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            <Input label="Mobile Number *" value={formData.mobile} onChange={(e) => setFormData({ ...formData, mobile: e.target.value })} required />
            <Input label="WhatsApp Number" value={formData.whatsapp} onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} />
            <Input label="Alternate Mobile" value={formData.alternate_mobile} onChange={(e) => setFormData({ ...formData, alternate_mobile: e.target.value })} />
            <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
            <Input label="Date of Birth" type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
            <Input label="Aadhaar Number" value={formData.aadhaar_number} onChange={(e) => setFormData({ ...formData, aadhaar_number: e.target.value })} placeholder="12-digit Aadhaar" />
            <Input label="PAN Number" value={formData.pan_number} onChange={(e) => setFormData({ ...formData, pan_number: e.target.value })} placeholder="ABCDE1234F" />
            <Input label="Occupation" value={formData.occupation} onChange={(e) => setFormData({ ...formData, occupation: e.target.value })} />
          </div>
          <Input label="Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Save Customer</Button>
          </div>
        </form>
      </Modal>

      {/* Customer 360° Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Customer Profile" size="xl">
        {selectedCustomer && (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between rounded-lg bg-muted/30 p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                  {selectedCustomer.name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedCustomer.name}</h3>
                  <p className="font-mono text-sm text-primary">{selectedCustomer.customer_id}</p>
                  <p className="text-sm text-muted-foreground">Registered: {formatDate(selectedCustomer.created_at)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={selectedCustomer.is_active ? 'success' : 'secondary'}>
                  {selectedCustomer.is_active ? 'Active' : 'Inactive'}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => toggleStatus(selectedCustomer.id, selectedCustomer.is_active)}>
                  {selectedCustomer.is_active ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="grid gap-3 sm:grid-cols-4">
              {[
                { label: 'Total Services', value: totalServices, icon: <FileText className="h-4 w-4" />, color: 'text-blue-600' },
                { label: 'Lifetime Revenue', value: formatCurrency(totalPaid), icon: <CreditCard className="h-4 w-4" />, color: 'text-green-600' },
                { label: 'Pending Services', value: pendingServices, icon: <Clock className="h-4 w-4" />, color: 'text-yellow-600' },
                { label: 'Completed', value: completedServices, icon: <CheckCircle className="h-4 w-4" />, color: 'text-emerald-600' },
              ].map(stat => (
                <div key={stat.label} className="rounded-lg border border-border p-3 text-center">
                  <div className={`flex justify-center mb-1 ${stat.color}`}>{stat.icon}</div>
                  <p className="text-lg font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <Tabs defaultTab="overview">
              <TabList>
                <TabTrigger value="overview">Overview</TabTrigger>
                <TabTrigger value="services">Services ({totalServices})</TabTrigger>
                <TabTrigger value="ledger">Ledger</TabTrigger>
                <TabTrigger value="documents">Documents ({customerDocuments.length})</TabTrigger>
                <TabTrigger value="notes">Notes ({customerNotes.length})</TabTrigger>
                <TabTrigger value="timeline">Timeline ({customerTimeline.length})</TabTrigger>
              </TabList>

              <TabContent value="overview">
                {editingCustomer ? (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input label="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                      <Input label="Mobile" value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} />
                      <Input label="WhatsApp" value={editForm.whatsapp || ''} onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })} />
                      <Input label="Alternate Mobile" value={editForm.alternate_mobile || ''} onChange={(e) => setEditForm({ ...editForm, alternate_mobile: e.target.value })} />
                      <Input label="Email" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                      <Input label="Occupation" value={editForm.occupation || ''} onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })} />
                      <Input label="Aadhaar Number" value={editForm.aadhaar_number || ''} onChange={(e) => setEditForm({ ...editForm, aadhaar_number: e.target.value })} />
                      <Input label="PAN Number" value={editForm.pan_number || ''} onChange={(e) => setEditForm({ ...editForm, pan_number: e.target.value })} />
                      <Input label="Date of Birth" type="date" value={editForm.date_of_birth || ''} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
                    </div>
                    <Input label="Address" value={editForm.address || ''} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveEdit} isLoading={savingEdit}><Save className="mr-2 h-4 w-4" />Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingCustomer(false)}><X className="mr-2 h-4 w-4" />Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={() => setEditingCustomer(true)}>
                        <Edit2 className="mr-2 h-4 w-4" /> Edit
                      </Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        { icon: <Phone className="h-4 w-4" />, label: 'Mobile', value: selectedCustomer.mobile },
                        { icon: <Phone className="h-4 w-4" />, label: 'WhatsApp', value: selectedCustomer.whatsapp },
                        { icon: <Phone className="h-4 w-4" />, label: 'Alternate Mobile', value: selectedCustomer.alternate_mobile },
                        { icon: <Mail className="h-4 w-4" />, label: 'Email', value: selectedCustomer.email },
                        { icon: <User className="h-4 w-4" />, label: 'Occupation', value: selectedCustomer.occupation },
                        { icon: <User className="h-4 w-4" />, label: 'Date of Birth', value: selectedCustomer.date_of_birth ? formatDate(selectedCustomer.date_of_birth) : null },
                        { icon: <CreditCard className="h-4 w-4" />, label: 'Aadhaar Number', value: selectedCustomer.aadhaar_number },
                        { icon: <CreditCard className="h-4 w-4" />, label: 'PAN Number', value: selectedCustomer.pan_number },
                      ].map(item => item.value ? (
                        <div key={item.label} className="flex items-start gap-3">
                          <span className="mt-0.5 text-muted-foreground">{item.icon}</span>
                          <div>
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                            <p className="font-medium">{item.value}</p>
                          </div>
                        </div>
                      ) : null)}
                      {selectedCustomer.address && (
                        <div className="flex items-start gap-3 sm:col-span-2">
                          <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" />
                          <div>
                            <p className="text-xs text-muted-foreground">Address</p>
                            <p className="font-medium">{selectedCustomer.address}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </TabContent>

              <TabContent value="services">
                <div className="space-y-3">
                  {customerServices.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No services for this customer</p>
                  ) : (
                    customerServices.map(s => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <p className="font-medium">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.service_id} · {formatDate(s.created_at)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(s.status)}>{s.status.replace(/_/g, ' ')}</Badge>
                          <span className="text-sm font-semibold">{formatCurrency(s.selling_price)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabContent>

              <TabContent value="ledger">
                {customerLedger.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No ledger entries</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Particulars</TableHead>
                        <TableHead>Debit</TableHead>
                        <TableHead>Credit</TableHead>
                        <TableHead>Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerLedger.map(entry => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-sm">{formatDate(entry.date)}</TableCell>
                          <TableCell className="text-sm">{entry.particulars}</TableCell>
                          <TableCell className="text-sm text-red-600">{entry.debit > 0 ? formatCurrency(entry.debit) : '—'}</TableCell>
                          <TableCell className="text-sm text-green-600">{entry.credit > 0 ? formatCurrency(entry.credit) : '—'}</TableCell>
                          <TableCell className="text-sm font-semibold">{formatCurrency(entry.balance)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabContent>

              <TabContent value="documents">
                <div className="space-y-3">
                  {customerDocuments.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No documents uploaded</p>
                  ) : (
                    customerDocuments.map(doc => (
                      <div key={doc.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.document_name}</p>
                            <p className="text-xs text-muted-foreground">{doc.document_type} · {formatDate(doc.created_at)}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => window.open(doc.file_url, '_blank')}>
                          View
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </TabContent>

              <TabContent value="notes">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add a note..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                      className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                    <Button size="sm" onClick={handleAddNote} isLoading={addingNote}>
                      <MessageSquare className="mr-2 h-4 w-4" /> Add
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {customerNotes.length === 0 ? (
                      <p className="py-4 text-center text-sm text-muted-foreground">No notes yet</p>
                    ) : (
                      customerNotes.map(note => (
                        <div key={note.id} className="rounded-lg border border-border bg-muted/20 p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium">{note.profiles?.full_name || 'Staff'}</span>
                            <span className="text-xs text-muted-foreground">{formatDate(note.created_at)}</span>
                          </div>
                          <p className="text-sm">{note.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </TabContent>

              <TabContent value="timeline">
                <div className="space-y-6">
                  {customerTimeline.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No timeline events yet</p>
                  ) : (
                    <div className="relative">
                      {/* Vertical timeline line */}
                      <div className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-border"></div>

                      {/* Timeline events */}
                      <div className="space-y-6">
                        {customerTimeline.map((event, index) => (
                          <div key={event.id} className="relative flex gap-6">
                            {/* Timeline dot */}
                            <div className="relative flex flex-col items-center">
                              <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-background border-2 border-primary">
                                <Activity className="h-4 w-4 text-primary" />
                              </div>
                            </div>

                            {/* Event content */}
                            <div className="flex-1 rounded-lg border border-border bg-muted/20 p-4 pb-0">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <h4 className="font-semibold text-sm">{formatEventType(event.event_type)}</h4>
                                  {event.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground">
                                <span>{event.profiles?.full_name || 'System'}</span>
                                <span>{formatDate(event.created_at)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </TabContent>
            </Tabs>
          </div>
        )}
      </Modal>
    </div>
  );
}

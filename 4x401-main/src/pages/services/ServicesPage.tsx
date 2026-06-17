import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/utils';
import {
  Plus, Search, Eye, ArrowRight, CheckCircle, ExternalLink,
  FileText, Clock, DollarSign, TrendingUp,
} from 'lucide-react';

const statusOptions = [
  { value: 'documents_pending', label: 'Documents Pending' },
  { value: 'documents_received', label: 'Documents Received' },
  { value: 'documents_verified', label: 'Documents Verified' },
  { value: 'application_created', label: 'Application Created' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_process', label: 'Under Process' },
  { value: 'query_raised', label: 'Query Raised' },
  { value: 'resubmitted', label: 'Resubmitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'completed', label: 'Completed' },
  { value: 'delivered', label: 'Delivered' },
];

const paymentMethods = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'qr_payment', label: 'QR Payment' },
  { value: 'other', label: 'Other' },
];

export function ServicesPage() {
  const { user } = useAuth();
  const [services, setServices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [servicePayments, setServicePayments] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [commissionDue, setCommissionDue] = useState(0);

  const [formData, setFormData] = useState({
    customer_id: '',
    template_id: '',
    name: '',
    category: '',
    selling_price: 0,
    payment_mode: 'cash',
    notes: '',
    service_url: '',
    commission_amount: 0,
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    payment_method: 'cash',
    transaction_id: '',
    notes: '',
  });
  const [addingPayment, setAddingPayment] = useState(false);

  useEffect(() => {
    fetchServices();
    fetchCustomers();
    fetchTemplates();
    fetchCommissionDue();
  }, [user]);

  const fetchServices = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('services')
        .select('*, customers(name, mobile, customer_id), service_templates(name, commission_amount)')
        .order('created_at', { ascending: false });

      if (user?.role === 'retailer') query = query.eq('retailer_id', user.id);
      if (user?.role === 'distributor') query = query.eq('distributor_id', user.id);

      const { data, error } = await query;
      if (error) throw error;
      setServices(data || []);
    } catch (err) {
      console.error('Error fetching services:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    let query = supabase
      .from('customers')
      .select('id, name, mobile, customer_id')
      .eq('is_active', true);

    if (user?.role === 'retailer') query = query.eq('retailer_id', user.id);
    if (user?.role === 'distributor') query = query.eq('distributor_id', user.id);

    const { data } = await query;
    setCustomers(data || []);
  };

  const fetchTemplates = async () => {
    const { data } = await supabase
      .from('service_templates')
      .select('*, service_categories(name)')
      .eq('is_active', true);
    setTemplates(data || []);
  };

  const fetchCommissionDue = async () => {
    try {
      let query = supabase
        .from('commissions')
        .select('amount')
        .eq('status', 'pending');

      if (user?.role === 'retailer') query = query.eq('user_id', user.id);
      if (user?.role === 'distributor') query = query.eq('user_id', user.id);

      const { data } = await query;
      const total = data?.reduce((sum, c) => sum + (c.amount || 0), 0) || 0;
      setCommissionDue(total);
    } catch (err) {
      console.error('Error fetching commission due:', err);
    }
  };

  const handleTemplateChange = (value: string, option?: any) => {
    const tpl = option?.data;
    setFormData({
      ...formData,
      template_id: value,
      name: tpl?.name || formData.name,
      category: tpl?.service_categories?.name || '',
      selling_price: tpl?.recommended_selling_price || 0,
      service_url: tpl?.service_url || '',
      commission_amount: tpl?.commission_amount || 0,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.customer_id) {
      setError('Please select a customer');
      return;
    }

    if (!formData.name) {
      setError('Please enter service name');
      return;
    }

    if (!formData.selling_price || formData.selling_price <= 0) {
      setError('Please enter a valid selling price');
      return;
    }

    setSubmitting(true);
    try {
      const serviceId = `SRV${Date.now().toString().slice(-5)}${Math.floor(Math.random() * 100)
        .toString()
        .padStart(2, '0')}`;

      const { data: newService, error: svcError } = await supabase
        .from('services')
        .insert({
          service_id: serviceId,
          customer_id: formData.customer_id,
          template_id: formData.template_id || null,
          name: formData.name,
          category: formData.category,
          selling_price: Number(formData.selling_price),
          payment_mode: formData.payment_mode,
          service_url: formData.service_url || null,
          notes: formData.notes,
          commission_amount: formData.commission_amount,
          retailer_id: user?.role === 'retailer' ? user.id : null,
          distributor_id: user?.role === 'distributor' ? user.id : null,
        })
        .select()
        .single();

      if (svcError) throw svcError;

      setShowAddModal(false);
      setFormData({
        customer_id: '',
        template_id: '',
        name: '',
        category: '',
        selling_price: 0,
        payment_mode: 'cash',
        notes: '',
        service_url: '',
        commission_amount: 0,
      });
      fetchServices();
      fetchCommissionDue();
    } catch (err: any) {
      setError(err.message || 'Failed to create service');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (serviceId: string, newStatus: string) => {
    try {
      await supabase
        .from('services')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', serviceId);

      // Auto-create commission record when status changes to "completed"
      if (newStatus === 'completed' && selectedService) {
        const service = services.find(s => s.id === serviceId);
        if (service && service.commission_amount && service.commission_amount > 0) {
          const user_id =
            service.retailer_id || service.distributor_id;
          const user_role = service.retailer_id ? 'retailer' : 'distributor';

          if (user_id) {
            await supabase.from('commissions').insert({
              service_id: serviceId,
              user_id: user_id,
              user_role: user_role,
              amount: service.commission_amount,
              status: 'pending',
            });
          }
        }
      }

      fetchServices();
      fetchCommissionDue();
      if (selectedService?.id === serviceId) {
        setSelectedService({ ...selectedService, status: newStatus });
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const viewService = async (service: any) => {
    setSelectedService(service);
    setShowDetailModal(true);
    const { data } = await supabase
      .from('payments')
      .select('*')
      .eq('service_id', service.id)
      .order('created_at', { ascending: false });
    setServicePayments(data || []);
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingPayment(true);
    try {
      await supabase.from('payments').insert({
        service_id: selectedService.id,
        customer_id: selectedService.customer_id,
        amount: Number(paymentForm.amount),
        payment_method: paymentForm.payment_method,
        transaction_id: paymentForm.transaction_id || null,
        notes: paymentForm.notes || null,
        received_by: user?.id,
      });

      // Update payment status
      const totalPaid =
        servicePayments.reduce((s, p) => s + p.amount, 0) +
        Number(paymentForm.amount);
      const newStatus =
        totalPaid >= selectedService.selling_price
          ? 'paid'
          : 'partial_paid';
      await supabase
        .from('services')
        .update({ payment_status: newStatus })
        .eq('id', selectedService.id);
      setSelectedService({ ...selectedService, payment_status: newStatus });

      setPaymentForm({
        amount: 0,
        payment_method: 'cash',
        transaction_id: '',
        notes: '',
      });
      const { data } = await supabase
        .from('payments')
        .select('*')
        .eq('service_id', selectedService.id)
        .order('created_at', { ascending: false });
      setServicePayments(data || []);
      fetchServices();
    } catch (err) {
      console.error('Error adding payment:', err);
    } finally {
      setAddingPayment(false);
    }
  };

  const filteredServices = services.filter(s => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.service_id.toLowerCase().includes(q) ||
      s.customers?.name?.toLowerCase().includes(q) ||
      s.customers?.mobile?.includes(searchQuery);
    const matchesStatus = !statusFilter || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const customerOptions = customers.map(c => ({
    value: c.id,
    label: `${c.name} (${c.mobile}) - ${c.customer_id}`,
    data: c,
  }));

  const templateOptions = templates.map(t => ({
    value: t.id,
    label: `${t.name} - ${t.service_categories?.name || 'Custom'}`,
    data: t,
  }));

  const totalServices = services.length;
  const pendingServices = services.filter(
    s => !['completed', 'delivered'].includes(s.status)
  ).length;
  const completedServices = services.filter(
    s => s.status === 'completed' || s.status === 'delivered'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Services</h1>
          <p className="text-muted-foreground">
            Manage customer services and track applications
          </p>
        </div>
        <Button
          onClick={() => {
            setError('');
            setShowAddModal(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> Create Service
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          {
            label: 'Total Services',
            value: totalServices,
            icon: <FileText className="h-4 w-4" />,
            color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
          },
          {
            label: 'Pending',
            value: pendingServices,
            icon: <Clock className="h-4 w-4" />,
            color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20',
          },
          {
            label: 'Completed',
            value: completedServices,
            icon: <CheckCircle className="h-4 w-4" />,
            color: 'text-green-600 bg-green-50 dark:bg-green-900/20',
          },
          {
            label: 'Commission Due',
            value: formatCurrency(commissionDue),
            icon: <DollarSign className="h-4 w-4" />,
            color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20',
          },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}
                >
                  {stat.icon}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="text-lg font-bold">{stat.value}</p>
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
                placeholder="Search by service name, ID, customer..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Select
              options={[
                { value: '', label: 'All Statuses' },
                ...statusOptions,
              ]}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full sm:w-52"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service ID</TableHead>
                <TableHead>Service Name</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment Mode</TableHead>
                <TableHead>Selling Price</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredServices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No services found
                  </TableCell>
                </TableRow>
              ) : (
                filteredServices.map(svc => (
                  <TableRow key={svc.id}>
                    <TableCell>
                      <span className="font-mono font-semibold text-primary text-xs">
                        {svc.service_id}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{svc.name}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{svc.customers?.name || '—'}</p>
                        <p className="text-xs text-muted-foreground">
                          {svc.customers?.mobile}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(svc.status)}>
                        {svc.status.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm capitalize">
                        {svc.payment_mode?.replace(/_/g, ' ')}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(svc.selling_price)}
                    </TableCell>
                    <TableCell className="font-semibold text-purple-600">
                      {formatCurrency(svc.commission_amount || svc.service_templates?.commission_amount || 0)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(svc.created_at)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => viewService(svc)}
                      >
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

      {/* Create Service Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Create New Service"
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
              <FileText className="h-4 w-4 mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SearchableSelect
                label="Customer *"
                options={customerOptions}
                value={formData.customer_id}
                onChange={v =>
                  setFormData({ ...formData, customer_id: v })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <SearchableSelect
                label="Service Template"
                options={templateOptions}
                value={formData.template_id}
                onChange={handleTemplateChange}
              />
            </div>
            <Input
              label="Service Name *"
              value={formData.name}
              onChange={e =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
            <Input
              label="Category"
              value={formData.category}
              onChange={e =>
                setFormData({ ...formData, category: e.target.value })
              }
            />
          </div>

          <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
            <p className="text-sm font-semibold">Pricing & Payment</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Selling Price (₹) *"
                type="number"
                min="0"
                value={formData.selling_price}
                onChange={e =>
                  setFormData({
                    ...formData,
                    selling_price: Number(e.target.value),
                  })
                }
                required
              />
              <Select
                label="Payment Mode *"
                options={paymentMethods}
                value={formData.payment_mode}
                onChange={e =>
                  setFormData({
                    ...formData,
                    payment_mode: e.target.value,
                  })
                }
              />
            </div>
            {formData.commission_amount > 0 && (
              <div className="flex items-center justify-between rounded-md bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 p-3">
                <span className="text-sm font-medium">Commission Amount</span>
                <span className="text-lg font-bold text-purple-700 dark:text-purple-300">
                  {formatCurrency(formData.commission_amount)}
                </span>
              </div>
            )}
          </div>

          <Input
            label="Service Website URL"
            value={formData.service_url}
            onChange={e =>
              setFormData({ ...formData, service_url: e.target.value })
            }
            placeholder="https://example.gov.in"
          />
          <Input
            label="Notes"
            value={formData.notes}
            onChange={e =>
              setFormData({ ...formData, notes: e.target.value })
            }
          />

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Service
            </Button>
          </div>
        </form>
      </Modal>

      {/* Service Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Service Details"
        size="xl"
      >
        {selectedService && (
          <div className="space-y-4">
            {/* Header */}
            <div className="rounded-lg bg-muted/30 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold">
                    {selectedService.name}
                  </h3>
                  <p className="font-mono text-sm text-primary">
                    {selectedService.service_id}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedService.customers?.name} ·{' '}
                    {selectedService.customers?.mobile}
                  </p>
                </div>
                <Badge className={getStatusColor(selectedService.status)}>
                  {selectedService.status.replace(/_/g, ' ')}
                </Badge>
              </div>
              {selectedService.service_url && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    window.open(selectedService.service_url, '_blank')
                  }
                >
                  <ExternalLink className="mr-2 h-4 w-4" /> Open Service
                  Website
                </Button>
              )}
            </div>

            <Tabs defaultTab="overview">
              <TabList>
                <TabTrigger value="overview">Overview</TabTrigger>
                <TabTrigger value="status">Update Status</TabTrigger>
                <TabTrigger value="payment">Payments</TabTrigger>
              </TabList>

              <TabContent value="overview">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Category</p>
                    <p className="font-medium">
                      {selectedService.category || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Selling Price
                    </p>
                    <p className="font-semibold text-lg">
                      {formatCurrency(selectedService.selling_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Payment Mode
                    </p>
                    <p className="font-medium capitalize">
                      {selectedService.payment_mode?.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Created</p>
                    <p className="font-medium">
                      {formatDate(selectedService.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Commission</p>
                    <p className="font-semibold text-purple-600">
                      {formatCurrency(selectedService.commission_amount || selectedService.service_templates?.commission_amount || 0)}
                    </p>
                  </div>
                  {selectedService.notes && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">Notes</p>
                      <p className="text-sm">{selectedService.notes}</p>
                    </div>
                  )}
                  {selectedService.service_url && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">
                        Service URL
                      </p>
                      <a
                        href={selectedService.service_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        {selectedService.service_url}
                      </a>
                    </div>
                  )}
                </div>
              </TabContent>

              <TabContent value="status">
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Current:{' '}
                    <Badge className={getStatusColor(selectedService.status)}>
                      {selectedService.status.replace(/_/g, ' ')}
                    </Badge>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {statusOptions.map(status => (
                      <Button
                        key={status.value}
                        variant={
                          selectedService.status === status.value
                            ? 'primary'
                            : 'outline'
                        }
                        size="sm"
                        className="justify-start"
                        onClick={() =>
                          updateStatus(selectedService.id, status.value)
                        }
                      >
                        {selectedService.status === status.value ? (
                          <CheckCircle className="mr-2 h-4 w-4" />
                        ) : (
                          <ArrowRight className="mr-2 h-4 w-4" />
                        )}
                        {status.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabContent>

              <TabContent value="payment">
                <div className="space-y-4">
                  {/* Payment Summary */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-border p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Total Amount
                      </p>
                      <p className="text-lg font-bold">
                        {formatCurrency(selectedService.selling_price)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Amount Received
                      </p>
                      <p className="text-lg font-bold text-green-600">
                        {formatCurrency(
                          servicePayments.reduce(
                            (s, p) => s + p.amount,
                            0
                          )
                        )}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Balance Due
                      </p>
                      <p className="text-lg font-bold text-red-600">
                        {formatCurrency(
                          selectedService.selling_price -
                            servicePayments.reduce(
                              (s, p) => s + p.amount,
                              0
                            )
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Add Payment */}
                  <form
                    onSubmit={handleAddPayment}
                    className="rounded-lg border border-border p-4 space-y-3"
                  >
                    <p className="font-medium text-sm">Record Payment</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="Amount (₹) *"
                        type="number"
                        min="1"
                        value={paymentForm.amount}
                        onChange={e =>
                          setPaymentForm({
                            ...paymentForm,
                            amount: Number(e.target.value),
                          })
                        }
                        required
                      />
                      <Select
                        label="Payment Method"
                        options={paymentMethods}
                        value={paymentForm.payment_method}
                        onChange={e =>
                          setPaymentForm({
                            ...paymentForm,
                            payment_method: e.target.value,
                          })
                        }
                      />
                      <Input
                        label="Transaction ID"
                        value={paymentForm.transaction_id}
                        onChange={e =>
                          setPaymentForm({
                            ...paymentForm,
                            transaction_id: e.target.value,
                          })
                        }
                      />
                      <Input
                        label="Notes"
                        value={paymentForm.notes}
                        onChange={e =>
                          setPaymentForm({
                            ...paymentForm,
                            notes: e.target.value,
                          })
                        }
                      />
                    </div>
                    <Button type="submit" size="sm" isLoading={addingPayment}>
                      Record Payment
                    </Button>
                  </form>

                  {/* Payment History */}
                  {servicePayments.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Payment History</p>
                      {servicePayments.map(p => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-border p-3"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              {p.payment_method.toUpperCase()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(p.created_at)}
                              {p.transaction_id ? ` · ${p.transaction_id}` : ''}
                            </p>
                          </div>
                          <span className="font-semibold text-green-600">
                            +{formatCurrency(p.amount)}
                          </span>
                        </div>
                      ))}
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

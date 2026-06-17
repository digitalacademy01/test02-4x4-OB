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
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { formatCurrency, formatDate, formatDateTime, getStatusColor } from '../../lib/utils';
import {
  DollarSign, CheckCircle, XCircle, Clock, TrendingUp, AlertCircle,
  Send, Eye, Filter, Users, Award,
} from 'lucide-react';

export function CommissionPage() {
  const { user } = useAuth();
  const [commissions, setCommissions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCommission, setSelectedCommission] = useState<any>(null);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');

  const [submitForm, setSubmitForm] = useState({
    commission_id: '', reference_number: '', payment_date: '',
    payment_time: '', upi_id: '', notes: '',
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch commissions
      let commQ = supabase.from('commissions')
        .select('*, services(service_id, name, customers(name)), profiles(full_name, user_id)')
        .order('created_at', { ascending: false });
      if (user?.role !== 'super_admin') {
        commQ = commQ.eq('user_id', user?.id);
      }
      const { data: commData } = await commQ;
      setCommissions(commData || []);

      // Fetch commission payments
      let payQ = supabase.from('commission_payments')
        .select('*')
        .order('created_at', { ascending: false });
      if (user?.role !== 'super_admin') {
        payQ = payQ.eq('user_id', user?.id);
      }
      const { data: payData } = await payQ;
      setPayments(payData || []);
    } catch (err) {
      console.error('Error fetching commission data:', err);
    } finally {
      setLoading(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

  const pendingCommissions = commissions.filter(c => c.status === 'pending');
  const todayCommission = pendingCommissions.filter(c => c.created_at?.startsWith(todayStr)).reduce((s, c) => s + c.amount, 0);
  const monthlyCommission = pendingCommissions.filter(c => c.created_at >= firstOfMonth).reduce((s, c) => s + c.amount, 0);
  const totalPending = pendingCommissions.reduce((s, c) => s + c.amount, 0);
  const overdueCommission = pendingCommissions.filter(c => {
    const created = new Date(c.created_at);
    const diffDays = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays > 30;
  }).reduce((s, c) => s + c.amount, 0);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const comm = commissions.find(c => c.id === submitForm.commission_id);
      if (!comm) return;

      await supabase.from('commission_payments').insert({
        commission_id: comm.id,
        service_id: comm.service_id,
        user_id: comm.user_id,
        service_name: comm.services?.name || '',
        customer_name: comm.services?.customers?.name || '',
        commission_amount: comm.amount,
        reference_number: submitForm.reference_number || null,
        payment_date: submitForm.payment_date || null,
        payment_time: submitForm.payment_time || null,
        upi_id: submitForm.upi_id || null,
        review_notes: submitForm.notes || null,
        created_by: user?.id,
      });

      setShowSubmitModal(false);
      setSubmitForm({ commission_id: '', reference_number: '', payment_date: '', payment_time: '', upi_id: '', notes: '' });
      fetchData();
    } catch (err) {
      console.error('Error submitting payment:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const approvePayment = async (payment: any) => {
    setSubmitting(true);
    try {
      await supabase.from('commission_payments').update({
        status: 'approved',
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      }).eq('id', payment.id);

      await supabase.from('commissions').update({
        status: 'paid',
        paid_at: new Date().toISOString(),
      }).eq('id', payment.commission_id);

      fetchData();
      setShowDetailModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const rejectPayment = async (payment: any) => {
    if (!reviewNotes.trim()) return;
    setSubmitting(true);
    try {
      await supabase.from('commission_payments').update({
        status: 'rejected',
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
        review_notes: reviewNotes,
      }).eq('id', payment.id);

      fetchData();
      setShowDetailModal(false);
      setReviewNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const isDealWon = (commission: any) => {
    return commission.status === 'paid' && commission.services?.status === 'completed';
  };

  const commissionOptions = pendingCommissions.map(c => ({
    value: c.id,
    label: `${c.services?.name || 'Service'} - ${c.services?.customers?.name || 'Customer'} (${formatCurrency(c.amount)})`,
    data: c,
  }));

  const filteredPayments = payments.filter(p => !statusFilter || p.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Commission</h1>
          <p className="text-muted-foreground">Track and collect service commissions</p>
        </div>
      </div>

      {/* Commission Dashboard */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Today's Commission", value: formatCurrency(todayCommission), icon: <DollarSign className="h-5 w-5" />, color: 'bg-green-50 text-green-600 dark:bg-green-900/20' },
          { label: 'Monthly Commission', value: formatCurrency(monthlyCommission), icon: <TrendingUp className="h-5 w-5" />, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20' },
          { label: 'Pending Commission', value: formatCurrency(totalPending), icon: <Clock className="h-5 w-5" />, color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20' },
          { label: 'Overdue Commission', value: formatCurrency(overdueCommission), icon: <AlertCircle className="h-5 w-5" />, color: 'bg-red-50 text-red-600 dark:bg-red-900/20' },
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

      <Tabs defaultTab="due">
        <TabList>
          <TabTrigger value="due">Commission Due ({pendingCommissions.length})</TabTrigger>
          <TabTrigger value="payments">Payments ({payments.length})</TabTrigger>
        </TabList>

        <TabContent value="due">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Pending Commissions</CardTitle>
                {user?.role !== 'super_admin' && (
                  <Button size="sm" onClick={() => setShowSubmitModal(true)} disabled={pendingCommissions.length === 0}>
                    <Send className="mr-2 h-4 w-4" /> Submit Payment
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Commission</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Status</TableHead>
                    {user?.role === 'super_admin' && <TableHead>Deal</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : pendingCommissions.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No pending commissions</TableCell></TableRow>
                  ) : pendingCommissions.map(comm => {
                    const days = Math.floor((Date.now() - new Date(comm.created_at).getTime()) / (1000 * 60 * 60 * 24));
                    const isOverdue = days > 30;
                    return (
                      <TableRow key={comm.id}>
                        <TableCell className="font-medium">{comm.services?.customers?.name || '—'}</TableCell>
                        <TableCell>
                          <div><p className="font-medium text-sm">{comm.services?.name || '—'}</p><p className="text-xs text-muted-foreground font-mono">{comm.services?.service_id}</p></div>
                        </TableCell>
                        <TableCell className="font-semibold">{formatCurrency(comm.amount)}</TableCell>
                        <TableCell className="text-sm">{comm.profiles?.full_name || '—'}</TableCell>
                        <TableCell className="text-sm">{formatDate(comm.created_at)}</TableCell>
                        <TableCell>
                          <span className={`text-sm font-medium ${isOverdue ? 'text-red-600' : ''}`}>{days}d</span>
                        </TableCell>
                        <TableCell><Badge className={isOverdue ? getStatusColor('overdue') : getStatusColor(comm.status)}>{isOverdue ? 'Overdue' : comm.status}</Badge></TableCell>
                        {user?.role === 'super_admin' && (
                          <TableCell>{isDealWon(comm) ? <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"><Award className="mr-1 h-3 w-3" />Deal Won</Badge> : '—'}</TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>

        <TabContent value="payments">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Commission Payments</CardTitle>
                <Select
                  options={[{ value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-36"
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : filteredPayments.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No payments</TableCell></TableRow>
                  ) : filteredPayments.map(pay => (
                    <TableRow key={pay.id}>
                      <TableCell className="font-medium">{pay.customer_name || '—'}</TableCell>
                      <TableCell className="text-sm">{pay.service_name || '—'}</TableCell>
                      <TableCell className="font-semibold">{formatCurrency(pay.commission_amount)}</TableCell>
                      <TableCell className="text-sm font-mono">{pay.reference_number || '—'}</TableCell>
                      <TableCell className="text-sm">{pay.payment_date ? formatDate(pay.payment_date) : '—'}</TableCell>
                      <TableCell><Badge className={getStatusColor(pay.status)}>{pay.status}</Badge></TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedPayment(pay); setShowDetailModal(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {user?.role === 'super_admin' && pay.status === 'pending' && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => approvePayment(pay)} className="text-green-600">
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => { setSelectedPayment(pay); setShowDetailModal(true); setReviewNotes(''); }} className="text-red-600">
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabContent>
      </Tabs>

      {/* Submit Payment Modal */}
      <Modal isOpen={showSubmitModal} onClose={() => setShowSubmitModal(false)} title="Submit Commission Payment" size="md">
        <form onSubmit={handleSubmitPayment} className="space-y-4">
          <SearchableSelect
            label="Commission *"
            options={commissionOptions}
            value={submitForm.commission_id}
            onChange={(v, opt) => {
              setSubmitForm({ ...submitForm, commission_id: v });
            }}
          />
          {submitForm.commission_id && (() => {
            const comm = commissions.find(c => c.id === submitForm.commission_id);
            return comm ? (
              <div className="rounded-lg bg-muted/30 p-3 space-y-1">
                <p className="text-sm"><strong>Customer:</strong> {comm.services?.customers?.name}</p>
                <p className="text-sm"><strong>Service:</strong> {comm.services?.name}</p>
                <p className="text-sm font-semibold text-primary"><strong>Amount:</strong> {formatCurrency(comm.amount)}</p>
              </div>
            ) : null;
          })()}
          <Input label="Reference Number *" value={submitForm.reference_number} onChange={(e) => setSubmitForm({ ...submitForm, reference_number: e.target.value })} required placeholder="Transaction reference" />
          <Input label="Payment Date *" type="date" value={submitForm.payment_date} onChange={(e) => setSubmitForm({ ...submitForm, payment_date: e.target.value })} required />
          <Input label="Payment Time" value={submitForm.payment_time} onChange={(e) => setSubmitForm({ ...submitForm, payment_time: e.target.value })} placeholder="e.g. 2:30 PM" />
          <Input label="UPI ID" value={submitForm.upi_id} onChange={(e) => setSubmitForm({ ...submitForm, upi_id: e.target.value })} placeholder="yourname@upi" />
          <div>
            <label className="mb-1.5 block text-sm font-medium">Notes</label>
            <textarea
              value={submitForm.notes}
              onChange={(e) => setSubmitForm({ ...submitForm, notes: e.target.value })}
              rows={2}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Additional notes..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowSubmitModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Submit Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Payment Detail / Approve / Reject Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Payment Details" size="md">
        {selectedPayment && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><p className="text-xs text-muted-foreground">Customer</p><p className="font-medium">{selectedPayment.customer_name}</p></div>
              <div><p className="text-xs text-muted-foreground">Service</p><p className="font-medium">{selectedPayment.service_name}</p></div>
              <div><p className="text-xs text-muted-foreground">Commission Amount</p><p className="text-lg font-bold text-primary">{formatCurrency(selectedPayment.commission_amount)}</p></div>
              <div><p className="text-xs text-muted-foreground">Reference Number</p><p className="font-mono font-medium">{selectedPayment.reference_number || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Payment Date</p><p className="font-medium">{selectedPayment.payment_date ? formatDate(selectedPayment.payment_date) : '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Payment Time</p><p className="font-medium">{selectedPayment.payment_time || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">UPI ID</p><p className="font-medium">{selectedPayment.upi_id || '—'}</p></div>
              <div><p className="text-xs text-muted-foreground">Status</p><Badge className={getStatusColor(selectedPayment.status)}>{selectedPayment.status}</Badge></div>
            </div>
            {selectedPayment.reviewed_at && (
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Reviewed: {formatDateTime(selectedPayment.reviewed_at)}</p>
                {selectedPayment.review_notes && <p className="text-sm mt-1">{selectedPayment.review_notes}</p>}
              </div>
            )}
            {user?.role === 'super_admin' && selectedPayment.status === 'pending' && (
              <div className="space-y-3 border-t border-border pt-4">
                <Input label="Rejection Reason (if rejecting)" value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} placeholder="Required when rejecting" />
                <div className="flex gap-3">
                  <Button onClick={() => approvePayment(selectedPayment)} isLoading={submitting} className="bg-green-600 hover:bg-green-700 text-white">
                    <CheckCircle className="mr-2 h-4 w-4" /> Approve
                  </Button>
                  <Button variant="outline" onClick={() => rejectPayment(selectedPayment)} isLoading={submitting} disabled={!reviewNotes.trim()} className="text-red-600 border-red-300 hover:bg-red-50">
                    <XCircle className="mr-2 h-4 w-4" /> Reject
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

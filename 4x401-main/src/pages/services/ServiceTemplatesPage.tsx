import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { formatCurrency } from '../../lib/utils';
import { Plus, Search, Edit2, Trash2, ExternalLink, ToggleLeft, ToggleRight } from 'lucide-react';

const DOCUMENT_OPTIONS = [
  'Aadhaar Card', 'PAN Card', 'Voter ID', 'Passport', 'Driving Licence',
  'Photo', 'Signature', 'Bank Passbook', 'Cancelled Cheque', 'Bank Statement',
  'Income Proof', 'Salary Slip', 'ITR', 'GST Certificate', 'Address Proof',
  'Birth Certificate', 'Caste Certificate', 'Income Certificate',
  'Domicile Certificate', 'Marriage Certificate', 'Death Certificate', 'Other',
];

const emptyForm = {
  name: '',
  category_id: '',
  description: '',
  commission_amount: 0,
  processing_time: '',
  service_url: '',
  required_documents: [] as string[],
};

export function ServiceTemplatesPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchTemplates();
    fetchCategories();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('service_templates')
      .select('*, service_categories(name)')
      .order('created_at', { ascending: false });
    setTemplates(data || []);
    setLoading(false);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from('service_categories').select('*').order('name');
    setCategories(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        category_id: formData.category_id || null,
        description: formData.description || null,
        commission_amount: Number(formData.commission_amount),
        processing_time: formData.processing_time || null,
        service_url: formData.service_url || null,
        required_documents: formData.required_documents.length > 0 ? formData.required_documents : null,
      };

      if (editing && selectedTemplate) {
        await supabase.from('service_templates').update(payload).eq('id', selectedTemplate.id);
      } else {
        await supabase.from('service_templates').insert(payload);
      }

      setShowModal(false);
      setEditing(false);
      setFormData({ ...emptyForm });
      fetchTemplates();
    } catch (err) {
      console.error('Error saving template:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (id: string, current: boolean) => {
    await supabase.from('service_templates').update({ is_active: !current }).eq('id', id);
    fetchTemplates();
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm('Delete this template? This cannot be undone.')) return;
    await supabase.from('service_templates').delete().eq('id', id);
    fetchTemplates();
  };

  const editTemplate = (t: any) => {
    setFormData({
      name: t.name,
      category_id: t.category_id || '',
      description: t.description || '',
      commission_amount: t.commission_amount || 0,
      processing_time: t.processing_time || '',
      service_url: t.service_url || '',
      required_documents: t.required_documents || [],
    });
    setSelectedTemplate(t);
    setEditing(true);
    setShowModal(true);
  };

  const toggleDoc = (doc: string) => {
    setFormData(prev => ({
      ...prev,
      required_documents: prev.required_documents.includes(doc)
        ? prev.required_documents.filter(d => d !== doc)
        : [...prev.required_documents, doc],
    }));
  };

  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.service_categories?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categoryOptions = [
    { value: '', label: 'Select Category' },
    ...categories.map(c => ({ value: c.id, label: c.name })),
  ];

  if (user?.role !== 'super_admin') {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">Only Super Admins can manage service templates.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Service Templates</h1>
          <p className="text-muted-foreground">Manage services with commission amounts and required documents</p>
        </div>
        <Button onClick={() => { setEditing(false); setFormData({ ...emptyForm }); setShowModal(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Add Template
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search templates..."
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
                <TableHead>Service Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Service URL</TableHead>
                <TableHead>Req. Docs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredTemplates.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No templates found</TableCell></TableRow>
              ) : (
                filteredTemplates.map(t => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{t.name}</p>
                        {t.processing_time && <p className="text-xs text-muted-foreground">{t.processing_time}</p>}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary">{t.service_categories?.name || '—'}</Badge></TableCell>
                    <TableCell>{formatCurrency(t.commission_amount || 0)}</TableCell>
                    <TableCell>
                      {t.service_url ? (
                        <a href={t.service_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline">
                          <ExternalLink className="h-3 w-3" /> Visit
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">{(t.required_documents || []).length} docs</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.is_active ? 'success' : 'secondary'}>{t.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => editTemplate(t)}><Edit2 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleStatus(t.id, t.is_active)}>
                          {t.is_active ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteTemplate(t.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Service Template' : 'Add Service Template'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Service Name *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Select
              label="Category"
              options={categoryOptions}
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
            />
            <Input
              label="Commission Amount (₹) *"
              type="number"
              min="0"
              step="0.01"
              value={formData.commission_amount}
              onChange={(e) => setFormData({ ...formData, commission_amount: Number(e.target.value) })}
              required
            />
            <Input
              label="Processing Time"
              value={formData.processing_time}
              onChange={(e) => setFormData({ ...formData, processing_time: e.target.value })}
              placeholder="e.g. 7-10 working days"
            />
            <Input
              label="Service Website URL"
              value={formData.service_url}
              onChange={(e) => setFormData({ ...formData, service_url: e.target.value })}
              placeholder="https://example.gov.in"
              className="sm:col-span-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Brief description..."
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Required Documents</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {DOCUMENT_OPTIONS.map(doc => (
                <label key={doc} className="flex items-center gap-2 cursor-pointer hover:text-foreground text-sm">
                  <input
                    type="checkbox"
                    checked={formData.required_documents.includes(doc)}
                    onChange={() => toggleDoc(doc)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  {doc}
                </label>
              ))}
            </div>
            {formData.required_documents.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1 border-t border-border">
                {formData.required_documents.map(doc => (
                  <Badge key={doc} variant="secondary" className="text-xs">
                    {doc}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              {editing ? 'Save Changes' : 'Create Template'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

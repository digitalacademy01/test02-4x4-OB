import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/Table';
import { formatDate } from '../../lib/utils';
import { Upload, Eye, Download, Trash2, Search, FileText, Image, File, AlertCircle } from 'lucide-react';

const DOCUMENT_TYPES = [
  'Aadhaar Card', 'PAN Card', 'Voter ID', 'Passport', 'Driving Licence',
  'Photo', 'Signature', 'Bank Passbook', 'Cancelled Cheque', 'Bank Statement',
  'Income Proof', 'Salary Slip', 'ITR', 'Address Proof', 'Birth Certificate',
  'Caste Certificate', 'Income Certificate', 'Other',
];

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export function DocumentsPage() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [formData, setFormData] = useState({
    customer_id: '', service_id: '', document_type: 'Other', file: null as File | null,
  });

  useEffect(() => {
    fetchDocuments();
    fetchCustomers();
    fetchServices();
  }, [user]);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('documents')
        .select('*, customers(name, customer_id), services(service_id, name)')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      const { data, error } = await query;
      if (error) throw error;
      setDocuments(data || []);
    } catch (err) {
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    let query = supabase.from('customers').select('id, name, customer_id').eq('is_active', true);
    if (user?.role === 'retailer') query = query.eq('retailer_id', user.id);
    if (user?.role === 'distributor') query = query.eq('distributor_id', user.id);
    const { data } = await query;
    setCustomers(data || []);
  };

  const fetchServices = async () => {
    let query = supabase.from('services').select('id, service_id, name');
    if (user?.role === 'retailer') query = query.eq('retailer_id', user.id);
    if (user?.role === 'distributor') query = query.eq('distributor_id', user.id);
    const { data } = await query;
    setServices(data || []);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');

    if (!formData.file) { setUploadError('Please select a file'); return; }
    if (!formData.customer_id) { setUploadError('Please select a customer'); return; }
    if (!ALLOWED_TYPES.includes(formData.file.type)) { setUploadError('Only PDF, JPG, PNG files are allowed'); return; }
    if (formData.file.size > MAX_SIZE) { setUploadError('File must be smaller than 10 MB'); return; }

    setUploading(true);
    try {
      const ext = formData.file.name.split('.').pop();
      const path = `${user?.id}/${formData.customer_id}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(path, formData.file, { cacheControl: '3600', upsert: false });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path);

      // For private buckets use signed URL approach
      const { data: signedData } = await supabase.storage.from('documents').createSignedUrl(path, 60 * 60 * 24 * 365);
      const fileUrl = signedData?.signedUrl || urlData?.publicUrl || path;

      await supabase.from('documents').insert({
        customer_id: formData.customer_id,
        service_id: formData.service_id || null,
        document_type: formData.document_type,
        document_name: formData.file.name,
        file_url: path,
        file_size: formData.file.size,
        mime_type: formData.file.type,
        uploaded_by: user?.id,
      });

      setShowUploadModal(false);
      setFormData({ customer_id: '', service_id: '', document_type: 'Other', file: null });
      fetchDocuments();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const getSignedUrl = async (path: string) => {
    const { data } = await supabase.storage.from('documents').createSignedUrl(path, 300);
    return data?.signedUrl;
  };

  const handlePreview = async (doc: any) => {
    const url = await getSignedUrl(doc.file_url);
    if (url) window.open(url, '_blank');
  };

  const handleDownload = async (doc: any) => {
    const url = await getSignedUrl(doc.file_url);
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.document_name;
      a.click();
    }
  };

  const handleDelete = async (doc: any) => {
    if (!confirm(`Delete "${doc.document_name}"? This cannot be undone.`)) return;
    await supabase.storage.from('documents').remove([doc.file_url]);
    await supabase.from('documents').update({ is_active: false }).eq('id', doc.id);
    fetchDocuments();
  };

  const getFileIcon = (mime: string) => {
    if (mime?.startsWith('image/')) return <Image className="h-5 w-5 text-blue-500" />;
    if (mime === 'application/pdf') return <FileText className="h-5 w-5 text-red-500" />;
    return <File className="h-5 w-5 text-gray-500" />;
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const filteredDocs = documents.filter(d => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = d.document_name?.toLowerCase().includes(q) || d.customers?.name?.toLowerCase().includes(q) || d.customers?.customer_id?.toLowerCase().includes(q) || d.document_type?.toLowerCase().includes(q);
    const matchesType = !typeFilter || d.document_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const customerOptions = customers.map(c => ({ value: c.id, label: `${c.name} (${c.customer_id})` }));
  const serviceOptions = [{ value: '', label: 'No Service (Customer Document)' }, ...services.map(s => ({ value: s.id, label: `${s.service_id} - ${s.name}` }))];
  const typeOptions = [{ value: '', label: 'All Types' }, ...DOCUMENT_TYPES.map(t => ({ value: t, label: t }))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Document Vault</h1>
          <p className="text-muted-foreground">Securely store and manage customer documents</p>
        </div>
        <Button onClick={() => { setUploadError(''); setShowUploadModal(true); }}>
          <Upload className="mr-2 h-4 w-4" /> Upload Document
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, customer, document type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Select options={typeOptions} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-48" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Document Type</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredDocs.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No documents found</TableCell></TableRow>
              ) : (
                filteredDocs.map(doc => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getFileIcon(doc.mime_type)}
                        <span className="text-sm font-medium max-w-[200px] truncate">{doc.document_name}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="secondary">{doc.document_type}</Badge></TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{doc.customers?.name}</p>
                        <p className="text-xs text-muted-foreground">{doc.customers?.customer_id}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{doc.services?.service_id || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatSize(doc.file_size)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(doc.created_at)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handlePreview(doc)} title="Preview">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDownload(doc)} title="Download">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(doc)} title="Delete">
                          <Trash2 className="h-4 w-4 text-destructive" />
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

      <Modal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} title="Upload Document" size="md">
        <form onSubmit={handleUpload} className="space-y-4">
          {uploadError && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {uploadError}
            </div>
          )}

          <SearchableSelect
            label="Customer *"
            options={customerOptions}
            value={formData.customer_id}
            onChange={(v) => setFormData({ ...formData, customer_id: v })}
          />

          <SearchableSelect
            label="Linked Service (optional)"
            options={serviceOptions}
            value={formData.service_id}
            onChange={(v) => setFormData({ ...formData, service_id: v })}
          />

          <Select
            label="Document Type"
            options={DOCUMENT_TYPES.map(t => ({ value: t, label: t }))}
            value={formData.document_type}
            onChange={(e) => setFormData({ ...formData, document_type: e.target.value })}
          />

          <div>
            <label className="text-sm font-medium">File *</label>
            <div className="mt-1">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
              <p className="mt-1 text-xs text-muted-foreground">PDF, JPG, PNG · Max 10 MB</p>
            </div>
            {formData.file && (
              <p className="mt-1 text-sm text-green-600">Selected: {formData.file.name} ({(formData.file.size / 1024).toFixed(1)} KB)</p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>Cancel</Button>
            <Button type="submit" isLoading={uploading}>
              <Upload className="mr-2 h-4 w-4" /> Upload
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

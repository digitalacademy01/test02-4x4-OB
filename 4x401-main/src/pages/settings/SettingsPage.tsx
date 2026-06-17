import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Tabs, TabList, TabTrigger, TabContent } from '../../components/ui/Tabs';
import { Badge } from '../../components/ui/Badge';
import { Building2, Globe, Phone, Mail, Bot, FileText, ExternalLink, Save, CheckCircle } from 'lucide-react';

type SettingKey = string;

export function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Record<SettingKey, string>>({});
  const [saving, setSaving] = useState<Record<SettingKey, boolean>>({});
  const [saved, setSaved] = useState<Record<SettingKey, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchCategories();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    const { data } = await supabase.from('settings').select('key, value');
    if (data) setSettings(Object.fromEntries(data.map((s: any) => [s.key, s.value ?? ''])));
    setLoading(false);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from('service_categories').select('*').order('name');
    setCategories(data || []);
  };

  const saveSetting = async (key: string, value: string) => {
    setSaving(p => ({ ...p, [key]: true }));
    try {
      const { data: existing } = await supabase.from('settings').select('id').eq('key', key).maybeSingle();
      if (existing) {
        await supabase.from('settings').update({ value, updated_at: new Date().toISOString() }).eq('key', key);
      } else {
        await supabase.from('settings').insert({ key, value });
      }
      setSettings(p => ({ ...p, [key]: value }));
      setSaved(p => ({ ...p, [key]: true }));
      setTimeout(() => setSaved(p => ({ ...p, [key]: false })), 2000);
    } finally {
      setSaving(p => ({ ...p, [key]: false }));
    }
  };

  const handleSaveGroup = async (keys: string[]) => {
    for (const key of keys) await saveSetting(key, settings[key] || '');
  };

  const handleChange = (key: string, value: string) => setSettings(p => ({ ...p, [key]: value }));

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    setAddingCat(true);
    await supabase.from('service_categories').insert({ name: newCategory.trim() });
    setNewCategory('');
    fetchCategories();
    setAddingCat(false);
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await supabase.from('service_categories').delete().eq('id', id);
    fetchCategories();
  };

  const SettingField = ({ label, settingKey, placeholder = '', type = 'text' }: { label: string; settingKey: string; placeholder?: string; type?: string }) => (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex gap-2">
        <input
          type={type}
          value={settings[settingKey] || ''}
          onChange={(e) => handleChange(settingKey, e.target.value)}
          placeholder={placeholder}
          className="flex-1 h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <Button
          size="sm"
          variant={saved[settingKey] ? 'outline' : 'primary'}
          onClick={() => saveSetting(settingKey, settings[settingKey] || '')}
          isLoading={saving[settingKey]}
          className="shrink-0"
        >
          {saved[settingKey] ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Save className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );

  if (user?.role !== 'super_admin') {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">Only Super Admins can access settings.</p>
      </div>
    );
  }

  if (loading) return <div className="flex h-96 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure your Bawri Online platform</p>
      </div>

      <Tabs defaultTab="company">
        <TabList>
          <TabTrigger value="company">Company</TabTrigger>
          <TabTrigger value="contact">Contact</TabTrigger>
          <TabTrigger value="ai">Believe Genie AI</TabTrigger>
          <TabTrigger value="categories">Categories</TabTrigger>
          <TabTrigger value="receipt">Receipt</TabTrigger>
        </TabList>

        {/* Company Info */}
        <TabContent value="company">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> Company Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SettingField label="Company Name" settingKey="company_name" placeholder="Bawri Online" />
              <SettingField label="Founder Name" settingKey="founder_name" placeholder="Nitin Rathod" />
              <SettingField label="GST Number" settingKey="gst_number" placeholder="GST Registration Number" />
              <SettingField label="Registration Number" settingKey="reg_number" placeholder="Company Registration Number" />
              <div className="pt-2">
                <Button onClick={() => handleSaveGroup(['company_name', 'founder_name', 'gst_number', 'reg_number'])}>
                  <Save className="mr-2 h-4 w-4" /> Save All Company Info
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabContent>

        {/* Contact */}
        <TabContent value="contact">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Phone className="h-5 w-5" /> Contact & Website</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SettingField label="Website URL" settingKey="website" placeholder="https://bawri-online.odoo.com/" type="url" />
              <SettingField label="WhatsApp Number" settingKey="whatsapp" placeholder="8866934855" />
              <SettingField label="Primary Email" settingKey="primary_email" placeholder="Believe.team@zohomail.in" type="email" />
              <SettingField label="Work Email" settingKey="work_email" placeholder="Believedigital05@gmail.com" type="email" />
              <SettingField label="Phone" settingKey="phone" placeholder="Contact phone number" />
              <SettingField label="Address" settingKey="address" placeholder="Company address" />
              {settings.website && (
                <div className="pt-2">
                  <Button variant="outline" onClick={() => window.open(settings.website, '_blank')}>
                    <ExternalLink className="mr-2 h-4 w-4" /> Visit Website
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabContent>

        {/* AI Settings */}
        <TabContent value="ai">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" /> Believe Genie AI Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Bot className="h-6 w-6 text-blue-600" />
                  <div>
                    <p className="font-semibold">{settings.ai_name || 'Believe Genie AI'}</p>
                    <p className="text-xs text-muted-foreground">Your intelligent business assistant</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => window.open(settings.ai_url || '#', '_blank')} className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-0">
                  <Bot className="mr-2 h-4 w-4" /> Open {settings.ai_name || 'Believe Genie AI'}
                </Button>
              </div>

              <SettingField label="AI Assistant Name" settingKey="ai_name" placeholder="Believe Genie AI" />
              <SettingField label="AI URL" settingKey="ai_url" placeholder="https://chatgpt.com/g/..." type="url" />

              <div className="space-y-1">
                <label className="text-sm font-medium">AI Status</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => { const v = settings.ai_enabled !== 'false' ? 'false' : 'true'; handleChange('ai_enabled', v); saveSetting('ai_enabled', v); }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.ai_enabled !== 'false' ? 'bg-primary' : 'bg-border'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.ai_enabled !== 'false' ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className="text-sm">{settings.ai_enabled !== 'false' ? 'Enabled' : 'Disabled'}</span>
                  <Badge variant={settings.ai_enabled !== 'false' ? 'success' : 'secondary'}>
                    {settings.ai_enabled !== 'false' ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium mb-2">Future AI Features (Placeholders)</p>
                <div className="space-y-2">
                  {['Generate Customer Summary', 'Generate Service Summary', 'Generate Account Summary', 'AI Report Generation'].map(feature => (
                    <div key={feature} className="flex items-center justify-between rounded-lg border border-dashed border-border p-3 opacity-60">
                      <span className="text-sm">{feature}</span>
                      <Badge variant="secondary">Coming Soon</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabContent>

        {/* Service Categories */}
        <TabContent value="categories">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Service Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New category name..."
                  onKeyDown={(e) => e.key === 'Enter' && addCategory()}
                  className="flex-1 h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <Button onClick={addCategory} isLoading={addingCat} size="sm">Add</Button>
              </div>
              <div className="space-y-2">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <span className="font-medium">{cat.name}</span>
                    <Button variant="ghost" size="sm" onClick={() => deleteCategory(cat.id)} className="text-destructive hover:text-destructive">Delete</Button>
                  </div>
                ))}
                {categories.length === 0 && <p className="text-sm text-muted-foreground">No categories yet</p>}
              </div>
            </CardContent>
          </Card>
        </TabContent>

        {/* Receipt Branding */}
        <TabContent value="receipt">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Receipt Branding</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SettingField label="Receipt Header Text" settingKey="receipt_header" placeholder="Thank you for choosing Bawri Online" />
              <SettingField label="Receipt Footer Text" settingKey="receipt_footer" placeholder="For support: 8866934855" />
              <SettingField label="Receipt Terms" settingKey="receipt_terms" placeholder="All services are subject to our terms and conditions." />
              <div className="pt-2">
                <Button onClick={() => handleSaveGroup(['receipt_header', 'receipt_footer', 'receipt_terms'])}>
                  <Save className="mr-2 h-4 w-4" /> Save Receipt Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabContent>
      </Tabs>
    </div>
  );
}

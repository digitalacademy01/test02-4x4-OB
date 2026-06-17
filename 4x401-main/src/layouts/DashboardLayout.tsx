import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import {
  LayoutDashboard,
  Users,
  FileText,
  Receipt,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Search,
  Bell,
  Sun,
  Moon,
  ExternalLink,
  FolderOpen,
  UserCog,
  Bot,
  Target,
  DollarSign,
  Shield,
} from 'lucide-react';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  path?: string;
  children?: { label: string; path: string }[];
  roles?: string[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" />, path: '/' },
  { label: 'Leads', icon: <Target className="h-5 w-5" />, path: '/leads' },
  { label: 'Customers', icon: <Users className="h-5 w-5" />, path: '/customers' },
  {
    label: 'Services',
    icon: <FileText className="h-5 w-5" />,
    children: [
      { label: 'All Services', path: '/services' },
      { label: 'Service Templates', path: '/service-templates' },
    ],
  },
  { label: 'Documents', icon: <FolderOpen className="h-5 w-5" />, path: '/documents' },
  { label: 'Commission', icon: <DollarSign className="h-5 w-5" />, path: '/commission' },
  { label: 'Finance', icon: <Receipt className="h-5 w-5" />, path: '/finance' },
  { label: 'Reports', icon: <BarChart3 className="h-5 w-5" />, path: '/reports' },
  { label: 'Users', icon: <UserCog className="h-5 w-5" />, path: '/users', roles: ['super_admin'] },
  { label: 'Admin Center', icon: <Shield className="h-5 w-5" />, path: '/admin', roles: ['super_admin'] },
  { label: 'Settings', icon: <Settings className="h-5 w-5" />, path: '/settings', roles: ['super_admin'] },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSettings, setAiSettings] = useState({ name: 'Believe Genie AI', url: 'https://chatgpt.com/g/g-69ca64dfcf688191b3f500364e2d7c29-believe-digital-smart-assistant', enabled: true });

  useEffect(() => {
    supabase.from('settings').select('key, value').in('key', ['ai_name', 'ai_url', 'ai_enabled']).then(({ data }) => {
      if (data) {
        const map = Object.fromEntries(data.map((s: any) => [s.key, s.value]));
        setAiSettings({
          name: map.ai_name || 'Believe Genie AI',
          url: map.ai_url || 'https://chatgpt.com/g/g-69ca64dfcf688191b3f500364e2d7c29-believe-digital-smart-assistant',
          enabled: map.ai_enabled !== 'false',
        });
      }
    });
  }, []);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  const toggleExpand = (label: string) => {
    setExpandedItems((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const filteredNavItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(user?.role || '');
  });

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const openWebsite = () => {
    window.open('https://bawri-online.odoo.com/', '_blank');
  };

  return (
    <div className={cn('min-h-screen bg-background', darkMode && 'dark')}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 h-screen w-64 transform border-r border-border bg-card transition-transform duration-200 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <button onClick={openWebsite} className="flex items-center gap-2 hover:opacity-80">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
              B
            </div>
            <span className="text-lg font-bold">Bawri Online</span>
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {filteredNavItems.map((item) => (
            <div key={item.label}>
              {item.children ? (
                <>
                  <button
                    onClick={() => toggleExpand(item.label)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                      item.children.some((c) => location.pathname === c.path) && 'bg-accent text-accent-foreground'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      {item.label}
                    </div>
                    {expandedItems.includes(item.label) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  {expandedItems.includes(item.label) && (
                    <div className="ml-6 space-y-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.path}
                          to={child.path}
                          className={cn(
                            'block rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground',
                            location.pathname === child.path && 'bg-accent text-accent-foreground font-medium'
                          )}
                          onClick={() => setSidebarOpen(false)}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to={item.path || '/'}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                    location.pathname === item.path && 'bg-primary text-primary-foreground'
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.icon}
                  {item.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <button
            onClick={openWebsite}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <ExternalLink className="h-5 w-5" />
            Visit Website
          </button>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/80 px-4 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Global search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-64 rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleDarkMode}
              className="rounded-md p-2 hover:bg-accent"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button className="relative rounded-md p-2 hover:bg-accent">
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-muted-foreground">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 md:p-6">{children}</main>
      </div>

      {/* Believe Genie AI Floating Button */}
      {aiSettings.enabled && (
        <button
          onClick={() => window.open(aiSettings.url, '_blank')}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-cyan-600 transition-all duration-200 hover:scale-105 active:scale-95"
          title={`Open ${aiSettings.name}`}
        >
          <Bot className="h-5 w-5" />
          <span className="hidden sm:inline">{aiSettings.name}</span>
        </button>
      )}
    </div>
  );
}

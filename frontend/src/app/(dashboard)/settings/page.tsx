'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  User, 
  Settings, 
  Shield, 
  Bell, 
  Globe, 
  Palette, 
  Database, 
  Key, 
  Moon, 
  Sun,
  Mail,
  Phone,
  Wifi,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle,
  Lock,
  Unlock,
  RefreshCw,
  Trash2,
  Edit,
  Plus,
  Eye,
  EyeOff,
  Wrench,
  Server,
  Zap,
  GitBranch,
  Users,
  ShieldCheck,
  FileText,
  Clock,
  Activity,
  BarChart,
  Layers,
  Terminal,
  HardDrive,
  Network,
  Cpu,
  MemoryStick,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useTheme } from 'next-themes';

const settingsSections = [
  { id: 'general', label: 'General', icon: Settings, description: 'Workspace name, timezone, language' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Email, push, and in-app preferences' },
  { id: 'appearance', label: 'Appearance', icon: Palette, description: 'Theme, density, sidebar behavior' },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield, description: '2FA, sessions, data export' },
  { id: 'integrations', label: 'Integrations', icon: Zap, description: 'n8n, Slack, CRM, webhooks' },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare, description: 'Sessions, QR codes, templates' },
  { id: 'backup', label: 'Backup & Restore', icon: Database, description: 'Automated backups, manual export/import' },
  { id: 'advanced', label: 'Advanced', icon: Wrench, description: 'API keys, rate limits, feature flags' },
];

const timezoneOptions = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'GMT/BST' },
  { value: 'Europe/Paris', label: 'CET/CEST' },
  { value: 'Asia/Tokyo', label: 'JST' },
  { value: 'Asia/Singapore', label: 'SGT' },
  { value: 'Australia/Sydney', label: 'AEDT/AEST' },
];

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'pt', label: 'Português' },
  { value: 'it', label: 'Italiano' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh', label: '中文' },
];

const densityOptions = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
  { value: 'spacious', label: 'Spacious' },
];

const sidebarOptions = [
  { value: 'expanded', label: 'Always Expanded' },
  { value: 'collapsed', label: 'Always Collapsed' },
  { value: 'auto', label: 'Auto (Hover to Expand)' },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = React.useState('general');
  const [settings, setSettings] = React.useState({
    // General
    workspaceName: 'Acme Corporation',
    workspaceSlug: 'acme-corp',
    timezone: 'UTC',
    language: 'en',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    inAppNotifications: true,
    conversationAssigned: true,
    conversationMentioned: true,
    broadcastCompleted: true,
    dailyDigest: false,
    weeklyReport: true,
    // Appearance
    theme: 'system',
    density: 'comfortable',
    sidebarBehavior: 'auto',
    animations: true,
    compactMode: false,
    // Privacy & Security
    twoFactorEnabled: false,
    sessionTimeout: 30,
    apiKeyRotation: 90,
    dataRetention: 365,
    gdprCompliance: true,
    // Integrations
    n8nUrl: 'http://n8n:5678',
    n8nApiKey: '••••••••••••••••',
    slackWebhook: '',
    crmWebhook: '',
    // WhatsApp
    openwaUrl: 'http://openwa:3000',
    autoReconnect: true,
    mediaAutoDownload: true,
    // Backup
    autoBackup: true,
    backupFrequency: 'daily',
    backupRetention: 30,
    // Advanced
    rateLimit: 100,
    webhookTimeout: 30,
    maxMessageLength: 4096,
    enableFeatureFlags: true,
  });

  const [show2FAModal, setShow2FAModal] = React.useState(false);
  const [showExportModal, setShowExportModal] = React.useState(false);
  const [showImportModal, setShowImportModal] = React.useState(false);
  const [showDangerZone, setShowDangerZone] = React.useState(false);

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    setShowExportModal(true);
  };

  const handleImport = async () => {
    setShowImportModal(true);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Settings</h1>
          <Badge variant="secondary">v1.0.0</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
          <Button variant="outline" size="sm" onClick={handleImport}>
            <Upload className="h-4 w-4 mr-2" />
            Import Data
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 border-r border-border bg-card flex flex-col">
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {settingsSections.map((section) => (
              <Button
                key={section.id}
                variant={activeTab === section.id ? 'default' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3 text-left',
                  activeTab === section.id && 'bg-primary text-primary-foreground'
                )}
                onClick={() => setActiveTab(section.id)}
              >
                <section.icon className="h-4 w-4 flex-shrink-0" />
                <div className="flex-1 text-left">
                  <p className="font-medium">{section.label}</p>
                  <p className="text-xs opacity-70">{section.description}</p>
                </div>
              </Button>
            ))}
          </nav>
          <div className="p-4 border-t border-border">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Version</span>
              <span className="font-mono">1.0.0-beta.1</span>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground mt-1">
              <span>Environment</span>
              <Badge variant="secondary">Development</Badge>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          {activeTab === 'general' && (
            <Tabs defaultValue="workspace" className="space-y-6">
              <TabsList>
                <TabsTrigger value="workspace">Workspace</TabsTrigger>
                <TabsTrigger value="localization">Localization</TabsTrigger>
                <TabsTrigger value="branding">Branding</TabsTrigger>
              </TabsList>

              <TabsContent value="workspace" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Workspace Information</CardTitle>
                    <CardDescription>Basic information about your workspace</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="workspaceName">Workspace Name</Label>
                        <Input 
                          id="workspaceName" 
                          value={settings.workspaceName} 
                          onChange={e => updateSetting('workspaceName', e.target.value)} 
                        />
                      </div>
                      <div>
                        <Label htmlFor="workspaceSlug">Workspace Slug</Label>
                        <Input 
                          id="workspaceSlug" 
                          value={settings.workspaceSlug} 
                          onChange={e => updateSetting('workspaceSlug', e.target.value)} 
                          disabled
                        />
                        <p className="text-sm text-muted-foreground mt-1">Cannot be changed after creation</p>
                      </div>
                    </div>
                    <Button onClick={() => {}}>Save Changes</Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Localization</CardTitle>
                    <CardDescription>Date, time, and number format preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-4">
                      <div>
                        <Label htmlFor="timezone">Timezone</Label>
                        <Select value={settings.timezone} onValueChange={v => updateSetting('timezone', v)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select timezone" />
                          </SelectTrigger>
                          <SelectContent>
                            {timezoneOptions.map(tz => (
                              <SelectItem key={tz.value} value={tz.value}>{tz.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="language">Language</Label>
                        <Select value={settings.language} onValueChange={v => updateSetting('language', v)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                          <SelectContent>
                            {languageOptions.map(lang => (
                              <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="dateFormat">Date Format</Label>
                        <Select value={settings.dateFormat} onValueChange={v => updateSetting('dateFormat', v)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (US)</SelectItem>
                            <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (EU)</SelectItem>
                            <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (ISO)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="timeFormat">Time Format</Label>
                        <Select value={settings.timeFormat} onValueChange={v => updateSetting('timeFormat', v)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="12h">12 Hour (1:30 PM)</SelectItem>
                            <SelectItem value="24h">24 Hour (13:30)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button onClick={() => {}}>Save Localization</Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="localization" className="space-y-6">
                <p className="text-muted-foreground">Localization settings moved to General > Localization tab</p>
              </TabsContent>

              <TabsContent value="branding" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Branding</CardTitle>
                    <CardDescription>Customize your workspace appearance</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label>Logo (Light)</Label>
                        <Input type="file" accept="image/*" />
                        <p className="text-sm text-muted-foreground mt-1">SVG or PNG, max 200x60px</p>
                      </div>
                      <div>
                        <Label>Logo (Dark)</Label>
                        <Input type="file" accept="image/*" />
                        <p className="text-sm text-muted-foreground mt-1">SVG or PNG, max 200x60px</p>
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div>
                        <Label>Primary Color</Label>
                        <Input type="color" value="#3B82F6" />
                      </div>
                      <div>
                        <Label>Secondary Color</Label>
                        <Input type="color" value="#64748B" />
                      </div>
                      <div>
                        <Label>Accent Color</Label>
                        <Input type="color" value="#22C55E" />
                      </div>
                    </div>
                    <Button onClick={() => {}}>Save Branding</Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
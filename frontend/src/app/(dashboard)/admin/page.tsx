'use client';

import * as React from 'react';
import { cn, formatRelativeTime, formatPhoneNumber } from '@/lib/utils';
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
  MoreVertical,
  Play,
  Pause,
  Copy,
  Filter,
  Search,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Calendar,
  Send,
  Megaphone,
  MoreVertical,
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const mockSessions = [
  { id: '1', name: 'Main Session', phoneNumber: '+15550123', status: 'CONNECTED', lastConnected: '2 min ago', device: 'Chrome 120 / macOS' },
  { id: '2', name: 'Support Bot', phoneNumber: '+15550124', status: 'CONNECTED', lastConnected: '1 hour ago', device: 'Chrome 120 / Ubuntu' },
  { id: '3', name: 'Marketing', phoneNumber: '+15550125', status: 'QR_CODE', lastConnected: 'Never', device: '-' },
  { id: '4', name: 'Sales Team', phoneNumber: '+15550126', status: 'DISCONNECTED', lastConnected: '3 days ago', device: 'Chrome 119 / Windows' },
];

const mockUsers = [
  { id: '1', name: 'John Admin', email: 'john@acme.com', role: 'OWNER', status: 'ACTIVE', lastLogin: '2 min ago', avatar: 'JA' },
  { id: '2', name: 'Sarah Smith', email: 'sarah@acme.com', role: 'ADMIN', status: 'ACTIVE', lastLogin: '1 hour ago', avatar: 'SS' },
  { id: '3', name: 'Mike Chen', email: 'mike@acme.com', role: 'SUPERVISOR', status: 'ACTIVE', lastLogin: '3 hours ago', avatar: 'MC' },
  { id: '4', name: 'Emily Davis', email: 'emily@acme.com', role: 'AGENT', status: 'ACTIVE', lastLogin: '5 min ago', avatar: 'ED' },
  { id: '5', name: 'Alex Rivera', email: 'alex@acme.com', role: 'AGENT', status: 'INACTIVE', lastLogin: '2 days ago', avatar: 'AR' },
  { id: '6', name: 'Jordan Kim', email: 'jordan@acme.com', role: 'VIEWER', status: 'ACTIVE', lastLogin: '1 day ago', avatar: 'JK' },
];

const mockAuditLogs = [
  { id: '1', user: 'John Admin', action: 'Created workflow', resource: 'Welcome Flow', timestamp: '2 min ago', ip: '192.168.1.1' },
  { id: '2', user: 'Sarah Smith', action: 'Updated workspace settings', resource: 'General', timestamp: '15 min ago', ip: '192.168.1.2' },
  { id: '3', user: 'Mike Chen', action: 'Sent broadcast', resource: 'Black Friday Sale', timestamp: '1 hour ago', ip: '192.168.1.3' },
  { id: '4', user: 'Emily Davis', action: 'Assigned conversation', resource: 'Conv #1234', timestamp: '3 hours ago', ip: '192.168.1.4' },
  { id: '5', user: 'John Admin', action: 'Invited user', resource: 'alex@acme.com', timestamp: '1 day ago', ip: '192.168.1.1' },
];

const mockWebhookEvents = [
  { id: '1', type: 'message.received', session: 'Main Session', status: 'processed', timestamp: '1 min ago' },
  { id: '2', type: 'message.sent', session: 'Support Bot', status: 'processed', timestamp: '2 min ago' },
  { id: '3', type: 'session.status', session: 'Marketing', status: 'failed', error: 'Connection timeout', timestamp: '5 min ago' },
  { id: '4', type: 'contact.new', session: 'Main Session', status: 'processed', timestamp: '10 min ago' },
  { id: '5', type: 'message.ack', session: 'Support Bot', status: 'processed', timestamp: '15 min ago' },
];

const mockSystemHealth = {
  cpu: 23,
  memory: 45,
  disk: 67,
  network: 12,
  uptime: '15 days 4 hours',
  version: '1.0.0-beta.1',
  nodeVersion: '20.11.0',
  database: { status: 'healthy', connections: 12, maxConnections: 100 },
  redis: { status: 'healthy', connectedClients: 5, memoryUsed: '45 MB' },
  openwa: { status: 'healthy', activeSessions: 2, totalSessions: 4 },
  n8n: { status: 'healthy', activeWorkflows: 6, queueSize: 0 },
};

export default function AdminPage() {
  const [activeTab, setActiveTab] = React.useState('overview');
  const [showInviteModal, setShowInviteModal] = React.useState(false);
  const [newUser, setNewUser] = React.useState({ email: '', role: 'AGENT', firstName: '', lastName: '' });
  const [editingUser, setEditingUser] = React.useState<any>(null);

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Admin Panel</h1>
          <Badge variant="secondary">Workspace Admin</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {}}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Download className="h-4 w-4 mr-2" />
            Export Logs
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 border-r border-border bg-card flex flex-col">
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart },
              { id: 'users', label: 'User Management', icon: Users },
              { id: 'sessions', label: 'WhatsApp Sessions', icon: MessageSquare },
              { id: 'webhooks', label: 'Webhook Events', icon: Zap },
              { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
              { id: 'system', label: 'System Health', icon: Activity },
              { id: 'integrations', label: 'Integrations', icon: Layers },
              { id: 'settings', label: 'Admin Settings', icon: Settings },
            ].map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3 text-left',
                  activeTab === tab.id && 'bg-primary text-primary-foreground'
                )}
                onClick={() => setActiveTab(tab.id)}
              >
                <tab.icon className="h-4 w-4 flex-shrink-0" />
                <span>{tab.label}</span>
              </Button>
            ))}
          </nav>
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-sm font-medium text-green-600">All systems operational</span>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Users</p>
                        <p className="text-3xl font-bold">6</p>
                      </div>
                      <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
                        <Users className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Active Sessions</p>
                        <p className="text-3xl font-bold">2/4</p>
                      </div>
                      <div className="p-3 bg-green-100 text-green-600 rounded-full">
                        <MessageSquare className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Active Workflows</p>
                        <p className="text-3xl font-bold">6</p>
                      </div>
                      <div className="p-3 bg-purple-100 text-purple-600 rounded-full">
                        <GitBranch className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Webhook Events (1h)</p>
                        <p className="text-3xl font-bold">142</p>
                      </div>
                      <div className="p-3 bg-orange-100 text-orange-600 rounded-full">
                        <Zap className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>System Health</CardTitle>
                    <CardDescription>Real-time system metrics</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">CPU Usage</p>
                        <p className="text-2xl font-bold">{mockSystemHealth.cpu}%</p>
                        <Progress value={mockSystemHealth.cpu} className="h-2 mt-2" />
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Memory</p>
                        <p className="text-2xl font-bold">{mockSystemHealth.memory}%</p>
                        <Progress value={mockSystemHealth.memory} className="h-2 mt-2" />
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Disk</p>
                        <p className="text-2xl font-bold">{mockSystemHealth.disk}%</p>
                        <Progress value={mockSystemHealth.disk} className="h-2 mt-2" />
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Network</p>
                        <p className="text-2xl font-bold">{mockSystemHealth.network}%</p>
                        <Progress value={mockSystemHealth.network} className="h-2 mt-2" />
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Uptime</p>
                        <p className="text-xl font-bold font-mono">{mockSystemHealth.uptime}</p>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Version</p>
                        <p className="text-xl font-bold font-mono">{mockSystemHealth.version}</p>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Node.js</p>
                        <p className="text-xl font-bold font-mono">{mockSystemHealth.nodeVersion}</p>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">OpenWA Sessions</p>
                        <p className="text-xl font-bold font-mono">{mockSystemHealth.openwa.activeSessions}/{mockSystemHealth.openwa.totalSessions}</p>
                      </div>
                    </div>
                    <Separator className="my-2" />
                    <div className="grid gap-4 md:grid-cols-4">
                      <ServiceStatusCard 
                        name="PostgreSQL" 
                        status={mockSystemHealth.database.status} 
                        details={`${mockSystemHealth.database.connections}/${mockSystemHealth.database.maxConnections}`} 
                        icon={Database}
                      />
                      <ServiceStatusCard 
                        name="Redis" 
                        status={mockSystemHealth.redis.status} 
                        details={`${mockSystemHealth.redis.connectedClients} clients, ${mockSystemHealth.redis.memoryUsed}`} 
                        icon={HardDrive}
                      />
                      <ServiceStatusCard 
                        name="OpenWA" 
                        status={mockSystemHealth.openwa.status} 
                        details={`${mockSystemHealth.openwa.activeSessions}/${mockSystemHealth.openwa.totalSessions} sessions`} 
                        icon={Phone}
                      />
                      <ServiceStatusCard 
                        name="n8n" 
                        status={mockSystemHealth.n8n.status} 
                        details={`${mockSystemHealth.n8n.activeWorkflows} workflows, ${mockSystemHealth.n8n.queueSize} queued`} 
                        icon={GitBranch}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest admin actions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {mockAuditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <ShieldCheck className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{log.user}</p>
                              <p className="text-sm text-muted-foreground">{log.action} • {log.resource}</p>
                            </div>
                          </div>
                          <div className="text-right text-sm text-muted-foreground">
                            <p>{log.timestamp}</p>
                            <p className="font-mono text-xs">{log.ip}</p>
                          </div>
                        </div>
                      ))}
                    <Button variant="outline" className="w-full mt-2" onClick={() => setActiveTab('audit')}>
                      View All Audit Logs
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button className="w-full justify-start gap-3" onClick={() => setActiveTab('users')}>
                      <Plus className="h-4 w-4" />
                      Invite New User
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-3" onClick={() => setActiveTab('sessions')}>
                      <Plus className="h-4 w-4" />
                      Create WhatsApp Session
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-3" onClick={() => setActiveTab('integrations')}>
                      <Plus className="h-4 w-4" />
                      Configure Integration
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-3" onClick={() => setActiveTab('settings')}>
                      <Wrench className="h-4 w-4" />
                      Admin Settings
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>System Resources</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ResourceBar label="CPU" value={mockSystemHealth.cpu} color="blue" />
                    <ResourceBar label="Memory" value={mockSystemHealth.memory} color="green" />
                    <ResourceBar label="Disk" value={mockSystemHealth.disk} color="orange" />
                    <ResourceBar label="Network" value={mockSystemHealth.network} color="purple" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Active Alerts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-5 w-5 text-yellow-600" />
                          <div>
                            <p className="font-medium text-yellow-800">Disk usage above 65%</p>
                            <p className="text-sm text-yellow-700">Consider cleaning up old backups or increasing disk space</p>
                          </div>
                        </div>
                      </div>
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <div>
                            <p className="font-medium text-green-800">All services healthy</p>
                            <p className="text-sm text-green-700">All core services are running normally</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
          
          {activeTab === 'users' && (
            <UserManagementTab users={mockUsers} onInvite={() => setShowInviteModal(true)} onEdit={setEditingUser} />
          )}
          
          {activeTab === 'sessions' && (
            <SessionManagementTab sessions={mockSessions} />
          )}
          
          {activeTab === 'webhooks' && (
            <WebhookEventsTab events={mockWebhookEvents} />
          )}
          
          {activeTab === 'audit' && (
            <AuditLogsTab logs={mockAuditLogs} />
          )}
          
          {activeTab === 'system' && (
            <SystemHealthTab health={mockSystemHealth} />
          )}
          
          {activeTab === 'integrations' && (
            <IntegrationsTab />
          )}
          
          {activeTab === 'settings' && (
            <AdminSettingsTab />
          )}
        </main>
      </div>
    </div>
  );
}

function ResourceBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <Progress value={value} className="h-2" />
    </div>
  );
}

function ServiceStatusCard({ name, status, details, icon: Icon }: { name: string; status: string; details: string; icon: any }) {
  const isHealthy = status === 'healthy';
  return (
    <div className="p-4 bg-muted rounded-lg flex items-center gap-3">
      <div className={`p-2 rounded-full ${isHealthy ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="font-medium">{name}</p>
        <p className="text-sm text-muted-foreground">{details}</p>
      </div>
      <div className="ml-auto">
        <Badge variant={isHealthy ? 'default' : 'destructive'}>
          {isHealthy ? 'Healthy' : 'Unhealthy'}
        </Badge>
      </div>
    </div>
  );
}

function UserManagementTab({ users, onInvite, onEdit }: any) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">User Management</h2>
        <Button onClick={onInvite}>
          <Plus className="h-4 w-4 mr-2" />
          Invite User
        </Button>
      </div>
      <Card>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b">
                  <th className="pb-3 pr-4">User</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Last Login</th>
                  <th className="pb-3 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-medium text-primary">
                          {user.avatar}
                        </div>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.role === 'OWNER' ? 'default' : user.role === 'ADMIN' ? 'secondary' : user.role === 'SUPERVISOR' ? 'outline' : 'ghost'}>
                        {user.role}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {user.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{user.lastLogin}</td>
                    <td className="py-3 pr-4">
                      <Button variant="ghost" size="icon" onClick={() => {}}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SessionManagementTab({ sessions }: any) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">WhatsApp Sessions</h2>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Session
        </Button>
      </div>
      <Card>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b">
                  <th className="pb-3 pr-4">Session</th>
                  <th className="pb-3 pr-4">Phone</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Last Connected</th>
                  <th className="pb-3 pr-4">Device</th>
                  <th className="pb-3 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4 font-medium">{session.name}</td>
                    <td className="py-3 pr-4">{formatPhoneNumber(session.phoneNumber || '')}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={session.status === 'CONNECTED' ? 'default' : session.status === 'QR_CODE' ? 'secondary' : 'destructive'}>
                        {session.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{session.lastConnected}</td>
                    <td className="py-3 pr-4 text-muted-foreground text-sm">{session.device}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><RefreshCw className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function WebhookEventsTab({ events }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Webhook Events</h2>
      <Card>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b">
                  <th className="pb-3 pr-4">Event</th>
                  <th className="pb-3 pr-4">Session</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3 pr-4">Details</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4 font-mono text-sm">{event.type}</td>
                    <td className="py-3 pr-4">{event.session}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={event.status === 'processed' ? 'default' : 'destructive'}>
                        {event.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{event.timestamp}</td>
                    <td className="py-3 pr-4">
                      {event.error && (
                        <Button variant="ghost" size="sm" className="text-destructive">
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          {event.error}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AuditLogsTab({ logs }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Audit Logs</h2>
      <Card>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b">
                  <th className="pb-3 pr-4">User</th>
                  <th className="pb-3 pr-4">Action</th>
                  <th className="pb-3 pr-4">Resource</th>
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3 pr-4">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-3 pr-4 font-medium">{log.user}</td>
                    <td className="py-3 pr-4">{log.action}</td>
                    <td className="py-3 pr-4">{log.resource}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{log.timestamp}</td>
                    <td className="py-3 pr-4 font-mono text-sm text-muted-foreground">{log.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SystemHealthTab({ health }: any) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">System Health</h2>
      <Card>
        <CardHeader>
          <CardTitle>System Metrics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <MetricCard label="CPU" value={health.cpu} color="blue" icon={Cpu} />
            <MetricCard label="Memory" value={health.memory} color="green" icon={MemoryStick} />
            <MetricCard label="Disk" value={health.disk} color="orange" icon={HardDrive} />
            <MetricCard label="Network" value={health.network} color="purple" icon={Network} />
          </div>
          <Separator />
          <div className="grid gap-4 md:grid-cols-4">
            <ServiceCard name="PostgreSQL" status={health.database.status} details={`${health.database.connections}/${health.database.maxConnections}`} icon={Database} />
            <ServiceCard name="Redis" status={health.redis.status} details={`${health.redis.connectedClients} clients, ${health.redis.memoryUsed}`} icon={HardDrive} />
            <ServiceCard name="OpenWA" status={health.openwa.status} details={`${health.openwa.activeSessions}/${health.openwa.totalSessions} sessions`} icon={Phone} />
            <ServiceCard name="n8n" status={health.n8n.status} details={`${health.n8n.activeWorkflows} workflows, ${health.n8n.queueSize} queued`} icon={GitBranch} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function IntegrationsTab() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Integrations</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <IntegrationCard name="n8n" description="Workflow automation platform" status="connected" url="http://n8n:5678" icon={GitBranch} />
        <IntegrationCard name="Slack" description="Team notifications" status="disconnected" icon={Mail} />
        <IntegrationCard name="HubSpot CRM" description="Customer relationship management" status="disconnected" icon={Users} />
        <IntegrationCard name="Custom Webhook" description="Generic HTTP webhook endpoint" status="connected" url="https://api.example.com/webhook" icon={Zap} />
      </div>
    </div>
  );
}

function IntegrationCard({ name, description, status, url, icon: Icon }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold">{name}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          <Badge variant={status === 'connected' ? 'default' : 'secondary'}>
            {status === 'connected' ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>
        {url && (
          <p className="mt-4 text-sm font-mono text-muted-foreground truncate">{url}</p>
        )}
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm">Configure</Button>
          <Button variant={status === 'connected' ? 'destructive' : 'default'} size="sm">
            {status === 'connected' ? 'Disconnect' : 'Connect'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminSettingsTab() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Admin Settings</h2>
      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="rate-limits">Rate Limits</TabsTrigger>
          <TabsTrigger value="features">Feature Flags</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Rate Limit (requests/min)</Label>
                  <Input type="number" defaultValue="100" />
                </div>
                <div>
                  <Label>Webhook Timeout (seconds)</Label>
                  <Input type="number" defaultValue="30" />
                </div>
                <div>
                  <Label>Max Message Length</Label>
                  <Input type="number" defaultValue="4096" />
                </div>
                <div>
                  <Label>Session Timeout (minutes)</Label>
                  <Input type="number" defaultValue="30" />
                </div>
              </div>
              <Button>Save Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-muted-foreground">Require 2FA for all admin users</p>
                </div>
                <Switch checked={false} onCheckedChange={() => {}} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">API Key Rotation</p>
                  <p className="text-sm text-muted-foreground">Auto-rotate API keys every 90 days</p>
                </div>
                <Switch checked={true} onCheckedChange={() => {}} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Session Timeout</p>
                  <p className="text-sm text-muted-foreground">Auto-logout after 30 minutes of inactivity</p>
                </div>
                <Input type="number" defaultValue="30" className="w-24" />
              </div>
              <Button>Save Security Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rate-limits" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Rate Limiting</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">Configure rate limits for different API endpoints</p>
              <div className="space-y-4">
                {['API Requests', 'Webhook Delivery', 'Message Sending', 'Broadcast Sending', 'Contact Import'].map((endpoint) => (
                  <div key={endpoint} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{endpoint}</p>
                      <p className="text-sm text-muted-foreground">Default: 100 requests/minute</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input type="number" defaultValue="100" className="w-24" />
                      <span className="text-sm text-muted-foreground">req/min</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Feature Flags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { name: 'AI Agent', desc: 'Enable AI-powered chat agents', enabled: true },
                { name: 'Broadcast Campaigns', desc: 'Allow bulk message campaigns', enabled: true },
                { name: 'Voice Messages', desc: 'Support voice message sending/receiving', enabled: false },
                { name: 'Video Calls', desc: 'Enable WhatsApp video calling', enabled: false },
                { name: 'Payment Links', desc: 'Send payment links in chats', enabled: false },
                { name: 'Advanced Analytics', desc: 'Enable detailed analytics dashboards', enabled: true },
                { name: 'Custom Integrations', desc: 'Allow custom webhook integrations', enabled: true },
                { name: 'Multi-language', desc: 'Enable multi-language support', enabled: true },
              ].map((feature) => (
                <div key={feature.name} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium">{feature.name}</p>
                    <p className="text-sm text-muted-foreground">{feature.desc}</p>
                  </div>
                  <Switch checked={feature.enabled} onCheckedChange={() => {}} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MetricCard({ label, value, color, icon: Icon }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-3xl font-bold">{value}%</p>
            <Progress value={value} className="h-2 mt-2" />
          </div>
          <div className={`p-3 rounded-full bg-${color}-100 text-${color}-600`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ServiceCard({ name, status, details, icon: Icon }: any) {
  const isHealthy = status === 'healthy';
  return (
    <div className="p-4 bg-muted rounded-lg flex items-center gap-3">
      <div className={`p-2 rounded-full ${isHealthy ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="font-medium">{name}</p>
        <p className="text-sm text-muted-foreground">{details}</p>
      </div>
      <div className="ml-auto">
        <Badge variant={isHealthy ? 'default' : 'destructive'}>
          {isHealthy ? 'Healthy' : 'Unhealthy'}
        </Badge>
      </div>
    </div>
  );
}

function StatCard({ title, value, change, icon: Icon, color }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {change && (
              <p className="text-sm mt-1 flex items-center gap-1 text-green-600">
                <TrendingUp className="h-4 w-4" /> {change}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-full bg-${color}-100 text-${color}-600`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ChartCard({ title, children }: any) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-64">{children}</CardContent>
    </Card>
  );
}

function StatCard({ title, value, change, icon: Icon, color }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {change && (
              <p className="text-sm mt-1 flex items-center gap-1 text-green-600">
                <TrendingUp className="h-4 w-4" /> {change}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-full bg-${color}-100 text-${color}-600`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ChartCard({ title, children }: any) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-64">{children}</CardContent>
    </Card>
  );
}
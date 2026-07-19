'use client';

import * as React from 'react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Megaphone, 
  Send, 
  CheckCircle, 
  XCircle, 
  Calendar, 
  Download, 
  Upload, 
  AlertTriangle, 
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
import { formatPhoneNumber } from '@/lib/utils';

const mockBroadcasts = [
  {
    id: '1',
    name: 'Black Friday Sale 2024',
    description: 'Annual Black Friday promotion to all customers',
    status: 'COMPLETED',
    totalRecipients: 1250,
    sentCount: 1240,
    deliveredCount: 1198,
    readCount: 856,
    failedCount: 10,
    scheduledAt: '2024-11-29T09:00:00Z',
    startedAt: '2024-11-29T09:00:00Z',
    completedAt: '2024-11-29T09:15:00Z',
    templateId: 'tpl_black_friday_2024',
    segmentConfig: { tags: ['customer'], lifecycleStage: 'CUSTOMER' },
    createdAt: '2024-11-20T10:00:00Z',
  },
  {
    id: '2',
    name: 'New Feature Announcement',
    description: 'Announcing the new AI-powered chat features',
    status: 'SENDING',
    totalRecipients: 3200,
    sentCount: 1850,
    deliveredCount: 1720,
    readCount: 420,
    failedCount: 5,
    scheduledAt: '2024-12-15T14:00:00Z',
    startedAt: '2024-12-15T14:00:00Z',
    templateId: 'tpl_new_features',
    segmentConfig: { tags: ['qualified', 'customer'], hasConversation: true },
    createdAt: '2024-12-10T16:30:00Z',
  },
  {
    id: '3',
    name: 'Welcome Series - Week 1',
    description: 'First week welcome messages for new leads',
    status: 'SCHEDULED',
    totalRecipients: 450,
    sentCount: 0,
    deliveredCount: 0,
    readCount: 0,
    failedCount: 0,
    scheduledAt: '2024-12-20T10:00:00Z',
    templateId: 'tpl_welcome_week1',
    segmentConfig: { lifecycleStage: 'NEW', tags: ['welcome'] },
    createdAt: '2024-12-12T09:15:00Z',
  },
  {
    id: '4',
    name: 'Abandoned Cart Recovery',
    description: 'Follow-up for users who didn\'t complete purchase',
    status: 'DRAFT',
    totalRecipients: 0,
    sentCount: 0,
    deliveredCount: 0,
    readCount: 0,
    failedCount: 0,
    templateId: 'tpl_abandoned_cart',
    segmentConfig: { tags: ['cart_abandoned'] },
    createdAt: '2024-12-14T11:00:00Z',
  },
  {
    id: '5',
    name: 'Holiday Greetings 2024',
    description: 'Seasonal greetings to all opted-in contacts',
    status: 'COMPLETED',
    totalRecipients: 2100,
    sentCount: 2095,
    deliveredCount: 2080,
    readCount: 1650,
    failedCount: 15,
    scheduledAt: '2024-12-24T08:00:00Z',
    startedAt: '2024-12-24T08:00:00Z',
    completedAt: '2024-12-24T08:20:00Z',
    templateId: 'tpl_holiday_2024',
    segmentConfig: { isOptedIn: true },
    createdAt: '2024-12-10T14:00:00Z',
  },
];

const statusConfig = {
  DRAFT: { label: 'Draft', color: 'bg-gray-500', variant: 'outline' as const, icon: FileText },
  SCHEDULED: { label: 'Scheduled', color: 'bg-blue-500', variant: 'secondary' as const, icon: Calendar },
  SENDING: { label: 'Sending', color: 'bg-yellow-500', variant: 'default' as const, icon: Loader2 },
  COMPLETED: { label: 'Completed', color: 'bg-green-500', variant: 'default' as const, icon: CheckCircle2 },
  FAILED: { label: 'Failed', color: 'bg-red-500', variant: 'destructive' as const, icon: XCircle },
  CANCELLED: { label: 'Cancelled', color: 'bg-gray-500', variant: 'outline' as const, icon: X },
};

export default function BroadcastsPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterStatus, setFilterStatus] = React.useState<string>('all');
  const [activeTab, setActiveTab] = React.useState<'all' | 'drafts' | 'scheduled' | 'sending' | 'completed'>('all');
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);
  const [viewingBroadcast, setViewingBroadcast] = React.useState<any>(null);
  const [editingBroadcast, setEditingBroadcast] = React.useState<any>(null);

  const filteredBroadcasts = React.useMemo(() => {
    let result = mockBroadcasts;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(b => b.name.toLowerCase().includes(q) || b.description?.toLowerCase().includes(q));
    }
    if (filterStatus !== 'all') result = result.filter(b => b.status === filterStatus);
    if (activeTab !== 'all') result = result.filter(b => b.status.toLowerCase() === activeTab);
    return result;
  }, [searchQuery, filterStatus, activeTab]);

  const stats = React.useMemo(() => ({
    total: mockBroadcasts.length,
    drafts: mockBroadcasts.filter(b => b.status === 'DRAFT').length,
    scheduled: mockBroadcasts.filter(b => b.status === 'SCHEDULED').length,
    sending: mockBroadcasts.filter(b => b.status === 'SENDING').length,
    completed: mockBroadcasts.filter(b => b.status === 'COMPLETED').length,
    failed: mockBroadcasts.filter(b => b.status === 'FAILED').length,
    totalSent: mockBroadcasts.reduce((sum, b) => sum + b.sentCount, 0),
    totalDelivered: mockBroadcasts.reduce((sum, b) => sum + b.deliveredCount, 0),
    totalRead: mockBroadcasts.reduce((sum, b) => sum + b.readCount, 0),
  }), []);

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Broadcasts</h1>
          <Badge variant="secondary">{filteredBroadcasts.length} campaigns</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {}}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Broadcast
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>Create New Broadcast</DialogTitle>
                <DialogDescription>Set up a new WhatsApp broadcast campaign</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 p-4">
                <Tabs defaultValue="details" className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="audience">Audience</TabsTrigger>
                    <TabsTrigger value="message">Message</TabsTrigger>
                    <TabsTrigger value="schedule">Schedule</TabsTrigger>
                  </TabsList>
                  <TabsContent value="details">
                    <div className="space-y-4">
                      <div>
                        <Label>Campaign Name</Label>
                        <Input placeholder="e.g., Holiday Sale 2024" />
                      </div>
                      <div>
                        <Label>Description</Label>
                        <Textarea placeholder="Internal description..." rows={3} />
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="audience">
                    <div className="space-y-4">
                      <div>
                        <Label>Segment</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select segment" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all_customers">All Customers</SelectItem>
                            <SelectItem value="new_leads">New Leads</SelectItem>
                            <SelectItem value="qualified">Qualified Leads</SelectItem>
                            <SelectItem value="vip">VIP Customers</SelectItem>
                            <SelectItem value="custom">Custom Segment</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Estimated Recipients</Label>
                          <div className="text-2xl font-bold text-primary">1,250</div>
                        </div>
                        <div>
                          <Label>Opt-in Rate</Label>
                          <div className="text-2xl font-bold text-green-500">94%</div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="message">
                    <div className="space-y-4">
                      <div>
                        <Label>Template</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select WhatsApp template" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="tpl_black_friday">Black Friday Sale</SelectItem>
                            <SelectItem value="tpl_new_features">New Features</SelectItem>
                            <SelectItem value="tpl_welcome">Welcome Series</SelectItem>
                            <SelectItem value="tpl_holiday">Holiday Greetings</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Variables Preview</Label>
                        <div className="bg-muted p-4 rounded-lg text-sm">
                          <>
                            <p>Hello {{contact.name}},</p>
                            <p>Check out our amazing {{campaign.discount}}% off!</p>
                          </>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="schedule">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <Label>Send Immediately</Label>
                        <Input type="checkbox" />
                      </div>
                      <div>
                        <Label>Scheduled Date & Time</Label>
                        <Input type="datetime-local" />
                      </div>
                      <div className="flex items-center gap-4">
                        <Label>Timezone</Label>
                        <Select>
                          <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="UTC" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UTC">UTC</SelectItem>
                            <SelectItem value="EST">EST</SelectItem>
                            <SelectItem value="PST">PST</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
                  <Button onClick={() => { setShowCreateDialog(false); }}>Create Broadcast</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Campaigns</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Megaphone className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Sent</p>
                  <p className="text-2xl font-bold">{stats.totalSent.toLocaleString()}</p>
                </div>
                <Send className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Delivered</p>
                  <p className="text-2xl font-bold text-green-500">{stats.totalDelivered.toLocaleString()}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Read Rate</p>
                  <p className="text-2xl font-bold text-purple-500">{(stats.totalDelivered > 0 ? (stats.totalRead / stats.totalDelivered * 100).toFixed(1) : 0)}%</p>
                </div>
                <Eye className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Drafts</p>
                  <p className="text-2xl font-bold">{stats.drafts}</p>
                </div>
                <FileText className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Scheduled</p>
                  <p className="text-2xl font-bold text-blue-500">{stats.scheduled}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Sending</p>
                  <p className="text-2xl font-bold text-yellow-500">{stats.sending}</p>
                </div>
                <Loader2 className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-500">{stats.completed}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search broadcasts..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="SENDING">Sending</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex gap-1">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="drafts">Drafts</TabsTrigger>
                <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                <TabsTrigger value="sending">Sending</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBroadcasts.map(broadcast => {
            const status = statusConfig[broadcast.status];
            const Icon = status.icon;
            const progress = broadcast.totalRecipients > 0 ? (broadcast.sentCount / broadcast.totalRecipients) * 100 : 0;
            const deliveryRate = broadcast.sentCount > 0 ? (broadcast.deliveredCount / broadcast.sentCount) * 100 : 0;
            const readRate = broadcast.deliveredCount > 0 ? (broadcast.readCount / broadcast.deliveredCount) * 100 : 0;

            return (
              <Card key={broadcast.id} className="relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: status.color }} />
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{broadcast.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={status.variant} className="capitalize flex items-center gap-1">
                          <Icon className="h-3 w-3" /> {status.label}
                        </Badge>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewingBroadcast(broadcast)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Copy className="mr-2 h-4 w-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {broadcast.status === 'SCHEDULED' && (
                          <>
                            <DropdownMenuItem>
                              <Play className="mr-2 h-4 w-4" />
                              Send Now
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Calendar className="mr-2 h-4 w-4" />
                              Reschedule
                            </DropdownMenuItem>
                          </>
                        )}
                        {broadcast.status === 'SENDING' && (
                          <DropdownMenuItem>
                            <Pause className="mr-2 h-4 w-4" />
                            Pause
                          </DropdownMenuItem>
                        )}
                        {broadcast.status === 'DRAFT' && (
                          <DropdownMenuItem>
                            <Calendar className="mr-2 h-4 w-4" />
                            Schedule
                          </DropdownMenuItem>
                        )}
                        {broadcast.status === 'SENDING' && (
                          <DropdownMenuItem>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Retry Failed
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                          <BarChart className="mr-2 h-4 w-4" />
                          View Analytics
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  {broadcast.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{broadcast.description}</p>
                  )}
                  
                  <div className="space-y-3 mb-4">
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 bg-muted rounded-lg">
                        <p className="text-2xl font-bold text-primary">{broadcast.totalRecipients}</p>
                        <p className="text-xs text-muted-foreground">Recipients</p>
                      </div>
                      <div className="p-2 bg-muted rounded-lg">
                        <p className="text-2xl font-bold text-blue-500">{broadcast.sentCount}</p>
                        <p className="text-xs text-muted-foreground">Sent</p>
                      </div>
                      <div className="p-2 bg-muted rounded-lg">
                        <p className="text-2xl font-bold text-green-500">{broadcast.deliveredCount}</p>
                        <p className="text-xs text-muted-foreground">Delivered</p>
                      </div>
                      <div className="p-2 bg-muted rounded-lg">
                        <p className="text-2xl font-bold text-purple-500">{broadcast.readCount}</p>
                        <p className="text-xs text-muted-foreground">Read</p>
                      </div>
                    </div>
                    
                    {broadcast.status === 'SENDING' && (
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Sending progress</span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                    )}
                    
                    {broadcast.status === 'COMPLETED' && (
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="p-2 bg-green-50 rounded-lg">
                          <p className="text-muted-foreground">Delivery Rate</p>
                          <p className="font-bold text-green-600">{deliveryRate.toFixed(1)}%</p>
                        </div>
                        <div className="p-2 bg-purple-50 rounded-lg">
                          <p className="text-muted-foreground">Read Rate</p>
                          <p className="font-bold text-purple-600">{readRate.toFixed(1)}%</p>
                        </div>
                      </div>
                    )}
                    
                    {broadcast.failedCount > 0 && (
                      <div className="p-2 bg-red-50 rounded-lg text-sm text-red-600 flex items-center gap-2">
                        <XCircle className="h-4 w-4" />
                        <span>{broadcast.failedCount} failed deliveries</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Created: {formatRelativeTime(broadcast.createdAt)}
                    </span>
                    {broadcast.scheduledAt && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Scheduled: {formatRelativeTime(broadcast.scheduledAt)}
                      </span>
                    )}
                    {broadcast.status === 'SENDING' && broadcast.startedAt && (
                      <span className="flex items-center gap-1">
                        <Send className="h-3.5 w-3.5" />
                        Started: {formatRelativeTime(broadcast.startedAt)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                    {broadcast.status === 'DRAFT' && (
                      <>
                        <Button size="sm" className="flex-1" onClick={() => {}}>
                          <Calendar className="h-4 w-4 mr-2" />
                          Schedule
                        </Button>
                        <Button variant="destructive" size="sm" className="flex-1" onClick={() => {}}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </Button>
                      </>
                    )}
                    {broadcast.status === 'SCHEDULED' && (
                      <>
                        <Button size="sm" className="flex-1" onClick={() => {}}>
                          <Play className="h-4 w-4 mr-2" />
                          Send Now
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <Calendar className="h-4 w-4 mr-2" />
                          Reschedule
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </>
                    )}
                    {broadcast.status === 'SENDING' && (
                      <>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <Pause className="h-4 w-4 mr-2" />
                          Pause
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Retry Failed
                        </Button>
                        <Button variant="destructive" size="sm" className="flex-1" onClick={() => {}}>
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </>
                    )}
                    {broadcast.status === 'COMPLETED' && (
                      <>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => setViewingBroadcast(broadcast)}>
                          <BarChart className="h-4 w-4 mr-2" />
                          Analytics
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                          <FileText className="h-4 w-4 mr-2" />
                          Export Report
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredBroadcasts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Megaphone className="h-16 w-16 mb-4 opacity-30" />
            <h3 className="text-xl font-medium mb-2">No broadcasts found</h3>
            <p className="text-center max-w-md">Create your first broadcast campaign or adjust your filters</p>
            <Button className="mt-4" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Broadcast
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
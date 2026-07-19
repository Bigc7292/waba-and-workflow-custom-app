'use client';

import * as React from 'react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Search, 
  MoreVertical, 
  Plus, 
  Play, 
  Pause, 
  Edit, 
  Trash2, 
  Copy,
  Eye,
  Zap,
  Clock,
  BarChart,
  Settings,
  Filter,
  ChevronDown,
  GitBranch,
  Workflow,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface Workflow {
  id: string;
  name: string;
  description?: string;
  triggerType: string;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ERROR';
  lastRunAt?: string;
  nextRunAt?: string;
  n8nWorkflowId?: string;
}

const mockWorkflows: Workflow[] = [
  {
    id: '1',
    name: 'Welcome Flow',
    description: 'Auto-reply to first-time contacts with welcome message',
    triggerType: 'message.received',
    status: 'ACTIVE',
    lastRunAt: '2 min ago',
    nextRunAt: undefined,
    n8nWorkflowId: 'wf_welcome_001',
  },
  {
    id: '2',
    name: 'Lead Qualification Bot',
    description: 'AI-powered lead scoring and routing to sales agents',
    triggerType: 'message.received',
    status: 'ACTIVE',
    lastRunAt: '15 min ago',
    nextRunAt: undefined,
    n8nWorkflowId: 'wf_lead_qual_002',
  },
  {
    id: '3',
    name: 'Agent Handoff',
    description: 'Transfer conversation to human agent on keyword',
    triggerType: 'keyword:agent',
    status: 'ACTIVE',
    lastRunAt: '1 hour ago',
    nextRunAt: undefined,
    n8nWorkflowId: 'wf_handoff_003',
  },
  {
    id: '4',
    name: 'Broadcast Follow-up',
    description: 'Send follow-up sequence after broadcast read',
    triggerType: 'message.ack',
    status: 'PAUSED',
    lastRunAt: '2 days ago',
    nextRunAt: 'Tomorrow 10:00',
    n8nWorkflowId: 'wf_broadcast_fu_004',
  },
  {
    id: '5',
    name: 'FAQ Bot',
    description: 'Answer common questions from knowledge base',
    triggerType: 'message.received',
    status: 'DRAFT',
    lastRunAt: undefined,
    nextRunAt: undefined,
    n8nWorkflowId: 'wf_faq_005',
  },
  {
    id: '6',
    name: 'Opt-in Manager',
    description: 'Handle WhatsApp opt-in/out compliance',
    triggerType: 'message.received',
    status: 'ACTIVE',
    lastRunAt: '30 min ago',
    nextRunAt: undefined,
    n8nWorkflowId: 'wf_optin_006',
  },
];

const statusConfig = {
  ACTIVE: { label: 'Active', color: 'bg-green-500', variant: 'default' as const },
  PAUSED: { label: 'Paused', color: 'bg-yellow-500', variant: 'secondary' as const },
  DRAFT: { label: 'Draft', color: 'bg-gray-500', variant: 'outline' as const },
  ERROR: { label: 'Error', color: 'bg-red-500', variant: 'destructive' as const },
};

const triggerTypes = [
  { value: 'message.received', label: 'Message Received' },
  { value: 'message.sent', label: 'Message Sent' },
  { value: 'chat.new', label: 'New Chat' },
  { value: 'contact.new', label: 'New Contact' },
  { value: 'schedule', label: 'Scheduled' },
  { value: 'webhook', label: 'Webhook' },
  { value: 'keyword', label: 'Keyword Match' },
];

export default function WorkflowsPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterStatus, setFilterStatus] = React.useState<string>('all');
  const [filterTrigger, setFilterTrigger] = React.useState<string>('all');
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);
  const [editingWorkflow, setEditingWorkflow] = React.useState<any>(null);
  const [newWorkflow, setNewWorkflow] = React.useState({
    name: '',
    description: '',
    triggerType: 'message.received',
    triggerConfig: {},
  });

  const filteredWorkflows = React.useMemo(() => {
    let result = mockWorkflows;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(w => w.name.toLowerCase().includes(q) || w.description?.toLowerCase().includes(q));
    }
    if (filterStatus !== 'all') result = result.filter(w => w.status === filterStatus);
    if (filterTrigger !== 'all') result = result.filter(w => w.triggerType === filterTrigger);
    return result;
  }, [searchQuery, filterStatus, filterTrigger]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Workflows</h1>
          <Badge variant="secondary">{filteredWorkflows.length} workflows</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Zap className="h-4 w-4 mr-2" />
            Sync from n8n
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Workflow
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Workflow</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 p-4">
                <div>
                  <Label>Name</Label>
                  <Input value={newWorkflow.name} onChange={e => setNewWorkflow({...newWorkflow, name: e.target.value})} placeholder="My Workflow" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={newWorkflow.description} onChange={e => setNewWorkflow({...newWorkflow, description: e.target.value})} placeholder="What does this workflow do?" rows={3} />
                </div>
                <div>
                  <Label>Trigger Type</Label>
                  <Select value={newWorkflow.triggerType} onValueChange={v => setNewWorkflow({...newWorkflow, triggerType: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select trigger" />
                    </SelectTrigger>
                    <SelectContent>
                      {triggerTypes.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
                  <Button onClick={() => { console.log('Create', newWorkflow); setShowCreateDialog(false); }}>Create Workflow</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex-1 p-6">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search workflows..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="PAUSED">Paused</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="ERROR">Error</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterTrigger} onValueChange={setFilterTrigger}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Triggers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Triggers</SelectItem>
                  {triggerTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredWorkflows.map(workflow => {
            const status = statusConfig[workflow.status];
            return (
              <Card key={workflow.id} className="relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: status.color }} />
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{workflow.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={status.variant} className="capitalize">{status.label}</Badge>
                        <Badge variant="outline" className="text-xs">{workflow.triggerType}</Badge>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditingWorkflow(workflow)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Eye className="mr-2 h-4 w-4" />
                          View in n8n
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Copy className="mr-2 h-4 w-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {workflow.status === 'ACTIVE' ? (
                          <DropdownMenuItem onClick={() => {}}>
                            <Pause className="mr-2 h-4 w-4" />
                            Pause
                          </DropdownMenuItem>
                        ) : workflow.status === 'PAUSED' ? (
                          <DropdownMenuItem onClick={() => {}}>
                            <Play className="mr-2 h-4 w-4" />
                            Resume
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem onClick={() => {}}>
                          <BarChart className="mr-2 h-4 w-4" />
                          View Executions
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => {}}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  {workflow.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{workflow.description}</p>
                  )}
                  <div className="space-y-2 text-sm">
                    {workflow.lastRunAt && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>Last run: {workflow.lastRunAt}</span>
                      </div>
                    )}
                    {workflow.nextRunAt && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>Next run: {workflow.nextRunAt}</span>
                      </div>
                    )}
                    {workflow.n8nWorkflowId && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <GitBranch className="h-4 w-4" />
                        <span className="font-mono text-xs">{workflow.n8nWorkflowId}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                    {workflow.status === 'ACTIVE' ? (
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => {}}>
                        <Pause className="h-4 w-4 mr-2" />
                        Pause
                      </Button>
                    ) : workflow.status === 'PAUSED' ? (
                      <Button size="sm" className="flex-1" onClick={() => {}}>
                        <Play className="h-4 w-4 mr-2" />
                        Resume
                      </Button>
                    ) : workflow.status === 'DRAFT' ? (
                      <Button size="sm" className="flex-1" onClick={() => {}}>
                        <Play className="h-4 w-4 mr-2" />
                        Activate
                      </Button>
                    ) : (
                      <Button variant="destructive" size="sm" className="flex-1" onClick={() => {}}>
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        Fix Error
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => {}}>
                      <BarChart className="h-4 w-4 mr-2" />
                      Analytics
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredWorkflows.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <GitBranch className="h-16 w-16 mb-4 opacity-30" />
            <h3 className="text-xl font-medium mb-2">No workflows found</h3>
            <p className="text-center max-w-md">Create your first workflow or adjust your filters</p>
            <Button className="mt-4" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Workflow
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
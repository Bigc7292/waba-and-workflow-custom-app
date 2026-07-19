'use client';

import * as React from 'react';
import { cn, formatPhoneNumber, formatRelativeTime, getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Search, 
  MoreVertical, 
  Plus, 
  Download, 
  Upload, 
  Tag, 
  User, 
  Mail, 
  Phone, 
  Filter, 
  ChevronDown,
  Trash2,
  Edit,
  Eye,
  MessageSquare,
  Check,
  X,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Checkbox,
} from '@/components/ui/checkbox';

interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string;
  company?: string;
  avatarUrl?: string;
  tags: string[];
  lifecycleStage: string;
  isOptedIn: boolean;
  lastMessageAt?: string;
  createdAt: string;
}

const mockContacts: Contact[] = [
  {
    id: '1',
    name: 'John Smith',
    phoneNumber: '+15550123',
    email: 'john@example.com',
    company: 'Acme Corp',
    tags: ['lead', 'hot'],
    lifecycleStage: 'QUALIFIED',
    isOptedIn: true,
    lastMessageAt: '2 min ago',
    createdAt: '2024-01-15T10:30:00Z',
  },
  {
    id: '2',
    name: 'Maria Garcia',
    phoneNumber: '+15550124',
    email: 'maria@techstart.io',
    company: 'TechStart Inc',
    tags: ['support'],
    lifecycleStage: 'CUSTOMER',
    isOptedIn: true,
    lastMessageAt: '15 min ago',
    createdAt: '2024-01-10T14:20:00Z',
  },
  {
    id: '3',
    name: 'David Chen',
    phoneNumber: '+15550125',
    company: 'Global Solutions',
    tags: ['qualified'],
    lifecycleStage: 'QUALIFIED',
    isOptedIn: true,
    lastMessageAt: '1 hour ago',
    createdAt: '2024-01-05T09:15:00Z',
  },
  {
    id: '4',
    name: 'Sarah Johnson',
    phoneNumber: '+15550126',
    email: 'sarah@marketingpro.com',
    company: 'Marketing Pro',
    tags: ['new'],
    lifecycleStage: 'NEW',
    isOptedIn: false,
    lastMessageAt: undefined,
    createdAt: '2024-01-20T16:45:00Z',
  },
  {
    id: '5',
    name: 'Robert Williams',
    phoneNumber: '+15550127',
    company: 'Enterprise Ltd',
    tags: ['customer', 'vip'],
    lifecycleStage: 'CUSTOMER',
    isOptedIn: true,
    lastMessageAt: '3 days ago',
    createdAt: '2023-12-01T11:00:00Z',
  },
];

const lifecycleStages = [
  { value: 'NEW', label: 'New', color: 'bg-blue-500' },
  { value: 'CONTACTED', label: 'Contacted', color: 'bg-yellow-500' },
  { value: 'QUALIFIED', label: 'Qualified', color: 'bg-green-500' },
  { value: 'CUSTOMER', label: 'Customer', color: 'bg-purple-500' },
  { value: 'CHURNED', label: 'Churned', color: 'bg-red-500' },
];

const tags = ['lead', 'hot', 'support', 'qualified', 'new', 'customer', 'vip', 'enterprise', 'smb'];

export default function ContactsPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedContacts, setSelectedContacts] = React.useState<string[]>([]);
  const [filterStage, setFilterStage] = React.useState<string>('all');
  const [filterTags, setFilterTags] = React.useState<string[]>([]);
  const [filterOptedIn, setFilterOptedIn] = React.useState<'all' | 'true' | 'false'>('all');
  const [showAddDialog, setShowAddDialog] = React.useState(false);
  const [showImportDialog, setShowImportDialog] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<'name' | 'phone' | 'lastMessage' | 'created'>('lastMessage');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');

  const [newContact, setNewContact] = React.useState({
    name: '',
    phoneNumber: '',
    email: '',
    company: '',
    tags: [] as string[],
    lifecycleStage: 'NEW',
  });

  const filteredContacts = React.useMemo(() => {
    let result = mockContacts;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(q) ||
        c.phoneNumber.includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.company?.toLowerCase().includes(q)
      );
    }

    if (filterStage !== 'all') {
      result = result.filter(c => c.lifecycleStage === filterStage);
    }

    if (filterTags.length > 0) {
      result = result.filter(c => filterTags.every(t => c.tags.includes(t)));
    }

    if (filterOptedIn !== 'all') {
      result = result.filter(c => c.isOptedIn === (filterOptedIn === 'true'));
    }

    result.sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortBy) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'phone':
          aVal = a.phoneNumber;
          bVal = b.phoneNumber;
          break;
        case 'lastMessage':
          aVal = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
          bVal = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
          break;
        case 'created':
          aVal = new Date(a.createdAt).getTime();
          bVal = new Date(b.createdAt).getTime();
          break;
        default:
          return 0;
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });

    return result;
  }, [searchQuery, filterStage, filterTags, filterOptedIn, sortBy, sortOrder]);

  const handleBulkAction = (action: 'tag' | 'untag' | 'delete' | 'optIn' | 'optOut' | 'export') => {
    console.log('Bulk action:', action, selectedContacts);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Contacts</h1>
          <Badge variant="secondary">{filteredContacts.length} contacts</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowImportDialog(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Contact
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Contact</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Name</label>
                    <Input value={newContact.name} onChange={e => setNewContact({...newContact, name: e.target.value})} placeholder="Full name" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Phone Number</label>
                    <Input value={newContact.phoneNumber} onChange={e => setNewContact({...newContact, phoneNumber: e.target.value})} placeholder="+1 555 0123" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <Input type="email" value={newContact.email} onChange={e => setNewContact({...newContact, email: e.target.value})} placeholder="email@example.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Company</label>
                    <Input value={newContact.company} onChange={e => setNewContact({...newContact, company: e.target.value})} placeholder="Company name" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tags</label>
                  <div className="flex flex-wrap gap-2">
                    {tags.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        className={`px-3 py-1 rounded-full text-sm border transition-colors ${newContact.tags.includes(tag) ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'}`}
                        onClick={() => setNewContact({...newContact, tags: newContact.tags.includes(tag) ? newContact.tags.filter(t => t !== tag) : [...newContact.tags, tag]})}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Lifecycle Stage</label>
                  <Select value={newContact.lifecycleStage} onValueChange={v => setNewContact({...newContact, lifecycleStage: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                    <SelectContent>
                      {lifecycleStages.map(stage => (
                        <SelectItem key={stage.value} value={stage.value}>
                          <span className="flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${stage.color}`} />
                            {stage.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                  <Button onClick={() => { console.log('Add contact', newContact); setShowAddDialog(false); }}>Create Contact</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}
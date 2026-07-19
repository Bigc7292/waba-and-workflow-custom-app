'use client';

import * as React from 'react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  BarChart, 
  Users, 
  MessageSquare, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle, 
  XCircle,
  Calendar,
  Download,
  Filter,
  AlertTriangle,
  Send,
  Eye,
  Mail,
  Phone,
  Video,
  Zap,
  Star,
  Target,
  Activity,
  Send as SendIcon,
  Megaphone,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface MockAnalytics {
  overview: {
    totalConversations: number;
    totalMessages: number;
    avgResponseTime: string;
    resolutionRate: number;
    activeContacts: number;
    newLeadsThisWeek: number;
  };
  conversationVolume: Array<{ date: string; conversations: number; messages: number }>;
  messageVolume: Array<{ date: string; incoming: number; outgoing: number }>;
  messageTypes: Array<{ type: string; count: number; percentage: number }>;
  messageStatus: Array<{ status: string; count: number; percentage: number }>;
  agentPerformance: Array<{ name: string; conversations: number; messagesSent: number; avgResponseTime: string; resolutionRate: number; csat: number }>;
  broadcastPerformance: Array<{ name: string; sent: number; delivered: number; read: number; failed: number; deliveryRate: number; readRate: number }>;
  contactGrowth: Array<{ period: string; new: number; active: number; churned: number }>;
  contactStages: Array<{ stage: string; count: number; percentage: number; color: string }>;
  responseTimes: Array<{ hour: string; avg: number; count: number }>;
}

const mockAnalytics: MockAnalytics = {
  overview: {
    totalConversations: 1250,
    totalMessages: 18500,
    avgResponseTime: '4m 32s',
    resolutionRate: 87.5,
    activeContacts: 3200,
    newLeadsThisWeek: 45,
  },
  conversationVolume: [
    { date: 'Dec 9', conversations: 45, messages: 680 },
    { date: 'Dec 10', conversations: 52, messages: 720 },
    { date: 'Dec 11', conversations: 48, messages: 650 },
    { date: 'Dec 12', conversations: 61, messages: 890 },
    { date: 'Dec 13', conversations: 55, messages: 780 },
    { date: 'Dec 14', conversations: 42, messages: 590 },
    { date: 'Dec 15', conversations: 38, messages: 520 },
  ],
  messageVolume: [
    { date: 'Dec 9', incoming: 340, outgoing: 340 },
    { date: 'Dec 10', incoming: 380, outgoing: 340 },
    { date: 'Dec 11', incoming: 320, outgoing: 330 },
    { date: 'Dec 12', incoming: 450, outgoing: 440 },
    { date: 'Dec 13', incoming: 400, outgoing: 380 },
    { date: 'Dec 14', incoming: 300, outgoing: 290 },
    { date: 'Dec 15', incoming: 280, outgoing: 240 },
  ],
  messageTypes: [
    { type: 'TEXT', count: 12400, percentage: 67 },
    { type: 'IMAGE', count: 3200, percentage: 17 },
    { type: 'VIDEO', count: 850, percentage: 4.6 },
    { type: 'AUDIO', count: 1200, percentage: 6.5 },
    { type: 'DOCUMENT', count: 550, percentage: 3 },
    { type: 'LOCATION', count: 180, percentage: 1 },
    { type: 'CONTACT', count: 120, percentage: 0.6 },
  ],
  messageStatus: [
    { status: 'READ', count: 14800, percentage: 80 },
    { status: 'DELIVERED', count: 2800, percentage: 15 },
    { status: 'SENT', count: 600, percentage: 3.2 },
    { status: 'FAILED', count: 300, percentage: 1.6 },
    { status: 'PENDING', count: 0, percentage: 0 },
  ],
  agentPerformance: [
    { name: 'Sarah Johnson', conversations: 89, messagesSent: 1240, avgResponseTime: '2m 15s', resolutionRate: 92, csat: 4.8 },
    { name: 'Mike Chen', conversations: 76, messagesSent: 980, avgResponseTime: '3m 42s', resolutionRate: 88, csat: 4.5 },
    { name: 'Emily Davis', conversations: 72, messagesSent: 890, avgResponseTime: '4m 10s', resolutionRate: 85, csat: 4.3 },
    { name: 'Alex Rivera', conversations: 65, messagesSent: 750, avgResponseTime: '5m 05s', resolutionRate: 82, csat: 4.1 },
    { name: 'Jordan Kim', conversations: 58, messagesSent: 680, avgResponseTime: '3m 55s', resolutionRate: 90, csat: 4.7 },
  ],
  broadcastPerformance: [
    { name: 'Black Friday Sale', sent: 1240, delivered: 1198, read: 856, failed: 10, deliveryRate: 96.6, readRate: 71.4 },
    { name: 'New Feature Announcement', sent: 1850, delivered: 1720, read: 420, failed: 5, deliveryRate: 93.0, readRate: 24.4 },
    { name: 'Welcome Week 1', sent: 450, delivered: 435, read: 180, failed: 2, deliveryRate: 96.7, readRate: 41.4 },
    { name: 'Holiday Greetings 2024', sent: 2095, delivered: 2080, read: 1650, failed: 15, deliveryRate: 99.3, readRate: 79.3 },
  ],
  contactGrowth: [
    { period: 'Week 1', new: 120, active: 2800, churned: 15 },
    { period: 'Week 2', new: 95, active: 2850, churned: 20 },
    { period: 'Week 3', new: 130, active: 2920, churned: 12 },
    { period: 'Week 4', new: 110, active: 2980, churned: 18 },
    { period: 'Week 5', new: 85, active: 3020, churned: 22 },
    { period: 'Week 6', new: 140, active: 3100, churned: 10 },
  ],
  contactStages: [
    { stage: 'NEW', count: 1200, percentage: 38, color: 'bg-blue-500' },
    { stage: 'QUALIFIED', count: 850, percentage: 27, color: 'bg-yellow-500' },
    { stage: 'CUSTOMER', count: 950, percentage: 30, color: 'bg-green-500' },
    { stage: 'CHURNED', count: 150, percentage: 5, color: 'bg-red-500' },
  ],
  responseTimes: [
    { hour: '9 AM', avg: 1.8, count: 45 },
    { hour: '10 AM', avg: 2.1, count: 62 },
    { hour: '11 AM', avg: 2.4, count: 78 },
    { hour: '12 PM', avg: 2.8, count: 65 },
    { hour: '1 PM', avg: 3.2, count: 58 },
    { hour: '2 PM', avg: 2.9, count: 72 },
    { hour: '3 PM', avg: 2.5, count: 85 },
    { hour: '4 PM', avg: 2.3, count: 92 },
    { hour: '5 PM', avg: 2.1, count: 68 },
    { hour: '6 PM', avg: 2.7, count: 45 },
  ],
};

const colorStyles: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-600',
  green: 'bg-green-100 text-green-600',
  orange: 'bg-orange-100 text-orange-600',
  purple: 'bg-purple-100 text-purple-600',
  cyan: 'bg-cyan-100 text-cyan-600',
  red: 'bg-red-100 text-red-600',
  pink: 'bg-pink-100 text-pink-600',
  yellow: 'bg-yellow-100 text-yellow-600',
  amber: 'bg-amber-100 text-amber-600',
  gray: 'bg-gray-100 text-gray-600',
};

function StatCard({ title, value, change, icon: Icon, color }: { title: string; value: string | number; change?: string; icon: React.ComponentType<any>; color: string }) {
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
          <div className={`p-3 rounded-full ${colorStyles[color] || colorStyles.blue}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="h-64">{children}</CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = React.useState('7d');
  const [activeTab, setActiveTab] = React.useState<'overview' | 'conversations' | 'messages' | 'agents' | 'broadcasts' | 'contacts'>('overview');

  return (
    <div className="h-full flex flex-col">
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Analytics</h1>
          <Badge variant="secondary">Last 7 days</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Select value="7d" onValueChange={setDateRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 hours</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="custom">Custom range</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Tabs value="overview" onValueChange={setActiveTab} className="flex-1">
        <TabsList className="grid w-full grid-cols-6 p-4 border-b border-border">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="conversations">Conversations</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="agents">Agents</TabsTrigger>
          <TabsTrigger value="broadcasts">Broadcasts</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Conversations" value={mockAnalytics.overview.totalConversations.toLocaleString()} change="+12% vs last week" icon={MessageSquare} color="blue" />
            <StatCard title="Total Messages" value={mockAnalytics.overview.totalMessages.toLocaleString()} change="+8% vs last week" icon={SendIcon} color="green" />
            <StatCard title="Avg Response Time" value={mockAnalytics.overview.avgResponseTime} change="-15% vs last week" icon={Clock} color="orange" />
            <StatCard title="Resolution Rate" value={`${mockAnalytics.overview.resolutionRate}%`} change="+2.3% vs last week" icon={CheckCircle} color="purple" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Active Contacts" value={mockAnalytics.overview.activeContacts.toLocaleString()} change="+5.2% vs last week" icon={Users} color="cyan" />
            <StatCard title="New Leads (Week)" value={mockAnalytics.overview.newLeadsThisWeek} change="+18% vs last week" icon={Target} color="red" />
            <StatCard title="Active Sessions" value="24" change="+3 vs yesterday" icon={Activity} color="pink" />
            <StatCard title="Open Tickets" value="12" change="-3 vs yesterday" icon={AlertTriangle} color="amber" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Conversation Volume">
              <div className="h-full space-y-4">
                {mockAnalytics.conversationVolume.map((day) => (
                  <div key={day.date} className="flex items-center gap-4">
                    <span className="w-24 text-sm text-muted-foreground">{day.date}</span>
                    <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(day.conversations / 61) * 100}%` }} />
                    </div>
                    <span className="w-16 text-sm font-medium text-right">{day.conversations}</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Message Types Distribution">
              <div className="h-full space-y-3">
                {mockAnalytics.messageTypes.map((type) => (
                  <div key={type.type} className="flex items-center gap-3">
                    <span className="w-24 text-sm font-medium capitalize">{type.type.toLowerCase()}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${type.percentage}%` }} />
                    </div>
                    <span className="w-16 text-sm font-medium text-right">{type.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Message Status">
              <div className="h-full space-y-3">
                {mockAnalytics.messageStatus.map((status) => (
                  <div key={status.status} className="flex items-center gap-3">
                    <span className="w-20 text-sm font-medium capitalize">{status.status.toLowerCase()}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all"
                        style={{ 
                          width: `${status.percentage}%`,
                          backgroundColor: status.status === 'READ' ? '#22c55e' : 
                                        status.status === 'DELIVERED' ? '#3b82f6' :
                                        status.status === 'SENT' ? '#f59e0b' :
                                        status.status === 'FAILED' ? '#ef4444' : '#6b7280'
                        }}
                      />
                    </div>
                    <span className="w-16 text-sm font-medium text-right">{status.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ChartCard title="Contact Lifecycle Stages">
              <div className="h-full space-y-3">
                {mockAnalytics.contactStages.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-3">
                    <span className="w-24 text-sm font-medium capitalize">{stage.stage.toLowerCase()}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all"
                        style={{ 
                          width: `${stage.percentage}%`,
                          backgroundColor: stage.color.replace('bg-', '').replace('-500', '-500')
                        }}
                      />
                    </div>
                    <span className="w-24 text-sm font-medium text-right">{stage.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Contact Growth (6 Weeks)">
              <div className="h-full space-y-2">
                {mockAnalytics.contactGrowth.map((week) => (
                  <div key={week.period} className="flex items-center gap-3">
                    <span className="w-16 text-sm text-muted-foreground">{week.period}</span>
                    <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden flex">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: `${(week.new / 140) * 100}%` }} />
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(week.active / 3100) * 100}%` }} />
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${(week.churned / 22) * 100}%` }} />
                    </div>
                    <span className="w-32 text-sm font-medium text-right">+{week.new} -{week.churned}</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </TabsContent>

        <TabsContent value="conversations" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard title="Total Conversations" value="1,250" change="+12%" icon={MessageSquare} color="blue" />
            <StatCard title="Open" value="342" change="+5%" icon={MessageSquare} color="green" />
            <StatCard title="Pending" value="128" change="-2%" icon={Clock} color="yellow" />
            <StatCard title="Closed" value="780" change="+8%" icon={CheckCircle} color="gray" />
          </div>

          <ChartCard title="Daily Conversation Volume">
            <div className="h-full space-y-3">
              {mockAnalytics.conversationVolume.map((day) => (
                <div key={day.date} className="flex items-center gap-3">
                  <span className="w-20 text-sm text-muted-foreground">{day.date}</span>
                  <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${(day.conversations / 61) * 100}%` }} />
                  </div>
                  <span className="w-16 text-sm font-medium text-right">{day.conversations}</span>
                </div>
              ))}
            </ChartCard>

            <ChartCard title="Response Time Distribution">
              <div className="h-full space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span>Under 1 min: 34%</span>
                  <div className="w-2 h-2 rounded-full bg-yellow-500 ml-4" />
                  <span>1-5 min: 42%</span>
                  <div className="w-2 h-2 rounded-full bg-orange-500 ml-4" />
                  <span>5-15 min: 18%</span>
                  <div className="w-2 h-2 rounded-full bg-red-500 ml-4" />
                  <span>15+ min: 6%</span>
                </div>
                <div className="space-y-2">
                  {mockAnalytics.responseTimes.map((hour) => (
                    <div key={hour.hour} className="flex items-center gap-3">
                      <span className="w-16 text-sm text-muted-foreground">{hour.hour}</span>
                      <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(hour.avg / 5) * 100}%` }} />
                      </div>
                      <span className="w-20 text-sm font-medium text-right">{hour.avg}m</span>
                    </div>
                  ))}
                </div>
              </div>
            </ChartCard>
          </div>
        </TabsContent>

        <TabsContent value="messages" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard title="Total Messages" value="18,500" change="+8%" icon={SendIcon} color="blue" />
            <StatCard title="Incoming" value="9,450" change="+7%" icon={Mail} color="green" />
            <StatCard title="Outgoing" value="9,050" change="+9%" icon={SendIcon} color="purple" />
            <StatCard title="Failed" value="300" change="-12%" icon={XCircle} color="red" />
          </div>

          <ChartCard title="Message Volume (Incoming vs Outgoing)">
            <div className="h-full space-y-3">
              {mockAnalytics.messageVolume.map((day) => (
                <div key={day.date} className="flex items-center gap-3">
                  <span className="w-20 text-sm text-muted-foreground">{day.date}</span>
                  <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden flex">
                    <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${(day.incoming / 450) * 100}%` }} />
                    <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${(day.outgoing / 450) * 100}%` }} />
                  </div>
                  <span className="w-24 text-sm font-medium text-right">
                    In: {day.incoming} Out: {day.outgoing}
                  </span>
                </div>
              ))}
            </ChartCard>

            <ChartCard title="Message Types">
              <div className="h-full space-y-3">
                {mockAnalytics.messageTypes.map((type) => (
                  <div key={type.type} className="flex items-center gap-3">
                    <span className="w-20 text-sm font-medium capitalize">{type.type.toLowerCase()}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${type.percentage}%` }} />
                    </div>
                    <span className="w-20 text-sm font-medium text-right">{type.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </TabsContent>

        <TabsContent value="agents" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard title="Active Agents" value="5" change="0" icon={Users} color="blue" />
            <StatCard title="Avg Response" value="3m 22s" change="-15%" icon={Clock} color="green" />
            <StatCard title="Total Messages" value="4,540" change="+12%" icon={SendIcon} color="purple" />
            <StatCard title="Avg CSAT" value="4.5" change="+0.3" icon={Star} color="yellow" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Agent Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agent</TableHead>
                      <TableHead className="text-right">Conversations</TableHead>
                      <TableHead className="text-right">Messages Sent</TableHead>
                      <TableHead className="text-right">Avg Response</TableHead>
                      <TableHead className="text-right">Resolution Rate</TableHead>
                      <TableHead className="text-right">CSAT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAnalytics.agentPerformance.map((agent) => (
                      <TableRow key={agent.name} className="border-b last:border-0 hover:bg-muted/50">
                        <TableCell className="font-medium">{agent.name}</TableCell>
                        <TableCell className="text-right">{agent.conversations}</TableCell>
                        <TableCell className="text-right">{agent.messagesSent.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{agent.avgResponseTime}</TableCell>
                        <TableCell className="text-right font-medium text-green-600">{agent.resolutionRate}%</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            {agent.csat}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Agent Response Time Comparison">
              <div className="h-full space-y-3">
                {mockAnalytics.agentPerformance.map((agent) => (
                  <div key={agent.name} className="flex items-center gap-3">
                    <span className="w-28 text-sm font-medium">{agent.name}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(parseFloat(agent.avgResponseTime) / 6) * 100}%` }} />
                    </div>
                    <span className="w-16 text-sm font-medium text-right">{agent.avgResponseTime}</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Resolution Rate by Agent">
              <div className="h-full space-y-3">
                {mockAnalytics.agentPerformance.map((agent) => (
                  <div key={agent.name} className="flex items-center gap-3">
                    <span className="w-28 text-sm font-medium">{agent.name}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${agent.resolutionRate}%` }} />
                    </div>
                    <span className="w-16 text-sm font-medium text-right text-green-600">{agent.resolutionRate}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </TabsContent>

        <TabsContent value="broadcasts" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard title="Total Campaigns" value="4" change="0" icon={Megaphone} color="blue" />
            <StatCard title="Total Sent" value="5,635" change="+15%" icon={SendIcon} color="green" />
            <StatCard title="Avg Delivery" value="96.4%" change="+1.2%" icon={CheckCircle2} color="blue" />
            <StatCard title="Avg Read Rate" value="54.1%" change="+5.8%" icon={Eye} color="purple" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Broadcast Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campaign</TableHead>
                      <TableHead className="text-right">Sent</TableHead>
                      <TableHead className="text-right">Delivered</TableHead>
                      <TableHead className="text-right">Read</TableHead>
                      <TableHead className="text-right">Failed</TableHead>
                      <TableHead className="text-right">Delivery Rate</TableHead>
                      <TableHead className="text-right">Read Rate</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAnalytics.broadcastPerformance.map((broadcast) => (
                      <TableRow key={broadcast.name} className="border-b last:border-0 hover:bg-muted/50">
                        <TableCell className="font-medium">{broadcast.name}</TableCell>
                        <TableCell className="text-right">{broadcast.sent.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-green-600">{broadcast.delivered.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-purple-600">{broadcast.read.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-red-600">{broadcast.failed}</TableCell>
                        <TableCell className="text-right font-medium text-green-600">{broadcast.deliveryRate}%</TableCell>
                        <TableCell className="text-right font-medium text-purple-600">{broadcast.readRate}%</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="default" className="bg-green-100 text-green-700">Completed</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <ChartCard title="Delivery Funnel">
              <div className="h-full space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-20 text-sm font-medium">Sent</span>
                  <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '100%' }} />
                  </div>
                  <span className="w-20 text-sm font-medium text-right">5,635</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-sm font-medium">Delivered</span>
                  <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: '96.4%' }} />
                  </div>
                  <span className="w-20 text-sm font-medium text-right text-green-600">5,433</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-sm font-medium">Read</span>
                  <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: '54.1%' }} />
                  </div>
                  <span className="w-20 text-sm font-medium text-right text-purple-600">2,946</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-20 text-sm font-medium">Failed</span>
                  <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 rounded-full" style={{ width: '0.5%' }} />
                  </div>
                  <span className="w-20 text-sm font-medium text-right text-red-600">32</span>
                </div>
              </div>
            </ChartCard>

            <ChartCard title="Broadcast Trends (Last 6 Campaigns)">
              <div className="h-full space-y-2">
                {mockAnalytics.broadcastPerformance.map((b) => (
                  <div key={b.name} className="flex items-center gap-3">
                    <span className="w-28 text-sm font-medium truncate">{b.name}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${b.deliveryRate}%` }} />
                    </div>
                    <span className="w-16 text-sm font-medium text-right text-green-600">{b.deliveryRate}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </TabsContent>

        <TabsContent value="contacts" className="p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard title="Total Contacts" value="3,150" change="+45 this week" icon={Users} color="blue" />
            <StatCard title="Opted In" value="2,962" change="94%" icon={CheckCircle} color="green" />
            <StatCard title="New This Week" value="45" change="+18%" icon={Target} color="red" />
            <StatCard title="Churned" value="12" change="-5 vs last week" icon={XCircle} color="red" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Lifecycle Stages">
              <div className="h-full space-y-3">
                {mockAnalytics.contactStages.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-3">
                    <span className="w-20 text-sm font-medium capitalize">{stage.stage.toLowerCase()}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${stage.percentage}%`, backgroundColor: stage.color.replace('bg-', '').replace('-500', '-500') }} />
                    </div>
                    <span className="w-20 text-sm font-medium text-right">{stage.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Contact Growth (6 Weeks)">
              <div className="h-full space-y-2">
                {mockAnalytics.contactGrowth.map((week) => (
                  <div key={week.period} className="flex items-center gap-3">
                    <span className="w-16 text-sm text-muted-foreground">{week.period}</span>
                    <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden flex">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: `${(week.new / 140) * 100}%` }} />
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(week.active / 3100) * 100}%` }} />
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${(week.churned / 22) * 100}%` }} />
                    </div>
                    <span className="w-32 text-sm font-medium text-right">+{week.new} -{week.churned}</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Contact Sources">
              <div className="h-full space-y-3">
                {[
                  { source: 'WhatsApp Inbound', count: 1450, percentage: 46, color: 'bg-green-500' },
                  { source: 'Import/Upload', count: 950, percentage: 30, color: 'bg-blue-500' },
                  { source: 'Web Form', count: 420, percentage: 13, color: 'bg-purple-500' },
                  { source: 'API Integration', count: 230, percentage: 7, color: 'bg-orange-500' },
                  { source: 'Manual Entry', count: 100, percentage: 4, color: 'bg-gray-500' },
                ].map((s) => (
                  <div key={s.source} className="flex items-center gap-3">
                    <span className="w-28 text-sm font-medium">{s.source}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${s.percentage}%`, backgroundColor: s.color.replace('bg-', '').replace('-500', '-500') }} />
                    </div>
                    <span className="w-24 text-sm font-medium text-right">{s.percentage}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Top Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {['lead', 'qualified', 'customer', 'vip', 'support', 'sales', 'marketing', 'hot', 'warm', 'cold', 'newsletter', 'webinar', 'demo', 'trial', 'enterprise', 'smb'].map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    #{tag}
                    <span className="text-xs text-muted-foreground">({Math.floor(Math.random() * 200) + 50})</span>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
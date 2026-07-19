import { prisma } from '@database/client';

export async function calculateAvgResponseTime(workspaceId: string, startDate: Date, endDate: Date): Promise<number> {
  const incomingMessages = await prisma.$queryRaw<{ responseTime: number }[]>`
    SELECT 
      EXTRACT(EPOCH FROM (
        SELECT MIN(m2."createdAt")
        FROM "Message" m2
        WHERE m2."conversationId" = m1."conversationId"
          AND m2."direction" = 'OUTGOING'
          AND m2."createdAt" > m1."createdAt"
      ) - m1."createdAt") as "responseTime"
    FROM "Message" m1
    WHERE m1."workspaceId" = ${workspaceId}
      AND m1."direction" = 'INCOMING'
      AND m1."createdAt" >= ${startDate}
      AND m1."createdAt" <= ${endDate}
      AND EXISTS (
        SELECT 1 FROM "Message" m3
        WHERE m3."conversationId" = m1."conversationId"
          AND m3."direction" = 'OUTGOING'
          AND m3."createdAt" > m1."createdAt"
      )
  `;

  if (incomingMessages.length === 0) return 0;

  const totalResponseTime = incomingMessages.reduce((sum: number, m: { responseTime: number }) => sum + Number(m.responseTime), 0);
  return Math.round(totalResponseTime / incomingMessages.length);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`;
  return `${Math.round(seconds / 86400)}d`;
}

export function getDateRange(period: 'today' | 'week' | 'month' | 'quarter' | 'year'): { start: Date; end: Date } {
  const end = new Date();
  const start = new Date(end);

  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case 'week':
      start.setDate(start.getDate() - 7);
      break;
    case 'month':
      start.setMonth(start.getMonth() - 1);
      break;
    case 'quarter':
      start.setMonth(start.getMonth() - 3);
      break;
    case 'year':
      start.setFullYear(start.getFullYear() - 1);
      break;
  }

  return { start, end };
}
# n8n Workflow Templates

This directory contains pre-built n8n workflow templates for common WhatsApp marketing/automation scenarios.

## Available Workflows

### 1. Welcome Flow (`welcome-flow.json`)
- **Trigger**: New message received (first-time contact)
- **Actions**: 
  - Sends welcome message
  - Tags contact as "new-lead"
  - Updates lifecycle stage to "contacted"
  - Notifies Slack

### 2. Lead Qualification (`lead-qualification.json`)
- **Trigger**: Incoming message
- **Actions**:
  - Analyzes message for buying signals (budget, authority, timeline)
  - Scores lead (0-100)
  - If qualified (≥30): Routes to sales, notifies Slack, tags as "qualified"
  - If not qualified: Sends nurture message, tags for follow-up

### 3. Agent Handoff (`handoff-flow.json`)
- **Trigger**: Keywords like "agent", "human", "support", "representative"
- **Actions**:
  - Sends transfer confirmation
  - Updates conversation status to "PENDING"
  - Assigns to available agent
  - Notifies agents on Slack

### 4. Broadcast Follow-up (`broadcast-followup.json`)
- **Trigger**: Scheduled (weekly)
- **Actions**:
  - Sends broadcast to segmented contacts
  - 3 days later: Follow-up to non-readers
  - CTA to readers for booking calls

### 5. FAQ Bot (`faq-bot.json`)
- **Trigger**: Incoming question (detected by keywords/question marks)
- **Actions**:
  - Searches knowledge base (mock implementation)
  - Returns top 3 matches
  - Collects feedback (yes/no)
  - Escalates negative feedback to agent

### 6. Opt-in Manager (`optin-manager.json`)
- **Trigger**: Incoming message
- **Actions**:
  - Detects opt-in keywords (yes, subscribe, start, join)
  - Detects opt-out keywords (stop, unsubscribe, remove)
  - Updates contact opt-in status
  - Sends confirmation
  - Creates audit log for compliance

## Installation

1. Copy workflow JSON files to n8n's workflows directory:
   ```bash
   cp n8n-workflows/*.json /home/node/.n8n/workflows/
   ```

2. Or import via n8n UI:
   - Go to Workflows → Import
   - Select JSON file
   - Activate workflow

## Required Credentials

Configure these credentials in n8n before activating:
- **OpenWA API**: Base URL, API Key
- **Slack**: Webhook URL for notifications
- **HTTP Request**: Backend API endpoints

## Customization

Each workflow can be customized by:
1. Modifying trigger conditions
2. Updating message templates
3. Adding/removing actions
4. Connecting to your CRM (HubSpot, Salesforce, etc.)
5. Adding AI nodes for smarter responses

## Compliance Notes

- All marketing workflows check `isOptedIn` before sending
- Opt-out requests are processed immediately
- Audit logs track all consent changes
- Rate limiting enforced at OpenWA level
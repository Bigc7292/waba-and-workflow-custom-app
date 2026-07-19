# n8n-nodes-openwa

OpenWA (WhatsApp Automation) custom nodes for n8n.

## Overview

This package provides 6 custom n8n nodes for integrating with the [OpenWA](https://github.com/open-wa/wa-automate-nodejs) WhatsApp automation API:

| Node | Type | Description |
|------|------|-------------|
| **OpenWA Trigger** | Trigger | Starts workflows on WhatsApp events (messages, state changes, QR codes, etc.) |
| **OpenWA Send Message** | Action | Send text, media, location, contacts, stickers, reactions, buttons, lists, templates |
| **OpenWA Session** | Action | Create/manage WhatsApp sessions (QR code, pairing code, status, logout, delete) |
| **OpenWA Contact** | Action | Contact management (get, check number, profile picture, block/unblock) |
| **OpenWA Chat** | Action | Chat management (get, archive, pin, mark read, delete, clear) |
| **OpenWA Media** | Action | Media handling (download, upload, info, convert formats) |

## Installation

```bash
# In your n8n custom nodes directory
npm install n8n-nodes-openwa
```

Or build from source:

```bash
git clone https://github.com/your-repo/n8n-nodes-openwa.git
cd n8n-nodes-openwa
npm install
npm run build
```

## Prerequisites

- n8n v1.0+
- OpenWA API server running (see [OpenWA documentation](https://github.com/open-wa/wa-automate-nodejs))
- Node.js 18+

## Configuration

### Credentials

Create **OpenWA API** credentials in n8n:

| Field | Description | Required |
|-------|-------------|----------|
| Base URL | Your OpenWA server URL (e.g., `http://localhost:3000`) | Yes |
| API Key | API key for authentication (if enabled on server) | No |
| Session ID | Default session ID to use | No |
| Webhook Secret | Secret for verifying webhook signatures | No |

## Nodes Reference

### OpenWA Trigger

Starts a workflow when WhatsApp events are received via webhook.

**Events:**
- `message` - New incoming message (excluding own)
- `anyMessage` - Any message including own
- `messageDeleted` - Message deleted
- `ack` - Message acknowledgment received
- `reaction` - Reaction added
- `stateChanged` - Connection state changed
- `chatState` - Typing/recording indicator
- `logout` - Session logged out
- `participantsChanged` - Group participants changed
- `addedToGroup` - Bot added to group
- `qrUpdated` - QR code updated
- `pairingCode` - Phone pairing code generated

**Filters:**
- Message types (text, image, video, etc.)
- Chat types (individual, group, broadcast)
- Direction (incoming/outgoing)

### OpenWA Send Message

Send various message types:

| Resource | Description |
|----------|-------------|
| Text | Simple text messages |
| Image | Images with optional caption |
| Video | Videos with optional caption/GIF mode |
| Audio | Audio files with voice message option |
| Document | Files of any type |
| Location | GPS coordinates with name/address |
| Contact | Contact cards (vCard) |
| Sticker | Static/animated stickers with author/pack |
| Reaction | Emoji reactions to messages |
| Button | Interactive button messages |
| List | Interactive list messages |
| Template | WhatsApp Business templates |

**Common Options:**
- Quoted message ID (reply to message)
- Mentioned users (for groups)
- Link preview toggle
- Retry configuration with exponential backoff

### OpenWA Session

Manage WhatsApp sessions:

| Operation | Description |
|-----------|-------------|
| Create Session | New session with QR or phone pairing |
| Get Status | Current session state and info |
| Get All Sessions | List all sessions |
| Get QR Code | QR code for authentication (SVG/PNG/Base64) |
| Get Pairing Code | Phone number pairing code |
| Logout | Logout session |
| Delete | Delete session completely |
| Health Check | Verify session connectivity |

### OpenWA Contact

Contact management:

| Operation | Description |
|-----------|-------------|
| Get Contact | By ID or phone number |
| Get All Contacts | Full contact list |
| Check Number | Verify if number exists on WhatsApp |
| Get Profile Picture | Get profile photo URL |
| Block Contact | Block a user |
| Unblock Contact | Unblock a user |
| Get Blocked | List blocked contacts |

### OpenWA Chat

Chat management:

| Operation | Description |
|-----------|-------------|
| Get Chat | By chat ID |
| Get All Chats | With pagination and filters |
| Archive/Unarchive | Archive status |
| Pin/Unpin | Pin status |
| Mark Read/Unread | Read status |
| Delete Chat | Remove chat |
| Clear Messages | Clear chat history |

**Filters for Get All:**
- Limit/offset pagination
- Only unread
- Only groups
- Only archived
- Only pinned

### OpenWA Media

Media file handling:

| Operation | Description |
|-----------|-------------|
| Download Media | From message ID (returns binary) |
| Get Media Info | MIME type, size, filename |
| Upload Media | From URL, base64, or binary property |
| Convert Media | Transform between formats |

**Supported Conversions:**
- Images: JPEG, PNG, WebP
- Video: MP4, GIF, WebM
- Audio: MP3, OGG (voice)
- Documents: PDF

## Webhook Setup

1. In your OpenWA server, configure webhooks to point to your n8n webhook URL:
   ```
   https://your-n8n.com/webhook/openwa
   ```

2. The Trigger node automatically registers the webhook when the workflow is activated.

3. Webhook events are filtered by the Trigger node configuration.

## Example Workflows

### Auto-reply Bot
```
OpenWA Trigger (message) 
  → Switch (message type)
    → Text: OpenWA Send Message (text reply)
    → Image: OpenWA Media (download) → Process → OpenWA Send Message (reply)
```

### Session Manager
```
OpenWA Session (create) 
  → OpenWA Session (getQR) 
  → Display QR to user
  → OpenWA Session (getStatus) - wait for READY
```

### Contact Verification
```
OpenWA Contact (checkNumber) 
  → IF valid: OpenWA Send Message (template)
  → ELSE: Log invalid number
```

## Media Handling

### Supported Sources
- **URL**: Direct HTTP/HTTPS URLs
- **Base64**: Data URLs (`data:image/jpeg;base64,...`) or raw base64
- **Binary**: n8n binary property from previous nodes

### File Size Limits
Respect WhatsApp limits:
- Images: 5 MB
- Videos: 16 MB
- Documents: 100 MB
- Audio: 16 MB
- Stickers: 100 KB (static), 500 KB (animated)

## Error Handling

All nodes support:
- **Continue On Fail**: Process remaining items on error
- **Retry Logic**: Exponential backoff (configurable)
- **Detailed Errors**: HTTP status, response body, context

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run build:watch

# Lint
npm run lint
npm run lint:fix
```

## Project Structure

```
n8n-custom-nodes/
├── credentials/
│   └── OpenWAApi.credentials.ts
├── nodes/
│   └── OpenWA/
│       ├── OpenWATrigger.node.ts
│       ├── OpenWASendMessage.node.ts
│       ├── OpenWASession.node.ts
│       ├── OpenWAContact.node.ts
│       ├── OpenWAChat.node.ts
│       ├── OpenWAMedia.node.ts
│       ├── openwa.api.ts
│       ├── openwa.types.ts
│       ├── openwa.svg
│       ├── openwa.dark.svg
│       └── index.ts
├── package.json
└── tsconfig.json
```

## API Reference

The nodes communicate with OpenWA's REST API. Ensure your OpenWA server has the following endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/sessions` | POST | Create session |
| `/api/sessions/:id/status` | GET | Get session status |
| `/api/sessions/:id/qr` | GET | Get QR code |
| `/api/sessions/pair` | POST | Get pairing code |
| `/api/sessions/:id/logout` | POST | Logout session |
| `/api/sessions/:id` | DELETE | Delete session |
| `/api/send/*` | POST | Send message types |
| `/api/contacts/*` | GET/POST | Contact operations |
| `/api/chats/*` | GET/POST | Chat operations |
| `/api/media/*` | GET/POST | Media operations |

## License

MIT - See [LICENSE](LICENSE) for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

- [OpenWA Documentation](https://github.com/open-wa/wa-automate-nodejs)
- [n8n Community](https://community.n8n.io)
- [Issues](https://github.com/your-repo/n8n-nodes-openwa/issues)
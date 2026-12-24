# Campus Cupid 2.0 — REST API & Socket.IO Documentation

All authenticated endpoints use the `HttpOnly` signed session cookie `cc_session`.
All input payloads are validated with **Zod**. All endpoints return JSON.

## Authentication & Account
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new 18+ account; generates email/campus verification record |
| `POST` | `/api/auth/login` | Public | Sign in and issue DB-backed JWT session cookie |
| `POST` | `/api/auth/logout` | Auth | Revoke session and clear cookie |
| `GET` | `/api/auth/me` | Optional | Return hydrated current user, profile, preferences, unread counts |
| `POST` | `/api/auth/verify-email` | Public | Confirm email verification token |
| `PUT` | `/api/auth/verify-email` | Auth | Resend verification link |
| `POST` | `/api/auth/forgot-password` | Public | Generate 1-hour password reset token |
| `POST` | `/api/auth/reset-password` | Public | Reset password and revoke all existing sessions |
| `POST` | `/api/auth/change-password` | Auth | Change password while keeping current session active |
| `GET` | `/api/auth/sessions` | Auth | List active login sessions |
| `DELETE` | `/api/auth/sessions` | Auth | Revoke one (`?id=`) or all other sessions |

## Profiles & Photos
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/interests` | Public | List seeded interest taxonomy |
| `PATCH` | `/api/profile` | Auth | Update own profile, interests, modes & privacy visibility |
| `DELETE` | `/api/profile` | Auth | Permanently delete account and cascade all records |
| `GET` | `/api/profile/[id]?mode=DATING\|FRIENDSHIP` | Auth | View visibility-respecting profile + compatibility breakdown |
| `POST` | `/api/profile/photos` | Auth | Multipart image upload (JPEG/PNG/WebP, magic-byte check, max 5MB) |
| `PATCH` | `/api/profile/photos` | Auth | Set primary display photo |
| `DELETE` | `/api/profile/photos?id=` | Auth | Delete photo |
| `PATCH` | `/api/preferences` | Auth | Update discovery, notification & read-receipt preferences |

## Discovery, Likes & Matches
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/discover?mode=DATING\|FRIENDSHIP` | Auth | Filtered, block-aware ranked recommendations |
| `GET` | `/api/likes` | Auth | Incoming likes and sent likes (excluding active matches & blocks) |
| `POST` | `/api/likes` | Auth | Send `LIKE`, `SUPER_LIKE`, or `PASS`; atomically creates Match + Conversation on mutual like |
| `GET` | `/api/matches?mode=` | Auth | Active matches list |
| `DELETE` | `/api/matches/[id]` | Auth | Unmatch an active match |

## Messaging & Notifications
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/conversations` | Auth | Active conversations with unread count & preview |
| `GET` | `/api/conversations/[id]/messages` | Auth | Fetch message history (matched + unblocked only) & mark read receipts |
| `POST` | `/api/conversations/[id]/messages` | Auth | Persist message & broadcast real-time Socket.IO event |
| `DELETE` | `/api/messages/[id]` | Auth | Soft-delete sender's message for all participants |
| `GET` | `/api/notifications` | Auth | Fetch notifications & unread count |
| `PATCH` | `/api/notifications` | Auth | Mark one or all notifications read |

## Safety & Privacy
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/safety/block` | Auth | List blocked users |
| `POST` | `/api/safety/block` | Auth | Block user & auto-close active match |
| `DELETE` | `/api/safety/block?userId=` | Auth | Unblock user |
| `POST` | `/api/safety/report` | Auth | Submit confidential moderation report |

## Admin Dashboard (RBAC: `ADMIN` / `MODERATOR`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/admin/overview` | Admin | Platform metrics, university breakdown & audit logs |
| `GET` | `/api/admin/users?q=` | Admin | Search users |
| `PATCH` | `/api/admin/users` | Admin | `VERIFY_CAMPUS`, `REVOKE_VERIFY`, `SUSPEND`, `UNSUSPEND` |
| `GET` | `/api/admin/reports` | Admin | List moderation reports |
| `PATCH` | `/api/admin/reports` | Admin | Resolve/dismiss report, optionally suspend reported account |
| `GET` | `/api/admin/photos` | Admin | List photos awaiting moderation |
| `PATCH` | `/api/admin/photos` | Admin | Approve or reject photo |

## Real-Time Socket.IO Events (`/api/socket`)
Authenticated automatically using the `cc_session` HttpOnly cookie.
- Client → Server: `conversation:join`, `conversation:leave`, `typing:start`, `typing:stop`
- Server → Client: `message:new`, `message:deleted`, `messages:read`, `typing:update`, `presence:update`, `match:new`, `notification:new`, `conversation:updated`

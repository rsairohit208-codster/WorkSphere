# WorkSphere Security Specification (Phase 0)

## 1. Data Invariants
1. **Tenant Isolation**: Every workspace subcollection (`members`, `invites`, `projects`, `tasks`, `milestones`, `documents`, `messages`, `activities`, `notifications`, `templates`) is gated by verifying membership in `/workspaces/{workspaceId}/members/{request.auth.uid}`.
2. **RBAC Privilege Integrity**: Users cannot self-assign `owner`, `admin`, or `manager` roles on existing workspaces. Only creating a brand-new workspace atomically writes the creator as `owner` (enforced via `existsAfter` / `getAfter`).
3. **PII Isolation**: User email addresses are never stored on public `/users/{userId}` or `/workspaces/{workspaceId}/members/{memberId}` documents; they live strictly in `/users/{userId}/private/profile` (owner-only) and `/workspaces/{workspaceId}/invites/{inviteId}` (owner/admin-only).
4. **Client Visibility**: Members with the `client` role can only read `projects`, `tasks`, `milestones`, `documents`, and `messages` where `clientVisible == true`, and can only create client-visible comments (`authorRole == 'client'`).
5. **Orphan Prevention**: Creating a `task`, `milestone`, `document`, or `message` verifies that `projectId` exists inside the same workspace using `exists(...)`.
6. **Immutable Identity & Timestamps**: `ownerId`, `creatorId`, `authorId`, `actorId`, `workspaceId`, and `createdAt` never change on update. `createdAt == request.time` on create and `updatedAt == request.time` on update.
7. **Append-Only Audit Log**: `/activities` records cannot be updated or deleted by any client role.
8. **Shadow-Field Prevention**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)`, and every `update` wraps `isValid[Entity](incoming())` and strictly constrains `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unverified email spoof trying to create a workspace (`email_verified: false`).
2. Self-escalation: member updating their own `/members/{uid}` document to `role: 'owner'`.
3. Cross-tenant read: non-member attempting `list` on `/workspaces/{otherWsId}/projects`.
4. Shadow field injection: creating a project with extra key `isApprovedByAdmin: true`.
5. Identity spoofing: creating a task with `creatorId` set to another user's UID.
6. Client scope breach: `client` role querying a project or task where `clientVisible == false`.
7. Orphan write: creating a task referencing a nonexistent `projectId`.
8. Value poisoning: updating task `title` with a 10,000-character string.
9. ID poisoning: creating a document with a 200-char ID containing invalid characters (`../../`).
10. PII scrape: authenticated non-owner attempting `get` on `/users/{otherUid}/private/profile`.
11. Timestamp forgery: creating a milestone with backdated `createdAt`.
12. Terminal state tamper: updating an immutable `/activities` audit record.

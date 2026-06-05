# Firebase Security Threat & Validation Specification

## 1. Core Data Invariants
- **Access Rule**: A website project can only be read, modified, created, or deleted by the signed-in user who matches its `userId` attribute.
- **Relational Integrity**: The `userId` property must be identical to `request.auth.uid`.
- **Temporal Enforcement**: `createdAt` is immutable upon project creation. `updatedAt` is updated to the current request timestamp on modifications.
- **Limits Safeguard**: Content length for complex strings (`html`) is capped at `100000` characters to protect against denial-of-wallet payload poisoning.

## 2. Dynamic Input Validation
Every field name is strictly checked for correct key types, boundary states, regex IDs, and strict map allocations.

## 3. The "Dirty Dozen" Threat Vector Payloads
Below are 12 test payloads designed to exploit update gaps and security rules, which must return `PERMISSION_DENIED`:

1. **Identity Spoofing**: `create` project with `userId` of a different user.
2. **PII Poisoning**: Attempt to read projects collection without filter checking `ownerId` (evaluating secure collection list query).
3. **Ghost Field Update**: Propose updating project with undefined key fields (`isVerified: true`).
4. **ID Hijacking**: Provide an oversized alphanumeric ID (size > 128 chars) containing custom slash characters.
5. **Short-circuiting state**: Send a `createdAt` update to change history.
6. **Malicious script injection**: Attempting to upload non-verified status tokens.
7. **Empty project**: Creating a project map that lacks required description schema.
8. **Client time manipulation**: Providing arbitrary client-side millisecond timestamp integer for resource matching.
9. **No authentication write**: Creating a project document while signed out.
10. **Type escalation**: Modifying `palette` from standard map to arbitrary raw string.
11. **Section array size overflow**: Posting more than 20 structural sub-sections.
12. **Unverified Email bypass**: Writing while verified auth claim is false (or incomplete provider context).

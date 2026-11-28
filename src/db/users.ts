import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const DEFAULT_ADMIN_EMAILS = new Set([
  'vedantaacademy01@gmail.com',
]);

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  photoUrl?: string | null
) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    const shouldPromoteDefaultAdmin =
      DEFAULT_ADMIN_EMAILS.has(normalizedEmail) && current.role !== 'admin';

    const [updated] = await db
      .update(users)
      .set({
        email: normalizedEmail,
        displayName: displayName ?? current.displayName,
        photoUrl: photoUrl ?? current.photoUrl,
        role: shouldPromoteDefaultAdmin ? 'admin' : current.role,
        permissions: shouldPromoteDefaultAdmin
          ? ['all']
          : current.permissions,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();

    return updated;
  }

  // Check if an admin/staff pre-provisioned this email before first Google sign-in
  const preProvisioned = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (preProvisioned.length > 0 && preProvisioned[0].uid.startsWith('pending:')) {
    const [claimed] = await db
      .update(users)
      .set({
        uid,
        displayName: displayName ?? preProvisioned[0].displayName,
        photoUrl: photoUrl ?? preProvisioned[0].photoUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, preProvisioned[0].id))
      .returning();
    return claimed;
  }

  const isDefaultAdmin = DEFAULT_ADMIN_EMAILS.has(normalizedEmail);

  const [inserted] = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      displayName: displayName ?? normalizedEmail.split('@')[0],
      photoUrl: photoUrl ?? null,
      role: isDefaultAdmin ? 'admin' : 'student',
      permissions: isDefaultAdmin ? ['all'] : [],
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        displayName: displayName ?? undefined,
        photoUrl: photoUrl ?? undefined,
        updatedAt: new Date(),
      },
    })
    .returning();

  return inserted;
}

import { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users, wtcLocations } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { UserRole } from '../types/nexus.ts';

export interface NexusActor {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  wtcCode: string;
  wtcLocationId: string | null;
  isAuthenticated: boolean;
}

export interface NexusRequest extends Request {
  actor?: NexusActor;
}

const VALID_ROLES: UserRole[] = [
  'super_admin',
  'wtc_director',
  'bd_manager',
  'analyst',
  'company_member',
];

export async function resolveActorContext(
  req: NexusRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const requestedTenant =
    typeof req.headers['x-wtc-tenant'] === 'string' && req.headers['x-wtc-tenant'].trim()
      ? req.headers['x-wtc-tenant'].trim()
      : 'WTC-BCN';

  const requestedRoleHeader =
    typeof req.headers['x-demo-role'] === 'string' ? req.headers['x-demo-role'].trim() : '';
  const safeDemoRole: UserRole = VALID_ROLES.includes(requestedRoleHeader as UserRole)
    ? (requestedRoleHeader as UserRole)
    : 'wtc_director';

  let wtcLocationId: string | null = null;
  try {
    const [loc] = await db
      .select({ id: wtcLocations.id })
      .from(wtcLocations)
      .where(eq(wtcLocations.code, requestedTenant))
      .limit(1);
    wtcLocationId = loc?.id ?? null;
  } catch {
    wtcLocationId = null;
  }

  const authHeader = req.headers.authorization;
  if (adminAuth && authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        const email = decoded.email ?? `${decoded.uid}@wtcnexus.user`;
        const fullName = decoded.name ?? email.split('@')[0];

        const [upserted] = await db
          .insert(users)
          .values({
            uid: decoded.uid,
            email,
            fullName,
            role: 'wtc_director',
            wtcLocationId,
            preferredLanguage: 'en',
          })
          .onConflictDoUpdate({
            target: users.uid,
            set: { email, fullName, updatedAt: new Date() },
          })
          .returning();

        req.actor = {
          uid: decoded.uid,
          email: upserted.email,
          fullName: upserted.fullName,
          role: VALID_ROLES.includes(upserted.role as UserRole)
            ? (upserted.role as UserRole)
            : 'wtc_director',
          wtcCode: requestedTenant,
          wtcLocationId: wtcLocationId ?? upserted.wtcLocationId ?? null,
          isAuthenticated: true,
        };
        return next();
      } catch (err) {
        console.error('Token verification failed; falling back to unauthenticated check:', err);
        req.actor = {
          uid: 'anonymous',
          email: 'unverified@wtcnexus.demo',
          fullName: 'Guest',
          role: 'company_member',
          wtcCode: requestedTenant,
          wtcLocationId,
          isAuthenticated: false,
        };
        return next();
      }
    }
  }

  // Demonstration Workspace Actor (strictly labeled demo persona for immediate evaluation)
  req.actor = {
    uid: `demo-${safeDemoRole}`,
    email: `${safeDemoRole}@wtcbarcelona.demo`,
    fullName:
      safeDemoRole === 'wtc_director'
        ? 'Elena Vidal (WTC Director · Demo)'
        : safeDemoRole === 'bd_manager'
          ? 'Jordi Puig (BD Manager · Demo)'
          : safeDemoRole === 'analyst'
            ? 'Laia Serra (Trade Analyst · Demo)'
            : safeDemoRole === 'super_admin'
              ? 'WTCA Network Admin (Demo)'
              : 'Marta Soler (Member · Demo)',
    role: safeDemoRole,
    wtcCode: requestedTenant,
    wtcLocationId,
    isAuthenticated: false,
  };
  next();
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: NexusRequest, res: Response, next: NextFunction) => {
    const actor = req.actor;
    if (!actor || !allowedRoles.includes(actor.role)) {
      return res.status(403).json({
        error: `Forbidden: Role "${actor?.role ?? 'unknown'}" is not authorized for this action. Required: ${allowedRoles.join(', ')}.`,
      });
    }
    return next();
  };
}

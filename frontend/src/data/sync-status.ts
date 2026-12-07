import { makeVar } from '@apollo/client';

export const lastSyncedAt = makeVar<Date | null>(null);

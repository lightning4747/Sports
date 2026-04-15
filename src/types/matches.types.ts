    // src/types/matches.types.ts

export type MatchStatus = 'SCHEDULED' | 'LIVE' | 'FINISHED';

export interface Match {
    startTime: string | number | Date;
    endTime: string | number | Date;
    status: MatchStatus;
}

/**
 * Function type definitions for better reusability 
 * and cleaner implementation files.
 */

export type GetMatchStatusFn = (
    startTime: string | number | Date,
    endTime: string | number | Date,
    now?: Date
) => MatchStatus | null;

export type SyncMatchStatusFn = (
    match: Match,
    updateStatus: (status: MatchStatus) => Promise<void>
) => Promise<MatchStatus>;
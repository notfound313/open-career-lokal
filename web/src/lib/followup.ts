export interface FollowupStatusChange {
  ke: string;
  waktu: string;
}

export interface FollowupApplication {
  status: string;
  riwayat?: FollowupStatusChange[];
}

export function getAppliedAt(application: FollowupApplication): string | null {
  const history = application.riwayat || [];
  for (let index = history.length - 1; index >= 0; index--) {
    if (history[index].ke === 'applied') return history[index].waktu;
  }
  return null;
}

export function isFollowupDue(application: FollowupApplication, now: number, followupDays: number): boolean {
  if (application.status !== 'applied' || !Number.isFinite(followupDays) || followupDays < 0) return false;

  const appliedAt = getAppliedAt(application);
  if (!appliedAt) return false;

  const appliedAtTime = Date.parse(appliedAt);
  if (!Number.isFinite(appliedAtTime)) return false;

  return now - appliedAtTime >= followupDays * 24 * 60 * 60 * 1000;
}

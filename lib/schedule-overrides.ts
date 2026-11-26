export const EVENING_SLOTS: string[] = [];

// Sonderregelung deaktiviert – es gelten regulär alle Slots bis 19:00 Uhr
export function hasEveningSchedule(_dateStr: string): boolean {
  return false;
}

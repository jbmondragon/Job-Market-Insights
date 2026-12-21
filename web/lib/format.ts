// Safe to use in both server and browser code. Dates are shown in UTC.
export const formatDate = (value: string | number) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

export const formatPercent = (value: number | null) => (value === null ? 'No data' : `${value}%`);

/** 'remotive' becomes 'Remotive'. */
export const sourceName = (source: string) => source.charAt(0).toUpperCase() + source.slice(1);

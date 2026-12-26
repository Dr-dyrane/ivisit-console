const validDate = value => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Both grouping and the row use the same event clock. A malformed optional
// event timestamp must not obscure a valid database-created timestamp.
export const notificationDate = notification =>
  validDate(notification?.timestamp) || validDate(notification?.created_at);

export const formatNotificationTime = (value, now = Date.now()) => {
  const date = validDate(value);
  if (!date) return '';
  const delta = Number(now) - date.getTime();
  const minutes = Math.floor(Math.abs(delta) / 60000);
  const relative = unit => delta < 0 ? "in " + unit : unit + " ago";
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return relative(minutes + 'm');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative(hours + 'h');
  const days = Math.floor(hours / 24);
  if (days < 30) return relative(days + 'd');
  if (days < 365) return relative(Math.floor(days / 30) + 'mo');
  return relative(Math.floor(days / 365) + 'y');
};

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const dayLabel = (date, now) => {
  const diffDays = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (Math.abs(diffDays) < 7) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }
  return date.toLocaleDateString();
};

export function groupNotificationsByDay(notifications, now = new Date()) {
  const list = Array.isArray(notifications) ? notifications : [];
  const buckets = new Map();

  list.forEach((notification) => {
    const date = notificationDate(notification);
    const valid = Boolean(date);
    const key = valid ? startOfDay(date).getTime() : 0;

    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        label: valid ? dayLabel(date, now) : 'Earlier',
        ts: key,
        items: [],
      });
    }
    buckets.get(key).items.push({ notification, ts: valid ? date.getTime() : 0 });
  });

  return [...buckets.values()]
    .sort((a, b) => b.ts - a.ts)
    .map((bucket) => ({
      key: bucket.key,
      label: bucket.label,
      items: bucket.items.sort((a, b) => b.ts - a.ts).map((entry) => entry.notification),
    }));
}

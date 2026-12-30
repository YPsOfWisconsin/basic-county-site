export function recentNews<T extends { data: { pubDate: Date } }>(
  posts: T[],
  now = new Date(),
): T[] {
  const cutoff = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);

  return posts
    .filter((post) => post.data.pubDate.getTime() >= cutoff.getTime())
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

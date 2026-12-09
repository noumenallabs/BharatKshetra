/**
 * Greedy, deterministic point clustering for map pins. Pure: no React, no DOM.
 *
 * Points are visited in input order. Each point joins the first existing
 * cluster whose centroid lies within `radius` (Euclidean, same units as x/y);
 * otherwise it starts a new cluster. A cluster's centroid is the mean of its
 * members and is recomputed after every join. Output order follows the first
 * member of each cluster, so it is stable for a given input.
 */
export interface ClusterInput {
  id: string;
  x: number;
  y: number;
}

export interface Cluster<T extends ClusterInput> {
  x: number;
  y: number;
  members: T[];
}

export function clusterPoints<T extends ClusterInput>(
  points: T[],
  radius: number,
): Cluster<T>[] {
  const clusters: Cluster<T>[] = [];
  const r2 = radius * radius;

  for (const point of points) {
    if (radius > 0) {
      const target = clusters.find((c) => {
        const dx = c.x - point.x;
        const dy = c.y - point.y;
        return dx * dx + dy * dy <= r2;
      });
      if (target) {
        target.members.push(point);
        const n = target.members.length;
        target.x = target.members.reduce((sum, m) => sum + m.x, 0) / n;
        target.y = target.members.reduce((sum, m) => sum + m.y, 0) / n;
        continue;
      }
    }
    clusters.push({ x: point.x, y: point.y, members: [point] });
  }

  return clusters;
}

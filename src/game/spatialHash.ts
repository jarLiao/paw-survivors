import { Enemy } from './types';

/**
 * Lightweight Spatial Hash Grid so 250+ cartoon enemies collide smoothly at 60 FPS on mobile browsers.
 */
export class SpatialHash {
  private readonly cellSize: number;
  private readonly buckets = new Map<number, Enemy[]>();
  private readonly queryResult: Enemy[] = [];

  constructor(cellSize = 84) {
    this.cellSize = cellSize;
  }

  private key(cx: number, cy: number): number {
    // Supports world coords well beyond +-100,000 px
    return ((cx + 32768) << 16) ^ (cy + 32768);
  }

  clear(): void {
    for (const bucket of this.buckets.values()) {
      bucket.length = 0;
    }
  }

  insert(enemy: Enemy): void {
    const cx = Math.floor(enemy.x / this.cellSize);
    const cy = Math.floor(enemy.y / this.cellSize);
    const k = this.key(cx, cy);
    let bucket = this.buckets.get(k);
    if (!bucket) {
      bucket = [];
      this.buckets.set(k, bucket);
    }
    bucket.push(enemy);
  }

  query(x: number, y: number, radius: number): Enemy[] {
    const out = this.queryResult;
    out.length = 0;
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = this.buckets.get(this.key(cx, cy));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          out.push(bucket[i]);
        }
      }
    }
    return out;
  }
}

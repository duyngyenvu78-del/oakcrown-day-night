/** Spatial Grid không cấp phát khi dựng lại: danh sách liên kết trên Int16Array. */
export class SpatialGrid {
  private head: Int16Array;
  private next: Int16Array;
  private readonly cols: number;
  constructor(readonly cell = 3, readonly half = 24, capacity = 512) {
    this.cols = Math.ceil((half * 2) / cell);
    this.head = new Int16Array(this.cols * this.cols).fill(-1);
    this.next = new Int16Array(capacity);
  }
  private index(v: number): number {
    return Math.max(0, Math.min(this.cols - 1, Math.floor((v + this.half) / this.cell)));
  }
  clear(): void {
    this.head.fill(-1);
  }
  insert(id: number, x: number, z: number): void {
    const c = this.index(z) * this.cols + this.index(x);
    this.next[id] = this.head[c]!;
    this.head[c] = id;
  }
  /** gọi cb cho mọi phần tử trong các ô chạm hình tròn (người gọi tự lọc khoảng cách) */
  query(x: number, z: number, r: number, cb: (id: number) => void): void {
    const x0 = this.index(x - r);
    const x1 = this.index(x + r);
    const z1 = this.index(z + r);
    for (let cz = this.index(z - r); cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        for (let id = this.head[cz * this.cols + cx]!; id >= 0; id = this.next[id]!) cb(id);
      }
    }
  }
}

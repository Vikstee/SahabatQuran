export function courseStep(id: string, completed: string[]) {
  if (completed.includes(id)) return 4;
  if (completed.includes(`${id}:quiz`)) return 3;
  if (completed.includes(`${id}:read`)) return 2;
  return 1;
}

export const coursePages = ['baca', 'latihan', 'refleksi', 'selesai'] as const;

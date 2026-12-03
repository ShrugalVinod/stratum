export const PART: number;
export function parseRange(header: string | null | undefined, size: number): [number, number] | null | undefined;
export function film(name: string, req: Request, getPart: (name: string, n: number) => Promise<Uint8Array>): Response;
export function partName(name: string, n: number): string;

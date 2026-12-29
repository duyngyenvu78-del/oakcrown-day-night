// Vercel Serverless Function: chỉ đọc mã quốc gia do hạ tầng gắn sẵn.
// Không lưu IP, không cookie, không log.
interface GeoRequest {
  headers: Record<string, string | string[] | undefined>;
}
interface GeoResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}

export default function handler(req: GeoRequest, res: GeoResponse): void {
  const raw = req.headers['x-vercel-ip-country'] ?? req.headers['cf-ipcountry'];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.toUpperCase();
  const country = value && /^[A-Z]{2}$/.test(value) && value !== 'XX' ? value : null;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*'); // cho bản Capacitor gọi chéo origin
  res.end(JSON.stringify({ country }));
}

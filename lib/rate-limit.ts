import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { redis?: Redis };

function getRedis() {
  if (!process.env.REDIS_URL) return null;
  if (!globalForRedis.redis) {
    globalForRedis.redis = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null
    });
    globalForRedis.redis.on("error", () => {});
  }
  return globalForRedis.redis;
}

export async function checkRateLimit(key: string, limit: number, windowSeconds: number) {
  const redis = getRedis();
  if (!redis) return process.env.NODE_ENV !== "production";
  try {
    if (redis.status === "wait") await redis.connect();
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const redisKey = `stargate:ratelimit:${key}:${bucket}`;
    const count = await redis.incr(redisKey);
    if (count === 1) await redis.expire(redisKey, windowSeconds + 2);
    return count <= limit;
  } catch {
    return process.env.NODE_ENV !== "production";
  }
}

export function requestAddress(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

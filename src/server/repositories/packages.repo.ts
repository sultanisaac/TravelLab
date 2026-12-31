import { getRedis } from "@/server/redis";
import { PackageSchema, type Package, type PackageCategory } from "@/types/schemas";

const KEYS = {
  pkg: (id: string) => `tl:package:${id}`,
  slug: (slug: string) => `tl:package:slug:${slug}`,
  all: "tl:packages:all",
  cat: (category: PackageCategory) => `tl:packages:cat:${category}`,
};

export const packagesRepo = {
  async save(pkg: Package): Promise<Package> {
    const validated = PackageSchema.parse(pkg);
    const redis = getRedis();
    const existing = await this.findById(validated.id);
    if (existing && existing.slug !== validated.slug) {
      await redis.del(KEYS.slug(existing.slug));
    }
    if (existing && existing.category !== validated.category) {
      await redis.zrem(KEYS.cat(existing.category), existing.id);
    }
    await redis.set(KEYS.pkg(validated.id), validated);
    await redis.set(KEYS.slug(validated.slug), validated.id);
    await redis.zadd(KEYS.all, { member: validated.id, score: validated.sortOrder });
    await redis.zadd(KEYS.cat(validated.category), {
      member: validated.id,
      score: validated.sortOrder,
    });
    return validated;
  },

  async findById(id: string): Promise<Package | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.pkg(id));
    if (!raw) return null;
    const parsed = PackageSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async findBySlug(slug: string): Promise<Package | null> {
    const redis = getRedis();
    const id = await redis.get<string>(KEYS.slug(slug));
    if (!id) return null;
    return this.findById(id);
  },

  async listAll(options?: {
    activeOnly?: boolean;
    category?: PackageCategory;
  }): Promise<Package[]> {
    const redis = getRedis();
    const key = options?.category ? KEYS.cat(options.category) : KEYS.all;
    const ids = await redis.zrange(key, 0, -1);
    const results = await Promise.all(ids.map((id) => this.findById(id)));
    const packages = results.filter((p): p is Package => p !== null);
    if (options?.activeOnly) {
      return packages.filter((p) => p.active);
    }
    return packages;
  },

  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) return;
    const redis = getRedis();
    await redis.del(KEYS.pkg(id), KEYS.slug(existing.slug));
    await redis.zrem(KEYS.all, id);
    await redis.zrem(KEYS.cat(existing.category), id);
  },
};

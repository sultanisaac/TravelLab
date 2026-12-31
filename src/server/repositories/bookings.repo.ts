import { getRedis } from "@/server/redis";
import {
  BookingSchema,
  DocumentRecordSchema,
  JamaahSchema,
  KitStatusSchema,
  RoomAssignmentSchema,
  VisaRecordSchema,
  type Booking,
  type DocumentRecord,
  type Jamaah,
  type KitStatus,
  type RoomAssignment,
  type VisaRecord,
} from "@/types/schemas";

const KEYS = {
  booking: (id: string) => `tl:booking:${id}`,
  bookingCode: (code: string) => `tl:booking:code:${code.toUpperCase()}`,
  bookingsAll: "tl:bookings:all",
  bookingsUser: (userId: string) => `tl:bookings:user:${userId}`,
  bookingsDep: (depId: string) => `tl:bookings:departure:${depId}`,
  jamaah: (id: string) => `tl:jamaah:${id}`,
  jamaahUser: (userId: string) => `tl:jamaah:user:${userId}`,
  jamaahAll: "tl:jamaah:all",
  doc: (id: string) => `tl:doc:${id}`,
  docsJamaah: (jamaahId: string) => `tl:docs:jamaah:${jamaahId}`,
  docsQueue: "tl:docs:queue",
  docsAll: "tl:docs:all",
  visa: (jamaahId: string, depId: string) => `tl:visa:${jamaahId}:${depId}`,
  visasDep: (depId: string) => `tl:visas:departure:${depId}`,
  room: (depId: string, roomNo: string) => `tl:room:${depId}:${roomNo}`,
  roomsDep: (depId: string) => `tl:rooms:departure:${depId}`,
  kit: (jamaahId: string) => `tl:kit:${jamaahId}`,
  kitsDep: (depId: string) => `tl:kits:departure:${depId}`,
};

export const bookingsRepo = {
  async saveBooking(booking: Booking): Promise<Booking> {
    const validated = BookingSchema.parse(booking);
    const redis = getRedis();
    const score = new Date(validated.createdAt).getTime();
    await redis.set(KEYS.booking(validated.id), validated);
    await redis.set(KEYS.bookingCode(validated.code), validated.id);
    await redis.zadd(KEYS.bookingsAll, { member: validated.id, score });
    await redis.zadd(KEYS.bookingsUser(validated.userId), { member: validated.id, score });
    await redis.sadd(KEYS.bookingsDep(validated.departureId), validated.id);
    return validated;
  },

  async findBookingById(id: string): Promise<Booking | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.booking(id));
    if (!raw) return null;
    const parsed = BookingSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async findBookingByCode(code: string): Promise<Booking | null> {
    const redis = getRedis();
    const id = await redis.get<string>(KEYS.bookingCode(code));
    if (!id) return null;
    return this.findBookingById(id);
  },

  async listBookingsByUser(userId: string): Promise<Booking[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.bookingsUser(userId), 0, -1, { rev: true });
    const items = await Promise.all(ids.map((id) => this.findBookingById(id)));
    return items.filter((b): b is Booking => b !== null);
  },

  async listBookingsByDeparture(departureId: string): Promise<Booking[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.bookingsDep(departureId));
    const items = await Promise.all(ids.map((id) => this.findBookingById(id)));
    return items.filter((b): b is Booking => b !== null);
  },

  async listAllBookings(): Promise<Booking[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.bookingsAll, 0, -1, { rev: true });
    const items = await Promise.all(ids.map((id) => this.findBookingById(id)));
    return items.filter((b): b is Booking => b !== null);
  },

  async moveBookingDeparture(bookingId: string, oldDepId: string, newDepId: string): Promise<void> {
    const redis = getRedis();
    await redis.srem(KEYS.bookingsDep(oldDepId), bookingId);
    await redis.sadd(KEYS.bookingsDep(newDepId), bookingId);
  },

  // Jamaah
  async saveJamaah(jamaah: Jamaah): Promise<Jamaah> {
    const validated = JamaahSchema.parse(jamaah);
    const redis = getRedis();
    await redis.set(KEYS.jamaah(validated.id), validated);
    await redis.sadd(KEYS.jamaahUser(validated.userId), validated.id);
    await redis.sadd(KEYS.jamaahAll, validated.id);
    return validated;
  },

  async findJamaahById(id: string): Promise<Jamaah | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.jamaah(id));
    if (!raw) return null;
    const parsed = JamaahSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listJamaahByUser(userId: string): Promise<Jamaah[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.jamaahUser(userId));
    const items = await Promise.all(ids.map((id) => this.findJamaahById(id)));
    return items.filter((j): j is Jamaah => j !== null);
  },

  async listAllJamaah(): Promise<Jamaah[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.jamaahAll);
    const items = await Promise.all(ids.map((id) => this.findJamaahById(id)));
    return items.filter((j): j is Jamaah => j !== null);
  },

  // Documents
  async saveDocument(doc: DocumentRecord): Promise<DocumentRecord> {
    const validated = DocumentRecordSchema.parse(doc);
    const redis = getRedis();
    await redis.set(KEYS.doc(validated.id), validated);
    await redis.sadd(KEYS.docsJamaah(validated.jamaahId), validated.id);
    await redis.sadd(KEYS.docsAll, validated.id);
    if (validated.status === "uploaded" || validated.status === "in_review") {
      await redis.zadd(KEYS.docsQueue, {
        member: validated.id,
        score: new Date(validated.uploadedAt).getTime(),
      });
    } else {
      await redis.zrem(KEYS.docsQueue, validated.id);
    }
    return validated;
  },

  async findDocumentById(id: string): Promise<DocumentRecord | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.doc(id));
    if (!raw) return null;
    const parsed = DocumentRecordSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listDocumentsByJamaah(jamaahId: string): Promise<DocumentRecord[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.docsJamaah(jamaahId));
    const items = await Promise.all(ids.map((id) => this.findDocumentById(id)));
    return items.filter((d): d is DocumentRecord => d !== null);
  },

  async listPendingDocumentsQueue(): Promise<DocumentRecord[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.docsQueue, 0, -1);
    const items = await Promise.all(ids.map((id) => this.findDocumentById(id)));
    return items.filter((d): d is DocumentRecord => d !== null);
  },

  async listAllDocuments(): Promise<DocumentRecord[]> {
    const redis = getRedis();
    const ids = await redis.smembers(KEYS.docsAll);
    const items = await Promise.all(ids.map((id) => this.findDocumentById(id)));
    return items.filter((d): d is DocumentRecord => d !== null);
  },

  // Visas
  async saveVisa(visa: VisaRecord): Promise<VisaRecord> {
    const validated = VisaRecordSchema.parse(visa);
    const redis = getRedis();
    await redis.set(KEYS.visa(validated.jamaahId, validated.departureId), validated);
    await redis.sadd(KEYS.visasDep(validated.departureId), validated.jamaahId);
    return validated;
  },

  async findVisa(jamaahId: string, departureId: string): Promise<VisaRecord | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.visa(jamaahId, departureId));
    if (!raw) return null;
    const parsed = VisaRecordSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listVisasByDeparture(departureId: string): Promise<VisaRecord[]> {
    const redis = getRedis();
    const jamaahIds = await redis.smembers(KEYS.visasDep(departureId));
    const items = await Promise.all(jamaahIds.map((jId) => this.findVisa(jId, departureId)));
    return items.filter((v): v is VisaRecord => v !== null);
  },

  // Rooms
  async saveRoom(room: RoomAssignment): Promise<RoomAssignment> {
    const validated = RoomAssignmentSchema.parse(room);
    const redis = getRedis();
    await redis.set(KEYS.room(validated.departureId, validated.roomNo), validated);
    await redis.sadd(KEYS.roomsDep(validated.departureId), validated.roomNo);
    return validated;
  },

  async listRoomsByDeparture(departureId: string): Promise<RoomAssignment[]> {
    const redis = getRedis();
    const roomNos = await redis.smembers(KEYS.roomsDep(departureId));
    const items = await Promise.all(
      roomNos.map(async (no) => {
        const raw = await redis.get<unknown>(KEYS.room(departureId, no));
        const parsed = RoomAssignmentSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    );
    return items.filter((r): r is RoomAssignment => r !== null);
  },

  async deleteRoom(departureId: string, roomNo: string): Promise<void> {
    const redis = getRedis();
    await redis.del(KEYS.room(departureId, roomNo));
    await redis.srem(KEYS.roomsDep(departureId), roomNo);
  },

  // Kits
  async saveKit(kit: KitStatus): Promise<KitStatus> {
    const validated = KitStatusSchema.parse(kit);
    const redis = getRedis();
    await redis.set(KEYS.kit(validated.jamaahId), validated);
    await redis.sadd(KEYS.kitsDep(validated.departureId), validated.jamaahId);
    return validated;
  },

  async findKit(jamaahId: string): Promise<KitStatus | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.kit(jamaahId));
    if (!raw) return null;
    const parsed = KitStatusSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listKitsByDeparture(departureId: string): Promise<KitStatus[]> {
    const redis = getRedis();
    const jamaahIds = await redis.smembers(KEYS.kitsDep(departureId));
    const items = await Promise.all(jamaahIds.map((jId) => this.findKit(jId)));
    return items.filter((k): k is KitStatus => k !== null);
  },
};

import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../common/errors/AppError.js';
import { hasCode } from '../../common/prismaErrors.js';
import { generateSlug } from './slug.js';
import type { CreateInvitationInput, UpdateInvitationInput } from './invitations.schema.js';
import type { StorageService } from '../photos/storage.js';

const MAX_PER_USER = 5;

const photosSelect = {
  select: { id: true, url: true, order: true },
  orderBy: { order: 'asc' },
} as const;

// اللي صاحب الدعوة بيشوفه
const ownerSelect = {
  id: true,
  slug: true,
  groomNameAr: true,
  groomNameEn: true,
  brideNameAr: true,
  brideNameEn: true,
  weddingDate: true,
  venueName: true,
  venueAddress: true,
  lat: true,
  lng: true,
  createdAt: true,
  updatedAt: true,
  photos: photosSelect,
} as const;

// اللي الزائر بيشوفه: من غير id ولا userId ولا تواريخ داخلية
const publicSelect = {
  slug: true,
  groomNameAr: true,
  groomNameEn: true,
  brideNameAr: true,
  brideNameEn: true,
  weddingDate: true,
  venueName: true,
  venueAddress: true,
  lat: true,
  lng: true,
  photos: photosSelect,
} as const;

export class InvitationsService {
  constructor(private readonly db: PrismaClient , private readonly storage:StorageService) {}

  async create(userId: string, input: CreateInvitationInput) {
    const count = await this.db.invitation.count({ where: { userId } });
    if (count >= MAX_PER_USER) {
      throw new AppError(400, `You can create up to ${MAX_PER_USER} invitations`);
    }

    // لو الـ slug اتكرر بالصدفة (نادر جداً) نحاول تاني
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.db.invitation.create({
          data: {
            ...input,
            userId,
            slug: generateSlug(input.groomNameEn, input.brideNameEn),
          },
          select: ownerSelect,
        });
      } catch (err) {
        if (!hasCode(err, 'P2002')) throw err;
      }
    }
    throw new AppError(500, 'Could not generate a unique link, try again');
  }

  listMine(userId: string) {
    return this.db.invitation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: ownerSelect,
    });
  }

  async getMine(userId: string, id: string) {
    const invitation = await this.db.invitation.findFirst({
      where: { id, userId },
      select: ownerSelect,
    });
    if (!invitation) throw new AppError(404, 'Invitation not found');
    return invitation;
  }

  async update(userId: string, id: string, input: UpdateInvitationInput) {
    try {
      // where بيجمع id و userId: لو الدعوة مش بتاعتك بتتعامل كأنها مش موجودة
      return await this.db.invitation.update({
        where: { id, userId },
        data: input,
        select: ownerSelect,
      });
    } catch (err) {
      if (hasCode(err, 'P2025')) throw new AppError(404, 'Invitation not found');
      throw err;
    }
  }

   async remove(userId: string, id: string) {
    const invitation = await this.db.invitation.findFirst({
      where: { id, userId },
      select: { photos: { select: { publicId: true } } },
    });
    if (!invitation) throw new AppError(404, 'Invitation not found');

    try {
      await this.db.invitation.delete({ where: { id, userId } });
    } catch (err) {
      if (hasCode(err, 'P2025')) throw new AppError(404, 'Invitation not found');
      throw err;
    }

    await this.storage
      .deleteMany(invitation.photos.map((p) => p.publicId))
      .catch((e) => console.error('Cloudinary cleanup failed', e));
  }

  async getPublic(slug: string) {
    const invitation = await this.db.invitation.findUnique({
      where: { slug },
      select: publicSelect,
    });
    if (!invitation) throw new AppError(404, 'Invitation not found');
    return invitation;
  }
}
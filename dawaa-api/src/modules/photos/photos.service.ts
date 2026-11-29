import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../common/errors/AppError.js';
import type { StorageService } from './storage.js';

const MAX_PHOTOS = 12;
const photoSelect = { id: true, url: true, order: true } as const;

export class PhotosService {
  constructor(
    private readonly db: PrismaClient,
    private readonly storage: StorageService,
  ) {}

  private async assertOwner(userId: string, invitationId: string) {
    const found = await this.db.invitation.findFirst({
      where: { id: invitationId, userId },
      select: { id: true },
    });
    if (!found) throw new AppError(404, 'Invitation not found');
  }

  async upload(userId: string, invitationId: string, files: Express.Multer.File[]) {
    if (files.length === 0) throw new AppError(400, 'No images uploaded (field name: photos)');
    await this.assertOwner(userId, invitationId);

    const current = await this.db.photo.count({ where: { invitationId } });
    if (current + files.length > MAX_PHOTOS) {
      throw new AppError(400, `Max ${MAX_PHOTOS} photos per invitation (you have ${current})`);
    }

    const folder = `dawaa/invitations/${invitationId}`;
    const uploaded = await Promise.all(files.map((f) => this.storage.upload(f.buffer, folder)));

    const { _max } = await this.db.photo.aggregate({
      where: { invitationId },
      _max: { order: true },
    });
    const start = (_max.order ?? -1) + 1;

    try {
      await this.db.photo.createMany({
        data: uploaded.map((u, i) => ({
          invitationId,
          url: u.url,
          publicId: u.publicId,
          order: start + i,
        })),
      });
    } catch (err) {
      // الداتا بيز فشلت: نمسح الصور من Cloudinary عشان متفضلش يتيمة
      await this.storage.deleteMany(uploaded.map((u) => u.publicId)).catch(() => {});
      throw err;
    }

    return this.db.photo.findMany({
      where: { invitationId },
      orderBy: { order: 'asc' },
      select: photoSelect,
    });
  }

  async remove(userId: string, photoId: string) {
    const photo = await this.db.photo.findFirst({
      where: { id: photoId, invitation: { userId } },
      select: { id: true, publicId: true },
    });
    if (!photo) throw new AppError(404, 'Photo not found');

    await this.db.photo.delete({ where: { id: photo.id } });
    await this.storage.deleteMany([photo.publicId]).catch((e) => console.error('Cloudinary cleanup failed', e));
  }

  async reorder(userId: string, invitationId: string, photoIds: string[]) {
    await this.assertOwner(userId, invitationId);

    const existing = await this.db.photo.findMany({
      where: { invitationId },
      select: { id: true },
    });

    const sameSet =
      new Set(photoIds).size === photoIds.length &&
      photoIds.length === existing.length &&
      existing.every((p) => photoIds.includes(p.id));
    if (!sameSet) throw new AppError(400, 'photoIds must contain each photo of this invitation exactly once');

    await this.db.$transaction(
      photoIds.map((id, index) => this.db.photo.update({ where: { id }, data: { order: index } })),
    );

    return this.db.photo.findMany({
      where: { invitationId },
      orderBy: { order: 'asc' },
      select: photoSelect,
    });
  }
}
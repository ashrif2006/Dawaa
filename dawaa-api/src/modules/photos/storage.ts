import { v2 as cloudinary } from 'cloudinary';

export interface StorageService {
  upload(buffer: Buffer, folder: string): Promise<{ url: string; publicId: string }>;
  deleteMany(publicIds: string[]): Promise<void>;
}

export class CloudinaryStorage implements StorageService {
  constructor(cfg: { cloudName: string; apiKey: string; apiSecret: string }) {
    cloudinary.config({
      cloud_name: cfg.cloudName,
      api_key: cfg.apiKey,
      api_secret: cfg.apiSecret,
      secure: true,
    });
  }

  upload(buffer: Buffer, folder: string) {
    return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'] },
          (err, result) => {
            if (err || !result) return reject(err ?? new Error('Upload failed'));
            resolve({ url: result.secure_url, publicId: result.public_id });
          },
        )
        .end(buffer);
    });
  }

  async deleteMany(publicIds: string[]) {
    if (publicIds.length === 0) return;
    await cloudinary.api.delete_resources(publicIds);
  }
}
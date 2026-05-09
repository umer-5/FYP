import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';

// ✅ Cloudinary configuration (uses environment variables)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a file buffer to Cloudinary using upload_stream.
 * @param {Buffer} buffer - The file buffer (from multer memoryStorage)
 * @param {string} folder - Target folder name in Cloudinary
 * @param {string} [fileName] - Optional descriptive file name for easier management
 * @returns {Promise<{ url: string, public_id: string }>}
 */
export const uploadToCloudinary = async (buffer, folder, fileName = '') => {
  if (!buffer) throw new Error('No file buffer provided.');
  if (!folder) throw new Error('Folder name is required.');

  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'auto',
          public_id: fileName ? `${fileName}-${Date.now()}` : undefined,
          overwrite: true,
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      streamifier.createReadStream(buffer).pipe(stream);
    });

    return {
      url: result.secure_url,
      public_id: result.public_id,
    };
  } catch (err) {
    console.error('❌ Cloudinary upload failed:', err.message);
    throw new Error('File upload failed. Please try again.');
  }
};

/**
 * Deletes a file from Cloudinary by its public_id
 * @param {string} publicId - Cloudinary public_id of the file
 * @returns {Promise<void>}
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) throw new Error('Public ID is required for deletion.');

  try {
    await cloudinary.uploader.destroy(publicId);
    console.log(`✅ Deleted file from Cloudinary: ${publicId}`);
  } catch (err) {
    console.error('❌ Cloudinary deletion failed:', err.message);
    throw new Error('Failed to delete file from Cloudinary.');
  }
};

/**
 * Resolve a Cloudinary public_id for destroy(), from stored { public_id }, URL string, or legacy { url }.
 * @param {string|{ public_id?: string, url?: string }|null|undefined} stored
 * @returns {string|null}
 */
export const resolveCloudinaryPublicIdForDelete = (stored) => {
  if (!stored) return null;
  if (typeof stored === 'object' && stored.public_id) return String(stored.public_id);
  const url = typeof stored === 'string' ? stored : stored.url;
  if (!url || typeof url !== 'string') return null;
  const marker = '/upload/';
  const i = url.indexOf(marker);
  if (i === -1) return null;
  let tail = url.slice(i + marker.length);
  tail = tail.replace(/^v\d+\//, '');
  tail = tail.split('?')[0];
  return tail || null;
};

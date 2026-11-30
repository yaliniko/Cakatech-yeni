import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from 'payload'

import { anyone, loggedIn } from '@/access'
import { revalidateHooks } from '@/hooks/revalidateSite'

// Vercel'de dosya sistemi salt okunurdur: Blob token'ı yoksa Payload dosyayı diske yazmaya çalışıp
// anlaşılmaz bir hatayla düşer (büyük dosyalarda da 4.5 MB sınırına takılır). Yükleme başlamadan
// panelde ne yapılacağını söyleyen bir hata ver.
const requireBlobStorageOnVercel: CollectionBeforeOperationHook = ({ args, operation }) => {
  const isUpload = operation === 'create' || (operation === 'update' && Boolean(args.req?.file))
  if (isUpload && process.env.VERCEL && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new APIError(
      'Görsel deposu bağlı değil: Vercel → Storage → Blob (Public) oluşturup projeye bağlayın, sonra Redeploy edin.',
      503,
      null,
      true,
    )
  }
  return args
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Görsel', plural: 'Görseller' },
  admin: { group: 'İçerik' },
  access: {
    read: anyone,
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: { ...revalidateHooks, beforeOperation: [requireBlobStorageOnVercel] },
  fields: [
    {
      name: 'alt',
      label: 'Alt metin',
      type: 'text',
      required: true,
      localized: true,
    },
  ],
  upload: {
    // 'image/*' yerine sharp'ın açabildiği türler: iPhone HEIC/HEIF dosyaları sunucuda işlenemiyor,
    // bu liste sayesinde panel yüklemeden önce "geçersiz dosya türü" der (HEIC → JPG'ye çevirip yükleyin).
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/gif',
      'image/svg+xml',
    ],
    focalPoint: true,
    // Orijinal dosya olduğu gibi saklanır (SVG logolar bozulmasın); boyutlar webp üretilir.
    imageSizes: [
      { name: 'thumb', width: 400, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'card', width: 900, formatOptions: { format: 'webp', options: { quality: 82 } } },
      { name: 'hero', width: 1920, formatOptions: { format: 'webp', options: { quality: 82 } } },
    ],
    adminThumbnail: 'thumb',
  },
}

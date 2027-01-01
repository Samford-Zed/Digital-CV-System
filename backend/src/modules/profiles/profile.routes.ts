import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../../middleware/auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { profileController as c } from './profile.controller.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, done) => {
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) done(null, true);
  else done(new AppError(400, 'INVALID_IMAGE_TYPE', 'Upload a JPEG, PNG, or WebP image.'));
} }).single('photo');
function profilePhotoUpload(req: Parameters<typeof upload>[0], res: Parameters<typeof upload>[1], next: Parameters<typeof upload>[2]) {
  upload(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return next(new AppError(413, 'PHOTO_TOO_LARGE', 'Profile photos must be 5 MB or smaller.'));
    next(error);
  });
}
const router = Router();
router.use(authenticate, authorize('STUDENT'));
router.get('/me', c.get);
router.put('/me', c.save);
router.post('/me/photo', profilePhotoUpload, c.uploadPhoto);
router.delete('/me/photo', c.deletePhoto);
router.get('/me/photo', c.getPhoto);
export default router;

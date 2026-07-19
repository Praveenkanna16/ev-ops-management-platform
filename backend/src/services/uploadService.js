const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^\w.\-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /jpeg|jpg|png|pdf|webp/.test(file.mimetype);
    cb(ok ? null : new Error('Only images and PDF files are allowed'), ok);
  },
});

const configureCloudinary = () => {
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    return true;
  }
  return false;
};

const persistUpload = async (file) => {
  const useCloud = process.env.UPLOAD_MODE === 'cloudinary' && configureCloudinary();
  if (useCloud) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'voltpulse',
      resource_type: 'auto',
    });
    fs.unlinkSync(file.path);
    return {
      filename: file.originalname,
      url: result.secure_url,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  return {
    filename: file.originalname,
    url: `/uploads/${file.filename}`,
    mimeType: file.mimetype,
    size: file.size,
  };
};

module.exports = { upload, persistUpload, uploadsDir };

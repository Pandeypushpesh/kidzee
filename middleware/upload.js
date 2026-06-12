const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Isolated uploads directory path
const uploadDir = path.resolve(__dirname, '../uploads');

// Ensure destination folder exists at startup
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Define Disk Storage options
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // gallery-timestamp.ext sequence format
    const timestamp = Date.now();
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `gallery-${timestamp}${ext}`);
  },
});

// Validation filter for images only
const fileFilter = (req, file, cb) => {
  const allowedExtensions = /jpeg|jpg|png|gif|webp/;
  const mimetype = file.mimetype;
  const extname = path.extname(file.originalname).toLowerCase();

  const isMimeValid = allowedExtensions.test(mimetype);
  const isExtValid = allowedExtensions.test(extname);

  if (isMimeValid && isExtValid) {
    return cb(null, true);
  }
  
  cb(new Error('Validation Failed: Only image binaries (PNG, JPG, JPEG, GIF, WEBP) are accepted!'));
};

// Limit uploads to 5MB
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = upload;

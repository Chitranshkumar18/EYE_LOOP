
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

// Configure Multer using memory storage
const storage = multer.memoryStorage();

// Allow only supported image formats
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(
      new ApiError(400, "Only JPEG, PNG, WEBP and AVIF images are allowed"),
      false
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
});

// Single image upload middleware
const uploadSingleImage = (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, "Image size must be below 5 MB"));
      }

      return next(new ApiError(400, err.message));
    }

    if (err) {
      return next(err);
    }

    next();
  });
};

export { uploadSingleImage };

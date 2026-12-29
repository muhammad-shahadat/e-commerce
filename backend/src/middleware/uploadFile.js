import createHttpError from "http-errors";
import multer from "multer";
import path from "path";

import { MAX_FILE_SIZE, ALLOWED_IMAGE_FILE_TYPES } from "../../config/fileFilterConfig.js";


// Multer Storage Configuration (For Cloudinary)
// [CHANGE: instead diskStorage use memoryStorage]

const storage = multer.memoryStorage();


const imageFileFilter = (req, file, cb) =>{
    const fileExtname = path.extname(file.originalname).toLowerCase().substring(1);

    if(!ALLOWED_IMAGE_FILE_TYPES.includes(fileExtname)){
        return cb(createHttpError(400, `Only ${ALLOWED_IMAGE_FILE_TYPES.join(', ')} files are allowed`));
    }

    // MIME type check (extra security)
    if (!file.mimetype.startsWith('image/')) {
        return cb(createHttpError(400, "Invalid image file – MIME type not allowed"));
    }

    cb(null, true);

}

export const validateImageMagicBytes = (req, res, next) => {
    const files = Object.values(req.files || {}).flat();

    for (const file of files) {
        const isJpeg = file.buffer.length >= 3 &&
            file.buffer[0] === 0xff &&
            file.buffer[1] === 0xd8 &&
            file.buffer[2] === 0xff;
        const isPng = file.buffer.length >= 8 &&
            file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        const extension = path.extname(file.originalname).toLowerCase();
        const matchesAllowedFormat =
            (isJpeg && ['.jpg', '.jpeg'].includes(extension) && file.mimetype === 'image/jpeg') ||
            (isPng && extension === '.png' && file.mimetype === 'image/png');

        if (!matchesAllowedFormat) {
            return next(createHttpError(400, 'Invalid image file content'));
        }
    }

    next();
};



const imageUpload = multer({
    storage: storage,
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
    fileFilter: imageFileFilter,

});



export default imageUpload;
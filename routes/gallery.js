const express = require('express');
const router = express.Router();
const Gallery = require('../models/Gallery');
const verifyToken = require('../middleware/auth');
const upload = require('../middleware/upload');
const { sendUploadNotification } = require('../config/nodemailer');

/**
 * @route   GET /api/gallery
 * @desc    Get all gallery images, sorted by newest first
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    // Sort by uploadedAt descending
    const items = await Gallery.find().sort({ uploadedAt: -1 });
    return res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error(`Error fetching gallery items: ${error.message}`);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to load gallery items' 
    });
  }
});

/**
 * @route   POST /api/gallery/upload
 * @desc    Upload binary image, write to DB, and fire email notification
 * @access  Private (JWT)
 */
router.post('/upload', verifyToken, (req, res) => {
  // Use manual multer processor callback to catch verification/type errors gracefully
  upload.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ 
        success: false, 
        message: err.message 
      });
    }

    try {
      const { caption } = req.body;
      
      if (!req.file) {
        return res.status(400).json({ 
          success: false, 
          message: 'An image file parameter named "image" is required' 
        });
      }

      if (!caption || !caption.trim()) {
        return res.status(400).json({ 
          success: false, 
          message: 'A caption string is required' 
        });
      }

      // Static path route relative to local uploads folder
      const imageUrl = `/uploads/${req.file.filename}`;

      // Create new gallery record
      const galleryItem = new Gallery({
        imageUrl,
        caption: caption.trim(),
      });

      await galleryItem.save();

      // Fire-and-forget notification notification loop
      sendUploadNotification(galleryItem.caption, galleryItem.imageUrl)
        .catch(emailError => console.error(`Asynchronous email failed: ${emailError.message}`));

      return res.status(201).json({
        success: true,
        message: 'Image uploaded successfully',
        data: galleryItem,
      });

    } catch (error) {
      console.error(`Error handling gallery upload: ${error.message}`);
      return res.status(500).json({ 
        success: false, 
        message: 'Internal server error while saving upload' 
      });
    }
  });
});

/**
 * @route   DELETE /api/gallery/:id
 * @desc    Delete a gallery image by ID and remove its physical file
 * @access  Private (JWT)
 */
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const item = await Gallery.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Gallery item not found',
      });
    }

    // Physical file deletion from local uploads directory
    const fs = require('fs');
    const path = require('path');
    const relativePath = item.imageUrl; // e.g. "/uploads/gallery-xyz.png"
    const absolutePath = path.join(__dirname, '..', relativePath);

    if (fs.existsSync(absolutePath)) {
      try {
        fs.unlinkSync(absolutePath);
        console.log(`Deleted local file: ${absolutePath}`);
      } catch (err) {
        console.error(`Error deleting local file ${absolutePath}: ${err.message}`);
      }
    } else {
      console.warn(`File to delete not found on disk: ${absolutePath}`);
    }

    await Gallery.findByIdAndDelete(req.params.id);

    return res.json({
      success: true,
      message: 'Gallery photo deleted successfully',
    });
  } catch (error) {
    console.error(`Error deleting gallery item: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while deleting photo',
    });
  }
});

module.exports = router;


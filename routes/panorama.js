const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Panorama = require('../models/Panorama');
const verifyToken = require('../middleware/auth');
const upload = require('../middleware/upload');

/**
 * @route   GET /api/panorama
 * @desc    Get the latest custom 360 panorama image
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const activePano = await Panorama.findOne().sort({ uploadedAt: -1 });
    return res.json({
      success: true,
      data: activePano,
    });
  } catch (error) {
    console.error(`Error fetching panorama: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve panorama image',
    });
  }
});

/**
 * @route   POST /api/panorama/upload
 * @desc    Upload a new custom 360 panorama image
 * @access  Private (JWT)
 */
router.post('/upload', verifyToken, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'An image file parameter named "image" is required',
        });
      }

      // Find and delete any existing custom panorama files from disk to prevent storage leaks
      const existingPanos = await Panorama.find();
      for (const pano of existingPanos) {
        const absolutePath = path.join(__dirname, '..', pano.imageUrl);
        if (fs.existsSync(absolutePath)) {
          try {
            fs.unlinkSync(absolutePath);
            console.log(`Cleaned up previous panorama file: ${absolutePath}`);
          } catch (unlinkErr) {
            console.error(`Error deleting previous panorama: ${unlinkErr.message}`);
          }
        }
      }

      // Remove the old documents from database
      await Panorama.deleteMany({});

      // Create new panorama document
      const imageUrl = `/uploads/${req.file.filename}`;
      const newPano = new Panorama({ imageUrl });
      await newPano.save();

      return res.status(201).json({
        success: true,
        message: '360° panorama image uploaded successfully',
        data: newPano,
      });

    } catch (error) {
      console.error(`Error uploading panorama: ${error.message}`);
      return res.status(500).json({
        success: false,
        message: 'Internal server error while saving panorama image',
      });
    }
  });
});

/**
 * @route   DELETE /api/panorama
 * @desc    Reset panorama back to the default image by removing custom files and documents
 * @access  Private (JWT)
 */
router.delete('/', verifyToken, async (req, res) => {
  try {
    const existingPanos = await Panorama.find();
    
    // Physical file deletion from local uploads directory
    for (const pano of existingPanos) {
      const absolutePath = path.join(__dirname, '..', pano.imageUrl);
      if (fs.existsSync(absolutePath)) {
        try {
          fs.unlinkSync(absolutePath);
          console.log(`Unlinked panorama file: ${absolutePath}`);
        } catch (unlinkErr) {
          console.error(`Error deleting panorama file: ${unlinkErr.message}`);
        }
      }
    }

    // Delete database entries
    await Panorama.deleteMany({});

    return res.json({
      success: true,
      message: '360° panorama reset to default successfully',
    });

  } catch (error) {
    console.error(`Error resetting panorama: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while resetting panorama',
    });
  }
});

module.exports = router;

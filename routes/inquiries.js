const express = require('express');
const router = express.Router();
const Inquiry = require('../models/Inquiry');
const { sendInquiryConfirmation } = require('../config/nodemailer');

/**
 * @route   POST /api/inquiries
 * @desc    Submit a new admissions inquiry and dispatch confirmation email to applicant
 * @access  Public
 */
router.post('/', async (req, res) => {
  try {
    const { parentName, parentPhone, desiredProgram, parentEmail, parentMessage } = req.body;

    // Validation
    if (!parentName || !parentName.trim()) {
      return res.status(400).json({ success: false, message: "Parent's name is required" });
    }
    if (!parentPhone || !parentPhone.trim()) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }
    if (!desiredProgram || !desiredProgram.trim()) {
      return res.status(400).json({ success: false, message: "Desired program selection is required" });
    }
    if (!parentEmail || !parentEmail.trim()) {
      return res.status(400).json({ success: false, message: "Email address is required" });
    }

    // Persist inquiry in the database
    const newInquiry = new Inquiry({
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      desiredProgram: desiredProgram.trim(),
      parentEmail: parentEmail.trim(),
      parentMessage: parentMessage ? parentMessage.trim() : '',
    });

    await newInquiry.save();

    // Fire-and-forget welcome email dispatch to parent
    sendInquiryConfirmation(newInquiry.parentEmail, newInquiry.parentName, newInquiry.desiredProgram)
      .catch(mailError => console.error(`Asynchronous applicant welcome email failed: ${mailError.message}`));

    return res.status(201).json({
      success: true,
      message: 'Inquiry submitted successfully. Confirmation email dispatched.',
      data: newInquiry,
    });

  } catch (error) {
    console.error(`Error saving admissions inquiry: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while saving inquiry',
    });
  }
});

module.exports = router;

const nodemailer = require('nodemailer');

// Set up SMTP Transporter using environment variables
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_PORT === '465', // true for 465, false for others
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

/**
 * Sends a confirmation email to the Director when a new gallery image is uploaded.
 * @param {string} caption - The caption of the uploaded image.
 * @param {string} imageUrl - The URL or local path of the uploaded image.
 */
const sendUploadNotification = async (caption, imageUrl) => {
  try {
    const directorEmail = process.env.DIRECTOR_EMAIL || 'director@kidzeehochar.com';
    
    // Check if credentials are placeholders or empty
    if (!process.env.SMTP_USER || process.env.SMTP_USER === 'test_smtp_user') {
      console.warn('Nodemailer: SMTP credentials are not configured or are set to default placeholders. Email notification skipped.');
      console.log(`[Email Mock Output] To: ${directorEmail}`);
      console.log(`[Email Mock Output] Subject: New Gallery Upload Confirmation - Kidzee Hochar`);
      console.log(`[Email Mock Output] Content: A new image has been uploaded to the school gallery.\nCaption: "${caption}"\nImage URL/Path: ${imageUrl}`);
      return { success: true, mock: true };
    }

    const mailOptions = {
      from: `"Kidzee Hochar Website Admin" <${process.env.SMTP_USER}>`,
      to: directorEmail,
      subject: 'New Gallery Upload Confirmation - Kidzee Hochar, Ranchi',
      text: `Hello Director,\n\nA new photo has been successfully uploaded to the Kidzee Hochar gallery.\n\nCaption: "${caption}"\nImage URL/Path: ${imageUrl}\n\nThis is an automated notification.\n\nBest Regards,\nKidzee Hochar Website Engine`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; padding: 20px;">
          <h2 style="color: #9E3795; text-align: center;">Kidzee Hochar, Ranchi</h2>
          <p>Hello Director,</p>
          <p>A new photo has been successfully uploaded to the Kidzee Hochar gallery website.</p>
          <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #F1C40F; margin: 15px 0;">
            <strong>Caption:</strong> "${caption}"
          </div>
          <p>You can view this image directly on the live website.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #777; text-align: center;">
            This is an automated notification from the Kidzee Hochar website engine.
          </p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Upload notification email sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email notification: ${error.message}`);
    // We do not crash the app if the email service fails, we just log the failure
    return { success: false, error: error.message };
  }
};

/**
 * Sends a welcome and confirmation email to the admissions applicant.
 * @param {string} parentEmail - The email of the parent applicant.
 * @param {string} parentName - The name of the parent.
 * @param {string} desiredProgram - The program applied for (e.g. playgroup, nursery, jrkg, srkg).
 */
const sendInquiryConfirmation = async (parentEmail, parentName, desiredProgram) => {
  try {
    const programNames = {
      playgroup: 'Playgroup (1.5 - 2.5 Years)',
      nursery: 'Nursery (2.5 - 3.5 Years)',
      jrkg: 'Junior KG (3.5 - 4.5 Years)',
      srkg: 'Senior KG (4.5 - 5.5 Years)',
    };
    const programTitle = programNames[desiredProgram] || desiredProgram;

    if (!process.env.SMTP_USER || process.env.SMTP_USER === 'test_smtp_user') {
      console.warn('Nodemailer: SMTP credentials are not configured or are set to default placeholders. Email notification skipped.');
      console.log(`[Email Mock Output] To: ${parentEmail}`);
      console.log(`[Email Mock Output] Subject: Admissions Inquiry Received - Kidzee Hochar`);
      console.log(`[Email Mock Output] Content: Welcome ${parentName}! Your admissions inquiry for the program "${programTitle}" has been received. We look forward to meeting you and your child soon!`);
      return { success: true, mock: true };
    }

    const mailOptions = {
      from: `"Kidzee Hochar Admissions" <${process.env.SMTP_USER}>`,
      to: parentEmail,
      subject: 'Admissions Inquiry Confirmation - Kidzee Hochar, Ranchi',
      text: `Hello ${parentName},\n\nThank you for reaching out to Kidzee Hochar, Ranchi! We have successfully received your admissions inquiry for the "${programTitle}" program.\n\nOur admissions officer will contact you shortly on your provided contact details to discuss the curriculum, fee structure, and arrange a campus visit.\n\nWarm regards,\nDirector Admissions Desk\nKidzee Hochar, Ranchi\nKanke Ring Road`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; padding: 25px; border-top: 6px solid #9E3795;">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="display: inline-block; width: 50px; height: 50px; background-color: #F1C40F; border-radius: 50%; text-align: center; line-height: 50px; color: #9E3795; font-size: 24px; font-weight: bold; margin-bottom: 10px;">K</div>
            <h2 style="color: #9E3795; margin: 0; font-family: 'Outfit', sans-serif;">Kidzee Hochar, Ranchi</h2>
            <p style="color: #666; font-size: 14px; margin: 5px 0 0 0;">Nurturing India's Gen Next Preschoolers</p>
          </div>
          <p>Hello <strong>${parentName}</strong>,</p>
          <p>Thank you for your interest in Kidzee Hochar, Ranchi! We are excited to receive your admissions inquiry for your child.</p>
          
          <div style="background-color: #f9f9f9; padding: 18px; border-left: 4px solid #9E3795; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Selected Program:</strong> ${programTitle}</p>
            <p style="margin: 0; font-size: 14px;"><strong>Status:</strong> Processing Inquiry (Admissions Open for 2026-27)</p>
          </div>

          <p>Our admissions representative will call you shortly to discuss next steps, provide details on our customized "iLLUME" curriculum, explain fees, and schedule a physical campus tour for you and your child.</p>

          <p style="margin-top: 25px;">Warm regards,</p>
          <p style="margin: 0; font-weight: bold; color: #9E3795;">Admissions Desk Office</p>
          <p style="margin: 0; font-size: 13px; color: #666;">Kidzee Hochar, Kanke Ring Road, Ranchi</p>
          <p style="margin: 0; font-size: 13px; color: #666;">Mob: +91-9341165820</p>
          
          <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;">
          <p style="font-size: 11px; color: #999; text-align: center; margin: 0;">
            This email was sent to ${parentEmail} confirming your inquiry submission. If you did not make this request, please contact us.
          </p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Inquiry confirmation email sent to applicant: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email to applicant: ${error.message}`);
    return { success: false, error: error.message };
  }
};

module.exports = {
  transporter,
  sendUploadNotification,
  sendInquiryConfirmation,
};


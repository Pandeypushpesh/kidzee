const mongoose = require('mongoose');
require('dotenv').config();
const Admin = require('../models/Admin');

const seedAdmin = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kidzee';
    await mongoose.connect(mongoUri);
    console.log('Database connected. Checking admin credentials...');

    // Use default values if environment variables are not set
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@kidzeehochar.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'KidzeeAdmin2026!';

    const adminExists = await Admin.findOne({ email: adminEmail });
    if (adminExists) {
      console.log(`Admin user "${adminEmail}" already exists. Seeding skipped.`);
      process.exit(0);
    }

    const newAdmin = new Admin({
      email: adminEmail,
      password: adminPassword, // Will be hashed by pre-save schema hook
    });

    await newAdmin.save();
    console.log('\n=========================================');
    console.log('ADMIN SEED SUCCESSFUL');
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log('=========================================\n');
    process.exit(0);
  } catch (error) {
    console.error(`Error during administrative seeding: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();

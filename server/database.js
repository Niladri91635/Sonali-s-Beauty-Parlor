const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbPath = path.join(__dirname, '../parlor.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database error:', err);
    process.exit(1);
  }
  console.log('✅ Connected to SQLite database');
  initDB();
});

// Enable WAL mode
db.run('PRAGMA journal_mode=WAL');

function initDB() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      description TEXT DEFAULT '',
      is_featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price_from TEXT DEFAULT '',
      price_to TEXT DEFAULT '',
      duration TEXT DEFAULT '',
      icon TEXT DEFAULT '✨',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      review TEXT NOT NULL,
      service_taken TEXT DEFAULT '',
      is_approved INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      service TEXT DEFAULT '',
      message TEXT DEFAULT '',
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, () => {
      seedData();
    });
  });
}

function seedData() {
  // Seed admin user
  db.get('SELECT id FROM admin WHERE username = ?', [process.env.ADMIN_USERNAME || 'admin'], (err, row) => {
    if (!row) {
      const hashed = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'maabeauty123', 10);
      db.run('INSERT INTO admin (username, password) VALUES (?, ?)', [
        process.env.ADMIN_USERNAME || 'admin', hashed
      ]);
      console.log('✅ Admin user created - username: admin, password: maabeauty123');
    }
  });

  // Seed settings
  const defaultSettings = [
    ['parlor_name', "Sonali's Beauty Parlor"],
    ['tagline', 'Your Beauty, Our Passion'],
    ['phone', '+91 9748848006'],
    ['email', 'sonali97488@gmail.com'],
    ['address', 'Bhudeb Mukherjee Road, Borobazar, Chandannagor, Hooghly - 712136'],
    ['whatsapp', '+919748848006'],
    ['instagram', ''],
    ['facebook', ''],
    ['about_text', "Welcome to Sonali's Beauty Parlor, where we transform your beauty dreams into reality. With years of experience in bridal makeup, hair styling, and all beauty services, we are your trusted beauty destination."],
    ['hero_tagline', 'Where Beauty Meets Perfection'],
    ['years_experience', '10+'],
    ['happy_clients', '5000+'],
    ['services_count', '50+'],
  ];
  defaultSettings.forEach(([key, value]) => {
    db.run('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)', [key, value]);
  });

  // Seed services if empty
  db.get('SELECT COUNT(*) as count FROM services', (err, row) => {
    if (row && row.count === 0) {
      const services = [
        ['Bridal Makeup', 'Bridal', 'Complete bridal makeup with HD foundation, contouring, and long-lasting finish for your special day', '8000', '25000', '3-4 hours', '👰'],
        ['Party Makeup', 'Makeup', 'Glamorous party makeup for every occasion - birthdays, anniversaries, and special events', '1500', '5000', '1-2 hours', '🎉'],
        ['Hair Styling', 'Hair', 'Professional hair styling including blowouts, curls, straightening, and updos', '500', '3000', '1-3 hours', '💇'],
        ['Hair Color', 'Hair', 'Full hair coloring, highlights, balayage, and ombre using premium products', '2000', '8000', '2-4 hours', '🌈'],
        ['Facial & Cleanup', 'Skin', 'Deep cleansing facial, cleanup and skin brightening treatments', '500', '3000', '1-2 hours', '✨'],
        ['Mehendi / Henna', 'Bridal', 'Beautiful mehendi designs for brides, festivals, and special occasions', '2000', '15000', '2-6 hours', '🌿'],
        ['Threading & Waxing', 'Beauty', 'Precise threading for eyebrows and upper lip, full body waxing services', '50', '1500', '30-90 mins', '🌸'],
        ['Hair Spa', 'Hair', 'Nourishing hair spa treatments to restore shine, strength, and health to your hair', '1000', '4000', '1-2 hours', '💆'],
        ['Pre-Bridal Package', 'Bridal', 'Complete pre-bridal treatment package including skin care, hair care, and beauty rituals', '5000', '20000', '1-2 days', '💍'],
        ['Nail Art', 'Beauty', 'Creative nail art designs, gel nails, acrylic nails, and nail extensions', '300', '2000', '30-90 mins', '💅'],
      ];
      services.forEach(s => {
        db.run('INSERT INTO services (name, category, description, price_from, price_to, duration, icon) VALUES (?, ?, ?, ?, ?, ?, ?)', s);
      });
    }
  });

  // Seed testimonials if empty
  db.get('SELECT COUNT(*) as count FROM testimonials', (err, row) => {
    if (row && row.count === 0) {
      const testimonials = [
        ['Priya Sharma', 5, 'My bridal makeup was absolutely stunning! Everyone kept complimenting me throughout the wedding day. The team was so professional and caring.', 'Bridal Makeup'],
        ['Anjali Mehta', 5, 'Got party makeup done for my anniversary dinner. Looked absolutely gorgeous! Very skilled artists and great quality products used.', 'Party Makeup'],
        ['Sunita Patel', 5, 'Best hair color I have ever had! The balayage turned out exactly as I wanted. Will definitely come back for more services.', 'Hair Color'],
        ['Rekha Gupta', 5, 'The pre-bridal package was worth every penny. My skin was glowing on my wedding day and the hair spa made my hair look amazing!', 'Pre-Bridal Package'],
      ];
      testimonials.forEach(t => {
        db.run('INSERT INTO testimonials (customer_name, rating, review, service_taken, is_approved) VALUES (?, ?, ?, ?, 1)', t);
      });
    }
  });

  console.log('✅ Database initialized with seed data');
}

// Helper: promisify db.all
db.getAsync = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
});

db.allAsync = (sql, params = []) => new Promise((resolve, reject) => {
  db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
});

db.runAsync = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, function (err) {
    if (err) reject(err);
    else resolve({ lastID: this.lastID, changes: this.changes });
  });
});

module.exports = db;

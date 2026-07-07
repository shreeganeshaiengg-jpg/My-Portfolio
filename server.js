const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const ejs = require('ejs');
const multer = require('multer');
const { MongoClient } = require('mongodb');
const dns = require('dns');
try {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
    console.log('📡 Configured Google DNS servers (8.8.8.8, 8.8.4.4) for MongoDB SRV resolution');
} catch (dnsErr) {
    console.warn('⚠️ Failed to set custom DNS servers:', dnsErr.message);
}
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Data handling helper paths
const DATA_FILE = path.join(__dirname, 'portfolio-data.json');
const TEMPLATE_FILE = path.join(__dirname, 'views', 'index.template.html');
const OUTPUT_FILE = path.join(__dirname, 'index.html');

// Setup image upload using memory storage (we will save files to MongoDB Atlas)
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Only images (jpg, jpeg, png, webp) are allowed!'));
    }
});

// MongoDB Atlas connection setup
const client = new MongoClient(process.env.MONGODB_URI);
let db;
let portfolioCollection;
let filesCollection;

async function connectDB() {
    try {
        await client.connect();
        console.log('✅ Connected successfully to MongoDB Atlas');
        db = client.db('portfolio');
        portfolioCollection = db.collection('portfolio_data');
        filesCollection = db.collection('files');
        
        // Seed database if empty
        await seedDatabaseIfNeeded();
    } catch (err) {
        console.error('❌ Failed to connect to MongoDB Atlas:', err);
        process.exit(1);
    }
}

async function seedDatabaseIfNeeded() {
    // 1. Seed portfolio text details
    const existingData = await portfolioCollection.findOne({ _id: 'portfolio_details' });
    if (!existingData) {
        console.log('Database empty. Seeding portfolio details from portfolio-data.json...');
        let initialData = {};
        if (fs.existsSync(DATA_FILE)) {
            try {
                const raw = fs.readFileSync(DATA_FILE, 'utf8');
                initialData = JSON.parse(raw);
            } catch (err) {
                console.error('Error reading local portfolio-data.json for seeding:', err);
            }
        }
        await portfolioCollection.updateOne(
            { _id: 'portfolio_details' },
            { $set: { data: initialData } },
            { upsert: true }
        );
        console.log('✅ Portfolio details successfully seeded to MongoDB!');
    }

    // 2. Seed profile image
    const existingImage = await filesCollection.findOne({ filename: 'profile.jpg' });
    if (!existingImage) {
        const localImagePath = path.join(__dirname, 'public', 'profile.jpg');
        if (fs.existsSync(localImagePath)) {
            console.log('Seeding profile image from local profile.jpg...');
            try {
                const imageBuffer = fs.readFileSync(localImagePath);
                await filesCollection.updateOne(
                    { filename: 'profile.jpg' },
                    { 
                        $set: { 
                            data: imageBuffer,
                            contentType: 'image/jpeg',
                            updatedAt: new Date()
                        } 
                    },
                    { upsert: true }
                );
                console.log('✅ Profile image successfully seeded to MongoDB!');
            } catch (err) {
                console.error('Error reading local profile.jpg for seeding:', err);
            }
        }
    }
}

// Middleware
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

app.use(session({
    secret: process.env.SESSION_SECRET || 'shree-ganesh-portfolio-session-key',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        secure: false // Set to true if using HTTPS
    }
}));

// Serve static assets from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Check authentication middleware
const requireLogin = (req, res, next) => {
    if (req.session && req.session.loggedIn) {
        next();
    } else {
        res.redirect('/admin/login');
    }
};

const loadData = async () => {
    try {
        const doc = await portfolioCollection.findOne({ _id: 'portfolio_details' });
        return doc ? doc.data : {};
    } catch (err) {
        console.error('Error reading from MongoDB:', err);
        return {};
    }
};

const saveData = async (data) => {
    try {
        await portfolioCollection.updateOne(
            { _id: 'portfolio_details' },
            { $set: { data: data } },
            { upsert: true }
        );
        return true;
    } catch (err) {
        console.error('Error writing to MongoDB:', err);
        return false;
    }
};

const generateStaticPage = (data) => {
    return new Promise((resolve, reject) => {
        if (!fs.existsSync(TEMPLATE_FILE)) {
            return reject(new Error('EJS template file index.template.html not found.'));
        }
        
        ejs.renderFile(TEMPLATE_FILE, data, {}, (err, str) => {
            if (err) {
                return reject(err);
            }
            try {
                fs.writeFileSync(OUTPUT_FILE, str, 'utf8');
                resolve();
            } catch (writeErr) {
                reject(writeErr);
            }
        });
    });
};

async function refreshStaticPage() {
    try {
        const data = await loadData();
        await generateStaticPage(data);
        console.log('✅ index.html compiled and refreshed from MongoDB');
    } catch (err) {
        console.error('❌ Error refreshing static page:', err);
    }
}

// --- ROUTES ---

// Portfolio Main Page
app.get('/', async (req, res) => {
    if (!fs.existsSync(OUTPUT_FILE)) {
        try {
            const data = await loadData();
            await generateStaticPage(data);
            res.sendFile(OUTPUT_FILE);
        } catch (err) {
            res.status(500).send('Error compiling index.html: ' + err.message);
        }
    } else {
        res.sendFile(OUTPUT_FILE);
    }
});

// Dynamic Profile Image route from MongoDB
app.get('/profile.jpg', async (req, res) => {
    try {
        const image = await filesCollection.findOne({ filename: 'profile.jpg' });
        if (!image || !image.data) {
            // Fallback to local profile.jpg on disk if it exists
            const localPath = path.join(__dirname, 'public', 'profile.jpg');
            if (fs.existsSync(localPath)) {
                return res.sendFile(localPath);
            }
            return res.status(404).send('Image not found');
        }
        res.setHeader('Content-Type', image.contentType || 'image/jpeg');
        res.send(image.data.buffer || image.data);
    } catch (err) {
        console.error('Error fetching profile image from MongoDB:', err);
        res.status(500).send('Internal Server Error');
    }
});

// Admin Login GET
app.get('/admin/login', (req, res) => {
    if (req.session && req.session.loggedIn) {
        return res.redirect('/admin');
    }
    res.sendFile(path.join(__dirname, 'views', 'admin-login.html'));
});

// Admin Login POST
app.post('/admin/login', (req, res) => {
    const { username, password } = req.body;
    const envUser = process.env.ADMIN_USER || 'admin';
    const envPass = process.env.ADMIN_PASS || 'admin123';

    if (username === envUser && password === envPass) {
        req.session.loggedIn = true;
        req.session.username = username;
        res.json({ success: true, redirect: '/admin' });
    } else {
        res.status(401).json({ success: false, message: 'Invalid username or password' });
    }
});

// Admin Logout
app.get('/admin/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/admin/login');
    });
});

// Admin Dashboard page
app.get('/admin', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin-dashboard.html'));
});

// --- API ROUTES (AUTHENTICATED) ---

// Fetch current portfolio JSON content
app.get('/api/data', requireLogin, async (req, res) => {
    try {
        const data = await loadData();
        res.json(data);
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to load portfolio data' });
    }
});

// Save portfolio JSON content and compile new HTML
app.post('/api/save', requireLogin, async (req, res) => {
    const newData = req.body;
    
    if (!newData || typeof newData !== 'object') {
        return res.status(400).json({ success: false, message: 'Invalid data format' });
    }

    const saved = await saveData(newData);
    if (!saved) {
        return res.status(500).json({ success: false, message: 'Failed to write data to MongoDB' });
    }

    try {
        await generateStaticPage(newData);
        res.json({ success: true, message: 'Data saved and index.html compiled successfully!' });
    } catch (err) {
        console.error('EJS compilation error:', err);
        res.status(500).json({ success: false, message: 'Data was saved, but failed to compile index.html: ' + err.message });
    }
});

// Upload new profile.jpg image
app.post('/api/upload-profile', requireLogin, (req, res) => {
    upload.single('profileImage')(req, res, async function (err) {
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ success: false, message: 'Multer error: ' + err.message });
        } else if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }

        try {
            await filesCollection.updateOne(
                { filename: 'profile.jpg' },
                { 
                    $set: { 
                        data: req.file.buffer,
                        contentType: req.file.mimetype,
                        updatedAt: new Date()
                    } 
                },
                { upsert: true }
            );

            res.json({ 
                success: true, 
                message: 'Profile image updated successfully!', 
                filepath: '/profile.jpg?t=' + Date.now() 
            });
        } catch (dbErr) {
            console.error('Error saving image to MongoDB:', dbErr);
            res.status(500).json({ success: false, message: 'Failed to save image to database' });
        }
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

// Start Server after connecting to MongoDB
connectDB().then(async () => {
    // Refresh local index.html on boot
    await refreshStaticPage();

    app.listen(PORT, () => {
        console.log(`===================================================`);
        console.log(`🚀 Shree Ganesh Portfolio Admin Server is running!`);
        console.log(`🔗 Main Website:  http://localhost:${PORT}`);
        console.log(`🔗 Admin Panel:   http://localhost:${PORT}/admin`);
        console.log(`===================================================`);
    });
});

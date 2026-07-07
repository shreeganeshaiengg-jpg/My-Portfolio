# Shree Ganesh - AI Engineer Portfolio Website

A premium, modern, single-page portfolio website designed with a **white and green** tech-themed aesthetic. It features interactive animations, scroll reveals, a neural network background, and a live contact form.

---

## 📁 Project Structure

```text
shree-ganesh-portfolio/
├── index.html     # Main HTML document (semantic layouts & SVG icons)
├── style.css      # Vanilla CSS stylesheet (colors, variables & responsive rules)
├── script.js      # Interactive logic (canvas, typewriter & Formspree AJAX)
├── profile.jpg    # Your profile photo
└── README.md      # Project documentation (this file)
```

---

## ✨ Features

- **White & Green Theme**: Clean off-whites paired with harmonious emerald and deep forest green accents for high contrast and modern readability.
- **Neural Network Canvas Background**: Live canvas particle system in the hero background displaying nodes and animated connections.
- **Typewriter Effect**: Loops through descriptions (`an AI Engineer`, `a JAVA Developer`, `a MERN stack Developer`, `a Python Developer`) at the top of the page.
- **Scroll Reveal System**: Seamless fade-in and slide-up animations as visitors scroll down to different sections.
- **Live Contact Form**: Configured with Formspree AJAX submission (`https://formspree.io/f/xwpggagr`) to deliver messages directly to your email inbox without reloading the page.
- **One-click Clipboard Copy**: Allows users to click a copy button to grab your email with a sliding green toast alert confirming the action.
- **Interactive Timeline**: Responsive layout mapping out your Software Trainer role, IoT Internship, B.Tech Education (CGPA 8.2), and Schooling.
- **Research Citations**: Card designs displaying DOIs and links to your published journals (IJRPR & IJRASET).

---

## 🚀 How to Run & Edit Locally (Admin Server)

This project contains a local Node.js admin server that hosts your portfolio and lets you edit all content on the fly through an interactive dashboard:

### 1. Installation
Ensure you have [Node.js](https://nodejs.org/) installed, open your terminal in the project directory, and run:
```bash
npm install
```

### 2. Run the Server
Start the local server using:
```bash
npm start
```

This will launch the application:
- **Main Portfolio Website**: [http://localhost:3000](http://localhost:3000)
- **Admin Control Panel**: [http://localhost:3000/admin](http://localhost:3000/admin)

### 3. Log In (Admin Credentials)
Use the following default credentials to log in:
- **Username**: `admin`
- **Password**: `admin123`

*Note: You can change these credentials and configure the server port by editing the [.env](file:///c:/Users/shree/.gemini/antigravity/scratch/shree-ganesh-portfolio/.env) file in the project root.*

### 4. Direct/Static Hosting Support
When you make changes via the Admin Panel and click **"Save & Compile Site"**, the server:
1. Writes the data to `portfolio-data.json`.
2. Compiles `index.template.html` to generate a fresh, SEO-friendly static `index.html` file.

This means you can still double-click the updated `index.html` to open it directly in a browser or commit and push the project files to **GitHub Pages**, **Vercel**, or **Netlify** without needing to run a live database online!


---

## 🌐 How to Deploy to Web

Deploying this site to the internet is extremely simple because it consists of static files:

### Option 1: GitHub Pages (Recommended)
1. Push your files to a GitHub repository (e.g. `https://github.com/shreeganeshaiengg-jpg/portfolio`).
2. Go to **Settings** > **Pages** in the repository menu.
3. Select the `main` branch under **Build and deployment** and click **Save**.
4. Your portfolio will be live at `https://shreeganeshaiengg-jpg.github.io/portfolio` in a few minutes!

### Option 2: Vercel / Netlify
1. Log into [Vercel](https://vercel.com) or [Netlify](https://netlify.com).
2. Drag and drop the `shree-ganesh-portfolio` folder directly into the deployment dashboard.
3. It will generate a public URL for your portfolio instantly.

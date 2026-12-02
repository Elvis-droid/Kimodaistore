# Kimoda iStore

Premium iPhone accessories store — Next.js · Supabase · Vercel · PWA

---

## What You Get

| Feature | Details |
|---|---|
| Public catalog | Product grid with category filter (Simu / Cover / Lenzi) |
| WhatsApp ordering | Pre-filled Swahili message with product details |
| Product modal | Full image, details, order button |
| Admin dashboard | Upload products, toggle availability, delete |
| Google Sign-In | Auto-routes admin to `/admin`, users to `/user` |
| PWA | Installable on Android/iOS, works offline (shell) |
| Stock control | Toggle per product — instantly hides order button |

---

## Before You Start

You need:
- **Node.js 18+** installed on your computer
- A **GitHub** account
- A **Vercel** account (free at vercel.com)
- Your **Supabase project** already created (Kimodaistore ✓)
- Your **Google Cloud Console** project already set up ✓

---

## Step 1 — Run the Supabase SQL

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. Open your **Kimodaistore** project
3. Click **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy the entire contents of `supabase-setup.sql` and paste it
6. Click **Run**

This creates the `products` table, sets up security rules, and makes your `Phone-images` bucket public.

---

## Step 2 — Configure Supabase Auth Redirect URLs

1. In Supabase dashboard → **Authentication** → **URL Configuration**
2. Set **Site URL** to your Vercel URL (you'll get this after Step 7 — come back and update)
3. Under **Redirect URLs**, add both:
   ```
   http://localhost:3000/auth/callback
   https://YOUR-APP-NAME.vercel.app/auth/callback
   ```
4. Click **Save**

---

## Step 3 — Verify Google Console Callback URL

Your Google Cloud Console project must have this exact URL in **Authorized redirect URIs**:

```
https://ldswpwjzbkhiyaejttlc.supabase.co/auth/v1/callback
```

This is the Supabase callback URL — Google redirects here, then Supabase redirects to your app.
If you already set up the Custom OIDC provider in Supabase (visible in the screenshots), this is likely already done.

---

## Step 4 — Add PWA Icons

The PWA needs two icon files in the `public/` folder:

- `public/icon-192.png` → 192×192 pixels
- `public/icon-512.png` → 512×512 pixels

You can create a simple logo using Canva, Adobe Express, or any image editor.
Name the file your store logo and save at those exact sizes.

---

## Step 5 — Set Up Local Development

```bash
# 1. Create a new folder and copy all project files into it
# (or unzip the downloaded archive)

# 2. Install dependencies
npm install

# 3. The .env.local file is already filled in — just run:
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the store loads.
To test admin: sign in with `Joharimwasambili@gmail.com` via Google.

---

## Step 6 — Push to GitHub

```bash
# In your project folder:
git init
git add .
git commit -m "Initial Kimoda iStore"

# Create a new repo at github.com, then:
git remote add origin https://github.com/YOUR-USERNAME/kimoda-istore.git
git branch -M main
git push -u origin main
```

> ⚠️ The `.gitignore` already excludes `.env.local` — your keys will NOT be pushed.

---

## Step 7 — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo
3. Under **Environment Variables**, add all four:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://ldswpwjzbkhiyaejttlc.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_tYLgQneUJYwFTq067BoUEA_bLK1eCYi` |
   | `NEXT_PUBLIC_ADMIN_EMAIL` | `joharimwasambili@gmail.com` |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | `255621457008` |

4. Click **Deploy**
5. Wait ~2 minutes — your app is live at `https://your-app-name.vercel.app`

---

## Step 8 — Post-Deployment (Important)

After you have your Vercel URL, go back to Supabase:

1. **Authentication → URL Configuration**
   - Update **Site URL** to `https://your-app-name.vercel.app`
   - Make sure the redirect URL `https://your-app-name.vercel.app/auth/callback` is listed

2. **Test the full flow:**
   - Open your Vercel URL
   - Click **Ingia** (Sign In)
   - Sign in with `Joharimwasambili@gmail.com` → should land on `/admin`
   - Sign in with any other Google account → should land on `/user`

---

## How to Add Products (Admin)

1. Sign in with the admin Google account
2. Click **ADMIN** in the top nav
3. Click **Ongeza Bidhaa**
4. Upload a product photo (max 5MB, JPEG/PNG/WebP)
5. Fill in name, category, color, price, description
6. Click **Hifadhi Bidhaa**

The product immediately appears in the public catalog.

---

## Stock Control

In the admin dashboard, each product row has a toggle switch:
- **Green (ON)** = Inapatikana → WhatsApp order button is active
- **Gray (OFF)** = Haipatikani → Order button is hidden, product shows as unavailable

Tap the toggle to change instantly — no page refresh needed.

---

## WhatsApp Message Format

When a customer clicks "Agiza":

```
HABARI KIMODA NIMEPENDA HII BIDHAA KUTOKA KWENYE APP YA KIMODA ISTORE 🛍️

📱 Bidhaa: [Product Name]
🎨 Rangi: [Color]
🏷️ Aina: [Category]
💰 Bei: TZS [Price]

Niwasiliane nawe tafadhali! 🙏
```

This opens WhatsApp and sends directly to +255 621 457 008.

---

## Project Structure

```
kimoda-istore/
├── app/
│   ├── page.tsx              ← Public catalog (home)
│   ├── layout.tsx            ← Root layout + PWA meta
│   ├── globals.css
│   ├── auth/callback/
│   │   └── route.ts          ← Google OAuth callback
│   ├── admin/
│   │   └── page.tsx          ← Admin dashboard
│   └── user/
│       └── page.tsx          ← Logged-in user page
├── components/
│   └── Navbar.tsx            ← Top navigation with auth
├── lib/
│   └── supabase.ts           ← Client, types, helpers
├── middleware.ts             ← Route protection
├── public/
│   ├── manifest.json         ← PWA config
│   ├── sw.js                 ← Service worker
│   ├── icon-192.png          ← Add this manually
│   └── icon-512.png          ← Add this manually
├── supabase-setup.sql        ← Run this in Supabase once
├── .env.local                ← Never commit this
└── .gitignore
```

---

## Troubleshooting

**Images not showing after upload?**
→ Check that the `Phone-images` bucket is public. Run the SQL again or toggle it in Supabase Storage → Buckets → Phone-images → Edit.

**Google Sign-In redirect fails?**
→ Make sure `https://your-app.vercel.app/auth/callback` is in Supabase Auth → URL Configuration → Redirect URLs.

**Admin not redirecting to `/admin`?**
→ Check that `NEXT_PUBLIC_ADMIN_EMAIL` in Vercel matches exactly (case-insensitive comparison is handled in code).

**PWA install prompt not showing?**
→ Make sure `icon-192.png` and `icon-512.png` exist in `public/`. Chrome requires valid icons to show the install prompt.

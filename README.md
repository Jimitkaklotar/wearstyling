# Wearstyling

One Next.js project with both panels:

- Shop: http://localhost:3000
- Shop manager: http://localhost:3000/manager

## Start it on your computer

You need Node.js 20.9 or newer. In this folder, run:

    npm install
    npm run setup
    npm run dev

`npm run setup` asks you to choose the manager's username and password. Run it again any time to change them, then restart the site.

The first start copies the logo and the Rooperi Jhumka photo from the current live site into `public/photos`. Keep those files with the project.

On your own computer the shop is saved in the `data` folder. Back that folder up.

## Put it on Vercel

Vercel cannot keep files, so it needs MongoDB.

1. Run `npm run build` on your computer first, to check that it completes.
2. In your Vercel project settings, add these environment variables:
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`: copy them from `.env.local`
   - `MONGODB_URI`: your MongoDB Atlas connection string
   - `NEXT_PUBLIC_SITE_URL`: your public address, like `https://wearstyling.vercel.app`
3. Deploy, sign in at `/manager`, and save once.

It uses its own database, `wearstyling_next`, so the old site's data is not touched. Changes saved in the local `data` folder do not move to MongoDB by themselves.

## Where things are

- `components/three/Earring.tsx`: the seven 3D earring designs
- `components/three/HeroCanvas.tsx`: the scroll animation
- `components/shop/Studio.tsx`: "Design your pair"
- `components/manager`: the shop manager
- `lib/seed.ts`: what the shop shows before the manager's first save
- `app/globals.css`: colours and layout

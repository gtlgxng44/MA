
# 🚀 GTL Records Production Deployment

Follow these steps to put GTL Records online for artists to use.

## 1. Choose Your Host
We recommend **Netlify** or **Vercel** for this project.

## 2. Connect to GitHub
1. Create a repository on [GitHub](https://github.com).
2. Push your project folder to the repository.
3. Link your GitHub account to [Netlify](https://netlify.com) or [Vercel](https://vercel.com).

## 3. Environment Variables (CRITICAL)
Once you connect your repo, go to **Site Settings > Environment Variables** and add the following:

| Key | Value |
| :--- | :--- |
| `API_KEY` | Your Google Gemini API Key |
| `VITE_SUPABASE_URL` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase Anon Public Key |

## 4. Supabase Final Checklist
Ensure these 3 things are done in your [Supabase Dashboard](https://supabase.com):

1.  **Tables**: `beats` and `profiles` tables must exist.
2.  **Security**: RLS must be **Disabled** (Fastest) OR set to `true` (Secure) for Select/Insert.
3.  **Storage**: `audio` and `covers` buckets must be **Public**.

## 5. Domain Name
- Netlify will give you a link like `gtl-records.netlify.app`.
- You can connect a custom domain like `gtlrecords.com` in the **Domain Settings** tab.

---
*Production ready. Launching GTL Records 44.*

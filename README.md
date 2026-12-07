# نیکا | سامانه مدیریت مجتمع مسکونی

## پیش‌نیازها
- Node.js 18+
- حساب Cloudflare (رایگان)

## نصب
\`\`\`bash
npm install
\`\`\`

## اجرای محلی
\`\`\`bash
npm run dev
\`\`\`

## ساخت دیتابیس
\`\`\`bash
npm run db:generate
npm run db:migrate:local
\`\`\`

## استقرار روی Cloudflare
1. مخزن رو به GitHub push کن
2. توی Cloudflare، Workers Builds رو به GitHub وصل کن
3. D1 database و R2 bucket رو بساز
4. \`database_id\` رو توی \`wrangler.toml\` بذار
5. Deploy!



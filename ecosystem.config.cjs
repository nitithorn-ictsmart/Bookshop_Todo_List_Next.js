// pm2 — รัน standalone server (deploy.sh copy public และ .next/static เข้าไปให้แล้ว)
const path = require("node:path");
const root = __dirname;

module.exports = {
  apps: [
    {
      name: "bookshop",
      cwd: path.join(root, ".next", "standalone"),
      script: "server.js",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
        HOSTNAME: "127.0.0.1", // nginx อยู่หน้า ไม่เปิด 3001 ออกเครือข่าย
      },
    },
  ],
};

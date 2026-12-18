#!/usr/bin/env bash
# ตั้งค่า Ubuntu ครั้งแรก (รันซ้ำได้) — ใช้ user ปกติที่มี sudo ไม่ใช่ root
# ใช้หลัง git clone แล้ว:  cd ~/bookshop && bash deploy/setup-ubuntu.sh
set -euo pipefail

[ "$(id -u)" -ne 0 ] || { echo "อย่ารันด้วย root ให้ใช้ user ปกติที่มี sudo"; exit 1; }
cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"

DB_NAME="bookshop_db"
DB_USER="bookshop_user"
SERVER_IP="${SERVER_IP:-192.168.100.88}"
WINDOWS_IP="${WINDOWS_IP:-192.168.100.98}"

echo "==> 1/7 ติดตั้งแพ็กเกจ (git, nginx, postgresql, ufw)"
sudo apt-get update
sudo apt-get install -y curl git openssl nginx postgresql ufw

echo "==> 2/7 ติดตั้ง Node.js 22 และ pm2"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
command -v pm2 >/dev/null || sudo npm install -g pm2

echo "==> 3/7 PostgreSQL: ฟังเฉพาะ localhost"
sudo systemctl enable --now postgresql
# ค่าเริ่มต้นของ Ubuntu คือ listen_addresses = 'localhost' — ตรวจให้ชัวร์
sudo -u postgres psql -tAc "SHOW listen_addresses" | grep -qx "localhost" \
  || echo "คำเตือน: listen_addresses ไม่ใช่ localhost — แก้ใน postgresql.conf"

echo "==> 4/7 สร้าง database / user และ .env.production"
if [ ! -f .env.production ]; then
  DB_PASS="$(openssl rand -hex 16)"   # hex ใช้ใน URL ได้โดยไม่ต้อง encode
  if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
    sudo -u postgres psql -v pw="$DB_PASS" <<SQL
ALTER ROLE ${DB_USER} PASSWORD :'pw';
SQL
  else
    sudo -u postgres psql -v pw="$DB_PASS" <<SQL
CREATE ROLE ${DB_USER} LOGIN PASSWORD :'pw';
SQL
  fi
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 \
    || sudo -u postgres createdb -O "${DB_USER}" "${DB_NAME}"

  umask 077
  cat > .env.production <<EOF
DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}
CORS_ALLOWED_ORIGINS=http://${WINDOWS_IP},http://${WINDOWS_IP}:8081,http://${SERVER_IP},http://${SERVER_IP}:8081
API_KEYS=$(openssl rand -hex 32)
EOF
  echo "สร้าง .env.production แล้ว (สิทธิ์ 600)"
else
  echo "มี .env.production อยู่แล้ว — ข้าม (ไม่เปลี่ยนรหัสผ่านเดิม)"
  if ! grep -q '^API_KEYS=' .env.production; then
    echo "API_KEYS=$(openssl rand -hex 32)" >> .env.production
    echo "เพิ่ม API_KEYS ใน .env.production แล้ว"
  fi
fi

echo "==> 5/7 ตั้งค่า nginx"
sudo cp deploy/nginx-bookshop.conf /etc/nginx/sites-available/bookshop
sudo ln -sf /etc/nginx/sites-available/bookshop /etc/nginx/sites-enabled/bookshop
# ไม่ลบ default / site ของ To Do List — อยู่ร่วมกันคนละพอร์ต
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl reload nginx

echo "==> 6/7 Firewall (เปิดเฉพาะ SSH, HTTP, 8081 — ไม่เปิด 5432/3001)"
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx HTTP'
sudo ufw allow 8081/tcp
sudo ufw --force enable

echo "==> 7/7 deploy แอป และตั้ง pm2 ให้เริ่มเองตอนบูต"
bash deploy/deploy.sh
sudo env PATH="$PATH:/usr/bin" pm2 startup systemd -u "$USER" --hp "$HOME" >/dev/null
pm2 save

echo
echo "เสร็จแล้ว — ตรวจ: curl http://${SERVER_IP}:8081/api/health"
echo "โฟลเดอร์แอป: ${APP_DIR}"

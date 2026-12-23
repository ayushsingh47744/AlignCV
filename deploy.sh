#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$EUID" == 0 ]]; then echo "Run as ubuntu, without sudo"; exit 1; fi
ip=$(python3 -c 'import ipaddress,sys;print(ipaddress.IPv4Address(sys.argv[1]))' "${1:-}")
sudo apt-get update
sudo apt-get install -y nginx poppler-utils python3 curl
if ! node -e 'process.exit(+ (Number(process.versions.node.split(".")[0])<22))' 2>/dev/null; then
  sudo apt-get install -y nodejs npm
fi
node -e 'if(+process.versions.node.split(".")[0]<22)throw Error("Install Node 24 LTS and rerun")'
if [[ $(command -v node) == /home/* ]]; then echo "Use a system-wide Node 24 installation, e.g. /usr/bin/node"; exit 1; fi
command -v npm >/dev/null || sudo apt-get install -y npm
(cd backend && npm ci --omit=dev && npm test)
test -s frontend/dist/index.html
sudo install -d /opt/aligncv
sudo cp -r backend/{*.js,models,package*.json,node_modules} /opt/aligncv/
sudo install -d /var/www/aligncv
sudo cp -r frontend/dist/. /var/www/aligncv/
sudo chmod -R a+rX /var/www/aligncv
sudo chown -R root:root /opt/aligncv
sudo chmod -R a+rX /opt/aligncv
sudo touch /etc/aligncv.env
sudo chmod 600 /etc/aligncv.env
sudo tee /etc/systemd/system/aligncv.service >/dev/null <<UNIT
[Unit]
Description=AlignCV
After=network.target
[Service]
DynamicUser=yes
WorkingDirectory=/opt/aligncv
EnvironmentFile=/etc/aligncv.env
Environment=NODE_ENV=production
ExecStart=$(command -v node) /opt/aligncv/server.js
Restart=on-failure
PrivateTmp=yes
ProtectHome=yes
NoNewPrivileges=yes
MemoryMax=440M
[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable aligncv
sudo systemctl restart aligncv
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:5000/api/config
sudo tee /etc/nginx/conf.d/aligncv.conf >/dev/null <<CONF
server {
    listen 80;
    server_name $ip 127.0.0.1;
    client_max_body_size 4m;
    root /var/www/aligncv;
    index index.html;
    location / { try_files \$uri \$uri/ /index.html; }
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_request_buffering off;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
CONF
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
curl -fsS -H "Host: $ip" http://127.0.0.1/api/config
echo " Demo ready at http://$ip (sample data only until HTTPS)"

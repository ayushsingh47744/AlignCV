#!/usr/bin/env bash
set -euo pipefail
cd "$HOME/AlignCV"
[[ $(id -un) == ubuntu && $HOME == /home/ubuntu ]]
[[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]]
pm2 describe aligncv-backend >/dev/null
test -f backend/.env
test -f /var/www/aligncv/index.html
git ls-remote --exit-code origin refs/heads/aligncv-ready
mkdir -p "$HOME/.local/bin"
install -m 700 ops/redeploy.sh "$HOME/.local/bin/aligncv-deploy"
sudo chown -R ubuntu:ubuntu /var/www/aligncv
sudo tee /etc/systemd/system/aligncv-deploy.service >/dev/null <<UNIT
[Unit]
Description=Deploy tested AlignCV commit
After=network-online.target pm2-ubuntu.service
Wants=network-online.target
[Service]
Type=oneshot
User=ubuntu
WorkingDirectory=/home/ubuntu/AlignCV
Environment="PATH=$(dirname "$(command -v node)"):$(dirname "$(command -v pm2)"):/usr/local/bin:/usr/bin:/bin"
ExecStart=/bin/bash /home/ubuntu/.local/bin/aligncv-deploy
TimeoutStartSec=15min
UNIT
sudo tee /etc/systemd/system/aligncv-deploy.timer >/dev/null <<'UNIT'
[Unit]
Description=Poll AlignCV release branch
[Timer]
OnBootSec=90s
OnUnitInactiveSec=2min
AccuracySec=10s
[Install]
WantedBy=timers.target
UNIT
sudo systemctl daemon-reload
sudo systemctl start aligncv-deploy.service
sudo systemctl enable --now aligncv-deploy.timer
cat "$HOME/.local/state/aligncv/live"

# AlignCV deployment guide

This kit assumes the current AlignCV setup on Ubuntu with Node 24, PM2 process aligncv-backend in ~/AlignCV/backend, backend/.env, Nginx serving /var/www/aligncv and the API listening on 127.0.0.1:5000. Keep the existing Nginx configuration. Do not run the old deploy.sh alongside PM2.

## First push

Extract the ZIP inside the local project root. In PowerShell run

~~~powershell
git status --short
git add .github/workflows/aligncv.yml ops/setup.sh ops/redeploy.sh DEPLOYMENT.md
git diff --cached --name-only
git commit -m "ci: test AlignCV and publish approved commits for EC2"
git push origin main
~~~

Review staged files before committing. Never commit .env, tokens or key files. The workflow expects unpdf to be in backend/package.json and its lock file. If it is missing, run npm install unpdf@3.1.0 from backend and commit both package files.

Open Actions and wait for both jobs to pass. The second job uses the temporary repository token to advance aligncv-ready. Reserve this branch for the workflow. Protect main and restrict repository write access to trusted maintainers. Code pushed by a trusted writer runs as ubuntu, which may have sudo access. Never use untrusted code on this server. A green workflow means ready, not deployed.

## EC2 setup

The Git remote must work without prompts. Public HTTPS clones normally do. For a private repository use read-only deploy credentials on the instance. The setup assumes a dedicated ubuntu-owned site. It changes ownership of /var/www/aligncv, installs a user script and creates a systemd oneshot service and timer. No AWS or SSH credentials go into GitHub.

Check the server working tree and save any local source changes before continuing. If Git shows only generated frontend/dist edits, back up that directory and restore just those tracked files before merging.

~~~bash
cd ~/AlignCV
git status --short
git fetch origin
git merge --ff-only origin/aligncv-ready
nvm use 24
bash ops/setup.sh
~~~

The initial deployment runs immediately. The timer then checks roughly every two minutes. Existing backend/.env remains on the instance. The service builds the tested commit in a temporary directory, updates main by fast-forward, replaces backend dependencies, restarts PM2 and checks /api/config before publishing the new HTML. Old hashed assets remain for existing tabs. This needs spare memory and disk space. No automatic rollback is included. A failed restart may interrupt the backend.

## Manual redeploy and verification

~~~bash
cd ~/AlignCV
bash ~/.local/bin/aligncv-deploy --force
sudo systemctl status aligncv-deploy.timer --no-pager
sudo journalctl -u aligncv-deploy.service -n 40 --no-pager
pm2 status
curl -fsS http://127.0.0.1:5000/api/config
cat ~/.local/state/aligncv/live
git ls-remote origin refs/heads/aligncv-ready
~~~

Compare the two hashes. Refresh the site and test a sample. The status check verifies an API response, not Gemini, MongoDB or external browser access. Use sample data only over HTTP. Keep inbound SSH limited to your IP. Neither 5000 nor 5173 needs public access.

## Updates and recovery

Push source changes to main. No need to commit new dist builds. To undo a bad change, use git revert on the offending commit locally, test it and push main again. Avoid force pushing. If a build fails, inspect the Actions logs or service journal, then correct the underlying error. If the service fails during startup check pm2 logs aligncv-backend --lines 30 --nostream. If the Node installation or deployment scripts change, rerun bash ops/setup.sh from the updated checkout. To pause polling run sudo systemctl disable --now aligncv-deploy.timer. This leaves the app running and does not cancel an already active deployment.

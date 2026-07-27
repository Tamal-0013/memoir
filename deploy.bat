@echo off
echo 🚀 Deploying Memoir App...
git add .
git commit -m "Update %date% %time%"
git push origin main
echo ✅ Deployed!
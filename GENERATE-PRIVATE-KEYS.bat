@echo off
where py >nul 2>&1
if errorlevel 1 goto python
py -3 -c "import secrets; print('DW_MAULIK_KEY='+secrets.token_urlsafe(32)); print('DW_HEMAKSHI_KEY='+secrets.token_urlsafe(32))"
goto finish
:python
python -c "import secrets; print('DW_MAULIK_KEY='+secrets.token_urlsafe(32)); print('DW_HEMAKSHI_KEY='+secrets.token_urlsafe(32))"
:finish
echo Copy these to Cloudflare secrets only. Do not share or commit them.
pause

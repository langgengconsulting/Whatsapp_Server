@echo off
cd /d "D:\Development project langgeng\wa sender\wa_blash"
"C:\laragon\bin\php\php-8.2.0\php.exe" artisan schedule:run >> scheduler.log 2>&1

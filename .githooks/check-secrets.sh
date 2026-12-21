#!/bin/sh
# Penjaga rahasia Sphragis. Menolak commit/push yang membawa file atau kunci rahasia.
# Dipakai oleh .githooks/pre-commit (perubahan yang di-stage) dan .githooks/pre-push (commit yang akan dikirim).
# Pemakaian: check-secrets.sh staged | check-secrets.sh range <dari>..<ke>

mode="$1"
if [ "$mode" = "staged" ]; then
  files=$(git diff --cached --name-only --diff-filter=ACMR)
  diff=$(git diff --cached -U0 --diff-filter=ACMR)
else
  files=$(git diff --name-only --diff-filter=ACMR "$2")
  diff=$(git diff -U0 --diff-filter=ACMR "$2")
fi

fail=0

# 1. Nama file yang tidak boleh masuk repo
bad_files=$(printf '%s\n' "$files" | grep -E '(^|/)\.env($|\.)|\.(pem|key|p12|pfx|keystore)$|(^|/)id_(rsa|ed25519)' | grep -vE '\.env\.example$')
if [ -n "$bad_files" ]; then
  echo "✗ File rahasia tidak boleh di-commit:"
  printf '  %s\n' $bad_files
  fail=1
fi

# 2. Isi yang terlihat seperti kunci (hanya baris yang ditambahkan)
added=$(printf '%s\n' "$diff" | grep -E '^\+' | grep -vE '^\+\+\+')
hits=$(printf '%s\n' "$added" | grep -nE \
  -e '-----BEGIN [A-Z ]*PRIVATE KEY-----' \
  -e 'sb_secret_[A-Za-z0-9_-]{10,}' \
  -e 'gh[pousr]_[A-Za-z0-9]{30,}' \
  -e 'AKIA[0-9A-Z]{16}' \
  -e 'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.' \
  -e '(PRIVATE_KEY|SECRET|SERVICE_ROLE_KEY|PASSWORD|TOKEN)[A-Z_]*["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"']?[A-Za-z0-9_./+-]{16,}' )
if [ -n "$hits" ]; then
  echo "✗ Ditemukan sesuatu yang terlihat seperti kunci rahasia:"
  printf '%s\n' "$hits" | cut -c1-120 | sed 's/^/  /'
  fail=1
fi

if [ "$fail" -ne 0 ]; then
  echo ""
  echo "Dibatalkan. Pindahkan nilai rahasia ke .env.local (diabaikan git)."
  echo "Kalau yakin ini bukan rahasia, lewati sekali dengan --no-verify."
  exit 1
fi
exit 0

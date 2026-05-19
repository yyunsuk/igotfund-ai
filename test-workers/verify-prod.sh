#!/bin/bash
# 배포 후 https://igf.atreez.cc 검증.
#   bash test-workers/verify-prod.sh
set -u
BASE="https://igf.atreez.cc"
ROUTES=(
  "/api/health"
  "/"
  "/admin"
  "/investor"
  "/founder"
  "/admin/funds"
  "/auth/sign-in"
)

pass=0; fail=0
for r in "${ROUTES[@]}"; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" -L --max-redirs 5 --max-time 20 "$BASE$r" 2>/dev/null || echo "000")
  # 200·301·302·303·307 are all expected (auth redirects)
  if [[ "$code" =~ ^(200|301|302|303|307|308)$ ]]; then
    printf "  ✅ %-30s %s\n" "$r" "$code"; pass=$((pass+1))
  else
    printf "  ❌ %-30s %s\n" "$r" "$code"; fail=$((fail+1))
  fi
done

echo ""
echo "  ┌─ /api/health JSON ─"
curl -sS --max-time 10 "$BASE/api/health" | head -c 200
echo ""
echo ""
echo "  ┌─ HTTPS cert"
echo | openssl s_client -connect igf.atreez.cc:443 -servername igf.atreez.cc 2>/dev/null \
  | openssl x509 -noout -subject -issuer -enddate 2>/dev/null | sed 's/^/    /'

echo ""
echo "📊 $pass passed, $fail failed"
[ "$fail" = 0 ] && exit 0 || exit 1

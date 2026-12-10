#!/usr/bin/env bash
# Input that is wrong, too large or written differently from last time.
#
# The body parser accepts ten megabytes, so any field without a bound of its
# own accepts ten megabytes — and the chat message goes straight to a paid
# model. Email addresses were compared exactly as typed, so the same mailbox
# could hold two accounts. Each check sends the input that used to get through.
#
# Usage: DATABASE_URL=... bash scripts/test/validation.sh
set -uo pipefail

BASE="${BASE_URL:-http://localhost:4020}"
API="$BASE/api"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
PASS=0
FAIL=0

ck() {
  if [ "$2" = "1" ]; then
    echo "PASS  $1"
    PASS=$((PASS + 1))
  else
    echo "FAIL  $1 ${3:+— $3}"
    FAIL=$((FAIL + 1))
  fi
}
is400() { [ "$1" = "400" ] && echo 1 || echo 0; }

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL must be set."
  exit 1
fi

S=$(date +%s%N)
code() {
  # $1 method, $2 path, $3 token (or -), $4 body
  local auth=()
  [ "$3" != "-" ] && auth=(-H "Authorization: Bearer $3")
  curl -s -o /dev/null -w '%{http_code}' -X "$1" "$API$2" "${auth[@]}" \
    -H 'Content-Type: application/json' --data-binary "$4"
}
json() { python3 -c "import json,sys;print(json.dumps(sys.argv[1]))" "$1"; }
long() { python3 -c "print('x' * $1)"; }

EMAIL="valid$S@test.local"
TOKEN=$(curl -s -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"V\",\"email\":\"$EMAIL\",\"password\":\"password123\"}" |
  python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))")
[ -z "$TOKEN" ] && { echo "Could not create a test account (rate limited?)."; exit 1; }
CID=$(curl -s -X POST "$API/courses/generate" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Validation","language":"English","type":"image","topics":[{"title":"T","subtopics":["S"]}]}' |
  python3 -c "import sys,json;print(json.load(sys.stdin)['data']['id'])")

# ─────────────────────────────────────────────────────────────────────────────
echo "=== nothing unbounded reaches a paid model or the database ==="
ck "a 100,000-character chat message is refused" \
  "$(is400 "$(code POST "/chat/$CID" "$TOKEN" "{\"message\":$(json "$(long 100000)")}")")"
ck "an empty chat message is refused" "$(is400 "$(code POST "/chat/$CID" "$TOKEN" '{"message":"   "}')")"
ck "a normal chat message is accepted" \
  "$([ "$(code POST "/chat/$CID" "$TOKEN" '{"message":"What is this course about?"}')" = "200" ] && echo 1 || echo 0)"
ck "a note over the 50,000-character limit is refused" \
  "$(is400 "$(code PUT "/notes/$CID" "$TOKEN" "{\"content\":$(json "$(long 60000)")}")")"
ck "a note that is not text is refused" "$(is400 "$(code PUT "/notes/$CID" "$TOKEN" '{"content":42}')")"
ck "a bookmark at a negative position is refused" \
  "$(is400 "$(code POST "/bookmarks" "$TOKEN" "{\"courseId\":\"$CID\",\"topicIndex\":-1,\"subtopicIndex\":0,\"subtopicTitle\":\"S\"}")")"
ck "a bookmark with a 10,000-character note is refused" \
  "$(is400 "$(code POST "/bookmarks" "$TOKEN" "{\"courseId\":\"$CID\",\"topicIndex\":0,\"subtopicIndex\":0,\"subtopicTitle\":\"S\",\"note\":$(json "$(long 10000)")}")")"
ck "a rating outside one to five is refused" "$(is400 "$(code POST "/ratings/$CID" "$TOKEN" '{"rating":11}')")"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== profile and passwords ==="
ck "a profile email that is not an address is refused" \
  "$(is400 "$(code PUT "/users/profile" "$TOKEN" '{"email":"not-an-address"}')")"
ck "a 500-character name is refused" \
  "$(is400 "$(code PUT "/users/profile" "$TOKEN" "{\"name\":$(json "$(long 500)")}")")"
ck "a password longer than bcrypt reads is refused at signup" \
  "$(is400 "$(code POST "/auth/register" - "{\"name\":\"L\",\"email\":\"long$S@test.local\",\"password\":$(json "$(long 100)")}")")"

RAW=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
HASH=$(node -e "console.log(require('crypto').createHash('sha256').update('$RAW').digest('hex'))")
node -e "
  const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
  const p = new PrismaClient();
  p.user.update({ where: { email: '$EMAIL' }, data: { resetPasswordToken: '$HASH', resetPasswordExpires: new Date(Date.now() + 3600000) } })
    .then(() => p.\$disconnect());
" >/dev/null
ck "a reset to a one-character password is refused" \
  "$(is400 "$(code POST "/auth/reset-password/$RAW" - '{"password":"a"}')")"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== an email address is one account, however it is typed ==="
MIXED="Mixed.Case$S@Test.Local"
LOWER=$(echo "$MIXED" | tr '[:upper:]' '[:lower:]')
curl -s -o /dev/null -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"M\",\"email\":\"$MIXED\",\"password\":\"password123\"}"
ck "signing in with different capitals works" \
  "$([ "$(code POST "/auth/login" - "{\"email\":\"$LOWER\",\"password\":\"password123\"}")" = "200" ] && echo 1 || echo 0)"
ck "the same address in other capitals cannot open a second account" \
  "$(is400 "$(code POST "/auth/register" - "{\"name\":\"M2\",\"email\":\"$LOWER\",\"password\":\"password123\"}")")"

# An account stored before addresses were normalised must keep working.
LEGACY="Legacy.User$S@Test.Local"
node -e "
  const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
  const bcrypt = require('$REPO/backend/node_modules/bcryptjs');
  const p = new PrismaClient();
  bcrypt.hash('password123', 4).then(h =>
    p.user.create({ data: { name: 'Legacy', email: '$LEGACY', password: h } })
  ).then(() => p.\$disconnect());
" >/dev/null
ck "an older account stored with capitals still signs in as typed" \
  "$([ "$(code POST "/auth/login" - "{\"email\":\"$LEGACY\",\"password\":\"password123\"}")" = "200" ] && echo 1 || echo 0)"
ck "and in lower case" \
  "$([ "$(code POST "/auth/login" - "{\"email\":\"$(echo "$LEGACY" | tr '[:upper:]' '[:lower:]')\",\"password\":\"password123\"}")" = "200" ] && echo 1 || echo 0)"

LT=$(curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$LEGACY\",\"password\":\"password123\"}" |
  python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))")
ck "saving a profile with your own address in other capitals is not 'already in use'" \
  "$([ "$(code PUT "/users/profile" "$LT" "{\"email\":\"$(echo "$LEGACY" | tr '[:upper:]' '[:lower:]')\"}")" = "200" ] && echo 1 || echo 0)"

echo
echo "=== characters the database cannot store are refused, not crashed on ==="
ck "a NUL character in an id is a 400, not a 500" \
  "$(is400 "$(curl -s -o /dev/null -w '%{http_code}' "$API/courses/%00abc" -H "Authorization: Bearer $TOKEN")")"
ck "a NUL character in a note is a 400, not a 500" \
  "$(is400 "$(code PUT "/notes/$CID" "$TOKEN" '{"content":"before\u0000after"}')")"

echo
echo "=== links that leave the app are always absolute ==="
# Payment return URLs used to interpolate FRONTEND_URL directly, so with it
# unset Stripe was handed "undefined/billing" and refused to open checkout.
url_with() {
  env -u FRONTEND_URL -u PUBLIC_URL -u RAILWAY_PUBLIC_DOMAIN "$@" node -e "
    console.log(require('$REPO/backend/dist/utils/baseUrl').getBaseUrl());"
}
ck "with nothing configured, links still point at a real server" \
  "$(url_with PORT=4020 | grep -qE '^http://localhost:4020$' && echo 1 || echo 0)" "got $(url_with PORT=4020)"
ck "never the string 'undefined'" "$(url_with | grep -q undefined && echo 0 || echo 1)"
ck "Railway's own domain is used when nothing else is set" \
  "$(url_with RAILWAY_PUBLIC_DOMAIN=shop.up.railway.app | grep -qx 'https://shop.up.railway.app' && echo 1 || echo 0)"
ck "a configured URL wins, without a trailing slash" \
  "$(url_with FRONTEND_URL=https://example.com/ RAILWAY_PUBLIC_DOMAIN=x.up.railway.app | grep -qx 'https://example.com' && echo 1 || echo 0)"
ck "no fallback points at the original author's domain" \
  "$(grep -rn \"'https://coursbit.com'\" "$REPO/backend/src" | grep -q . && echo 0 || echo 1)"
echo
echo "==== VALIDATION: $PASS PASS / $FAIL FAIL ===="
[ "$FAIL" -eq 0 ]

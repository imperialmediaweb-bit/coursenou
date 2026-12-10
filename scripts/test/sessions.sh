#!/usr/bin/env bash
# Sessions: how they start, how they end, and who else can reach them.
#
# The failures here are silent by nature. A sign-out that does not end the
# session looks exactly like one that does — the button works, the screen goes
# back to the login page — and only a copied token reveals the difference. So
# every check below keeps a token from before, does the thing that should kill
# it, and then tries to use it.
#
# Usage: DATABASE_URL=... bash scripts/test/sessions.sh
set -uo pipefail

BASE="${BASE_URL:-http://localhost:4020}"
API="$BASE/api"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT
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

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL must be set."
  exit 1
fi

S=$(date +%s%N)
db() { node -e "
const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => { $1 ; await p.\$disconnect(); })().catch(e => { console.error(e.message); process.exit(1); });
"; }

register() {
  curl -s -X POST "$API/auth/register" -H 'Content-Type: application/json' \
    -d "{\"name\":\"T\",\"email\":\"$1\",\"password\":\"$2\"}" >/dev/null
}
# Signs in, saving the refresh cookie to $3 and printing the access token.
signin() {
  curl -s -c "$3" -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" |
    python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))"
}
status_with_token() {
  curl -s -o /dev/null -w '%{http_code}' "$API/auth/me" -H "Authorization: Bearer $1"
}
status_of_refresh() {
  curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST "$API/auth/refresh"
}

# ─────────────────────────────────────────────────────────────────────────────
echo "=== another website cannot read a signed-in user's session ==="
EMAIL="cors$S@test.local"
register "$EMAIL" password123
signin "$EMAIL" password123 "$SCRATCH/cors.jar" >/dev/null

FOREIGN=$(curl -s -D - -o "$SCRATCH/cors.body" -b "$SCRATCH/cors.jar" -X POST "$API/auth/refresh" \
  -H "Origin: https://evil.example")
ck "a foreign origin is not echoed back" \
  "$(echo "$FOREIGN" | grep -qi '^access-control-allow-origin: https://evil.example' && echo 0 || echo 1)" \
  "with credentials allowed, that would let any site read the response"
ck "credentials are not granted to a foreign origin" \
  "$(echo "$FOREIGN" | grep -qi '^access-control-allow-origin:' && echo 0 || echo 1)"

COOKIE=$(curl -s -D - -o /dev/null -X POST "$API/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"password123\"}" | grep -i '^set-cookie:.*refreshToken')
ck "the refresh cookie is HttpOnly" "$(echo "$COOKIE" | grep -qi 'HttpOnly' && echo 1 || echo 0)"
ck "the refresh cookie is not sent cross-site" \
  "$(echo "$COOKIE" | grep -qiE 'SameSite=(Lax|Strict)' && echo 1 || echo 0)" "got: $(echo "$COOKIE" | grep -oi 'samesite=[a-z]*')"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== signing out ends the session ==="
EMAIL="logout$S@test.local"
register "$EMAIL" password123
TOKEN=$(signin "$EMAIL" password123 "$SCRATCH/logout.jar")
cp "$SCRATCH/logout.jar" "$SCRATCH/logout-stolen.jar"

ck "the session works before signing out" "$([ "$(status_with_token "$TOKEN")" = "200" ] && echo 1 || echo 0)"
curl -s -o /dev/null -b "$SCRATCH/logout.jar" -X POST "$API/auth/logout" -H "Authorization: Bearer $TOKEN"
ck "a copied refresh cookie stops working after sign-out" \
  "$([ "$(status_of_refresh "$SCRATCH/logout-stolen.jar")" = "401" ] && echo 1 || echo 0)" \
  "got $(status_of_refresh "$SCRATCH/logout-stolen.jar")"
ck "the access token stops working immediately, not when it expires" \
  "$([ "$(status_with_token "$TOKEN")" = "401" ] && echo 1 || echo 0)" "got $(status_with_token "$TOKEN")"
ck "signing in again works" \
  "$([ -n "$(signin "$EMAIL" password123 "$SCRATCH/logout2.jar")" ] && echo 1 || echo 0)"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== several tabs refreshing at once do not sign each other out ==="
EMAIL="race$S@test.local"
register "$EMAIL" password123
signin "$EMAIL" password123 "$SCRATCH/race.jar" >/dev/null
for i in 1 2 3 4 5; do
  (status_of_refresh "$SCRATCH/race.jar" > "$SCRATCH/race.$i") &
done
wait
# Each file holds a bare status code with no trailing newline, so read them
# one by one — concatenated they run together into a single line.
OK=0
for i in 1 2 3 4 5; do [ "$(cat "$SCRATCH/race.$i")" = "200" ] && OK=$((OK + 1)); done
ck "five simultaneous refreshes all succeed" "$([ "$OK" = "5" ] && echo 1 || echo 0)" "$OK of 5 got 200"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== a password reset ends every session ==="
EMAIL="reset$S@test.local"
register "$EMAIL" password123
TOKEN=$(signin "$EMAIL" password123 "$SCRATCH/reset.jar")

curl -s -o /dev/null -X POST "$API/auth/forgot-password" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\"}"
STORED=$(db "const u = await p.user.findUnique({ where: { email: '$EMAIL' } }); console.log(u.resetPasswordToken || '')")
ck "a reset token is issued" "$([ -n "$STORED" ] && echo 1 || echo 0)"
ck "only its hash is stored" "$([ ${#STORED} = 64 ] && echo 1 || echo 0)" "stored value is ${#STORED} characters"

# The emailed token cannot be read back from the database any more — which is
# the point — so plant one whose value the test knows.
RAW=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
HASH=$(node -e "console.log(require('crypto').createHash('sha256').update('$RAW').digest('hex'))")
db "await p.user.update({ where: { email: '$EMAIL' }, data: { resetPasswordToken: '$HASH', resetPasswordExpires: new Date(Date.now() + 3600000) } })"

ck "the stored hash itself does not work as a token" \
  "$([ "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/reset-password/$HASH" -H 'Content-Type: application/json' -d '{"password":"hashattempt123"}')" = "400" ] && echo 1 || echo 0)"

FIRST=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/reset-password/$RAW" \
  -H 'Content-Type: application/json' -d '{"password":"newpassword123"}')
SECOND=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/reset-password/$RAW" \
  -H 'Content-Type: application/json' -d '{"password":"thirdpassword123"}')
ck "the reset works once" "$([ "$FIRST" = "200" ] && echo 1 || echo 0)" "got $FIRST"
ck "and cannot be replayed" "$([ "$SECOND" = "400" ] && echo 1 || echo 0)" "got $SECOND"
ck "the old access token is dead" "$([ "$(status_with_token "$TOKEN")" = "401" ] && echo 1 || echo 0)"
ck "the old refresh cookie is dead" "$([ "$(status_of_refresh "$SCRATCH/reset.jar")" = "401" ] && echo 1 || echo 0)"
ck "the new password works" \
  "$([ -n "$(signin "$EMAIL" newpassword123 "$SCRATCH/reset2.jar")" ] && echo 1 || echo 0)"
ck "the old password does not" \
  "$([ -z "$(signin "$EMAIL" password123 "$SCRATCH/reset3.jar")" ] && echo 1 || echo 0)"

EXPIRED_RAW=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
EXPIRED_HASH=$(node -e "console.log(require('crypto').createHash('sha256').update('$EXPIRED_RAW').digest('hex'))")
db "await p.user.update({ where: { email: '$EMAIL' }, data: { resetPasswordToken: '$EXPIRED_HASH', resetPasswordExpires: new Date(Date.now() - 60000) } })"
ck "an expired reset token is refused" \
  "$([ "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/auth/reset-password/$EXPIRED_RAW" -H 'Content-Type: application/json' -d '{"password":"expiredattempt123"}')" = "400" ] && echo 1 || echo 0)"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== changing the password signs out other devices, not this one ==="
EMAIL="change$S@test.local"
register "$EMAIL" password123
OTHER=$(signin "$EMAIL" password123 "$SCRATCH/other.jar")
THIS=$(signin "$EMAIL" password123 "$SCRATCH/this.jar")

CHANGED=$(curl -s -c "$SCRATCH/this-after.jar" -b "$SCRATCH/this.jar" -X PUT "$API/users/password" \
  -H "Authorization: Bearer $THIS" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"password123","newPassword":"changedpassword123"}')
NEW=$(echo "$CHANGED" | python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))" 2>/dev/null)
ck "the change succeeds" "$([ -n "$NEW" ] && echo 1 || echo 0)" "$(echo "$CHANGED" | head -c 120)"
ck "the other device is signed out" "$([ "$(status_with_token "$OTHER")" = "401" ] && echo 1 || echo 0)"
ck "its refresh cookie is dead too" "$([ "$(status_of_refresh "$SCRATCH/other.jar")" = "401" ] && echo 1 || echo 0)"
ck "this device carries on with the token it was handed" \
  "$([ "$(status_with_token "$NEW")" = "200" ] && echo 1 || echo 0)"
ck "and can still refresh" "$([ "$(status_of_refresh "$SCRATCH/this-after.jar")" = "200" ] && echo 1 || echo 0)"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== the demo account still signs in ==="
DEMO=$(curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"demo@coursbit.com","password":"demo123456"}' |
  python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))" 2>/dev/null)
ck "demo@coursbit.com signs in" "$([ -n "$DEMO" ] && echo 1 || echo 0)"
ck "and its session works" "$([ "$(status_with_token "$DEMO")" = "200" ] && echo 1 || echo 0)"

echo
echo "==== SESSIONS: $PASS PASS / $FAIL FAIL ===="
[ "$FAIL" -eq 0 ]

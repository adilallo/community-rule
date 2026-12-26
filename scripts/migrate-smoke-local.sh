#!/usr/bin/env bash
# Run migrations, optionally followed by the security and database checks.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ $# -gt 1 || ( $# -eq 1 && $1 != --pre-release ) ]]; then
  echo "Usage: $0 [--pre-release]" >&2
  exit 2
fi

# Pin every command (including cleanup) to the same local daemon.
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS DOCKER_TLS_VERIFY DOCKER_CERT_PATH
if ! endpoint=$(docker context inspect --format '{{(index .Endpoints "docker").Host}}' 2>/dev/null) ||
    [[ $endpoint != unix:///* ]]; then
  echo "Select a local Docker context with a Unix socket." >&2
  exit 1
fi
local_docker() {
  local status
  docker --host "$endpoint" "$@" 2>/dev/null || {
    status=$?
    # Docker errors can include the daemon address or the full port mapping.
    if [[ $1 != exec ]]; then
      echo "Docker $1 failed for disposable Postgres." >&2
    fi
    return "$status"
  }
}

work=$(mktemp -d "${TMPDIR:-/tmp}/cr_maint_614_XXXXXXXXXXXX")
name=${work##*/}
id=
read_container_id() {
  local candidate=
  [[ -f "$work/cid" ]] || return 1
  # Read through EOF. Command substitution silently drops embedded NULs.
  IFS= read -r -d '' candidate < "$work/cid" && return 1
  candidate=${candidate%$'\n'}
  [[ $candidate =~ ^[0-9a-f]{64}$ ]] || return 1
  id=$candidate
}
cleanup() {
  local status=$?
  trap '' HUP INT TERM
  # A signal can arrive between creation and reading the ID.
  if [[ -n $id ]] || read_container_id; then
    if ! local_docker rm -fv "$id" >/dev/null; then
      echo "Could not remove the disposable Postgres container for $name." >&2
      status=1
    fi
  fi
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

# Only Docker writes the ID. A name collision gives us nothing to remove.
password=$(node -p 'require("node:crypto").randomBytes(24).toString("hex")')
if [[ ! $name =~ ^cr_maint_614_[a-zA-Z0-9]{12}$ || ! $password =~ ^[0-9a-f]{48}$ ]]; then
  echo "Invalid disposable database settings." >&2
  exit 1
fi
echo "→ Creating disposable Postgres ($name)"
POSTGRES_PASSWORD="$password" local_docker create --cidfile "$work/cid" \
  --name "$name" -e POSTGRES_PASSWORD -e "POSTGRES_DB=$name" \
  -p 127.0.0.1::5432 postgres:16-alpine >/dev/null
if ! read_container_id; then
  echo "Docker did not return a valid container ID." >&2
  exit 1
fi
local_docker start "$id" >/dev/null
binding=$(local_docker port "$id" 5432/tcp)
port=${binding##*:}
if [[ ! $port =~ ^[1-9][0-9]{0,4}$ || $port -gt 65535 || $binding != "127.0.0.1:$port" ]]; then
  echo "Expected one loopback port for Postgres." >&2
  exit 1
fi
url="postgresql://postgres:$password@$binding/$name"

# The image's temporary initialization server only listens on a Unix socket.
for i in {1..30}; do
  if local_docker exec "$id" pg_isready -h 127.0.0.1 -p 5432 -U postgres -d "$name" >/dev/null; then
    break
  fi
  if [[ $i == 30 ]]; then
    echo "Postgres did not become ready in 30s." >&2
    exit 1
  fi
  sleep 1
done

# Keep test uploads and caches private. Explicit empty values also override .env.
run_local() {
  # Compare the original publication with a fresh inspection of our captured ID.
  local mapping
  if ! mapping=$(local_docker inspect "$id" --format '{{with index (index .NetworkSettings.Ports "5432/tcp") 0}}{{.HostIp}}:{{.HostPort}}{{end}}') ||
      [[ $mapping != "$binding" ]]; then
    echo "Disposable Postgres port mapping missing or changed." >&2
    exit 1
  fi
  env -i PATH="$PATH" HOME="$work" TMPDIR="$work" CHECKPOINT_DISABLE=1 \
    CLOUDRON_POSTGRESQL_URL="$url" TEST_DATABASE_URL="$url" DATABASE_URL="$url" \
    CLOUDRON_MAIL_SMTP_SERVER= CLOUDRON_MAIL_SMTP_PORT= \
    CLOUDRON_APP_ORIGIN= RULE_ADMIN_EMAILS= UPLOAD_ROOT="$work/uploads" \
    SESSION_SECRET="$password" node scripts/check-pre-release.mjs "$name" "$port" "$@"
}

echo "→ Applying migrations to database $name on port $port"
run_local migrate
run_local probe
echo "→ Migration smoke check passed"
[[ ${1:-} == --pre-release ]] || exit 0

shopt -s nullglob
database=(tests/unit/*Database.test.ts)
if [[ ${#database[@]} == 0 ]]; then
  echo "No database suites found." >&2
  exit 1
fi
suites=(
  "${database[@]}"
  tests/unit/{sessionLifecycle,authSessionRoute,adminLoginSession,authGuestClaimsRoute}.test.ts
  tests/unit/{authMagicLinkRequestRoute,authMagicLinkRequestLimits,authMagicLinkVerifyRoute}.test.ts
  tests/unit/{accountFailureRoutes,userEmailChangeVerifyRoute,userMeDeleteRoute}.test.ts
  tests/unit/{publishedRuleAccess,publishedRules,ruleEndpointAccess,ruleOwnerEmailPrivacy}.test.ts
  tests/unit/{ruleVisibility,ruleExportToken,guestRuleClaim,rulesShareRoute}.test.ts
  tests/unit/{uploadsByIdRoute,uploadsPostRoute,linkUploads,copyNamedUploads,extractUploadIds}.test.ts
  tests/unit/{createFlowUploadConstants,createFlowUploadValidation,saveCreateFlowUpload,stripImageMetadata}.test.ts
  tests/unit/{securityHeaders,crossSiteRequests,privacyRetention,opsPruneRoute,pruneExpiredRecords}.test.ts
)

# Triggers, aggregate counts and pruning require exclusive use of the database.
echo "→ Running ${#database[@]} database suites and security checks"
run_local test "${suites[@]}"

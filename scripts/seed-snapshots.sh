#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

spec=tests/e2e/visual-regression.spec.ts
target=
check_target() {
  if [[ ! -f $target || -L $target || -L $spec-snapshots || -L tests/e2e || -L tests ]] ||
    ! git diff --quiet HEAD -- "$target" || [[ $(git hash-object -- "$target") != "$original" ]]; then
    echo "Expected an unchanged, tracked reference image" >&2
    exit 1
  fi
}

args=("$spec")
if (( $# )); then
  if [[ $# != 2 || $1 != --update || ! $2 =~ ^([a-z0-9-]+)-(chromium|firefox|webkit|mobile)\.png$ ]]; then
    echo "Usage: $0 [--update NAME-PROJECT.png]" >&2
    exit 2
  fi
  project=${BASH_REMATCH[2]}
  case ${BASH_REMATCH[1]} in
    homepage-full) title="homepage full page screenshot" ;;
    homepage-viewport) title="homepage viewport screenshot" ;;
    blog-listing) title="blog listing page" ;;
    blog-post) title="blog post page" ;;
    blog-post-mac)
      echo "$2 is taken on a Mac. This command draws on Linux. See docs/testing-guide.md" >&2
      exit 2 ;;
    404-error) title="404 error page" ;;
    *) echo "Unknown reference image" >&2; exit 2 ;;
  esac
  target=$spec-snapshots/$2
  original=$(git rev-parse --verify "HEAD:$target")
  check_target
  args+=(--project="$project" --grep="$title$" --update-snapshots=all)
fi

if [[ -n ${SNAPSHOT_WORKERS:-} ]]; then
  [[ $SNAPSHOT_WORKERS == 1 || $SNAPSHOT_WORKERS == 2 ]] || exit 2
  args+=(--workers="$SNAPSHOT_WORKERS")
fi

pins=$(node -e '
  const engines = require("./package.json").engines;
  const packages = require("./package-lock.json").packages;
  const locked = packages[""]?.engines;
  const playwright = packages["node_modules/@playwright/test"]?.version;
  const pins = [engines?.node, engines?.npm, playwright];
  if (!pins.every(v => typeof v === "string" && /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(v))) {
    throw new Error("Expected exact Node, npm and Playwright versions");
  }
  if (locked?.node !== engines.node || locked?.npm !== engines.npm ||
      packages["node_modules/playwright"]?.version !== playwright ||
      packages["node_modules/playwright-core"]?.version !== playwright) {
    throw new Error("Inconsistent runtime or Playwright versions in package-lock.json");
  }
  console.log(pins.join(" "));
')
read -r node_version npm_version playwright_version <<< "$pins"
image=mcr.microsoft.com/playwright:v${playwright_version}-noble

# Resolve once, before transferring any source. Never follow a context switch.
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS DOCKER_TLS_VERIFY DOCKER_CERT_PATH
endpoint=$(docker context inspect 2>/dev/null --format '{{(index .Endpoints "docker").Host}}')
if [[ $endpoint != unix:///* ]]; then
  echo "Select a local Docker context with a Unix socket." >&2
  exit 1
fi
local_docker() {
  docker --host "$endpoint" "$@" 2>/dev/null
}

work=$(mktemp -d "${TMPDIR:-/tmp}/snapshot-run.XXXXXXXX")
stage=
db=
runner=
volume=
read_id() {
  local candidate=
  [[ -f $1 && ! -L $1 ]] || return 1
  IFS= read -r -d '' candidate < "$1" && return 1
  candidate=${candidate%$'\n'}
  [[ $candidate =~ ^[0-9a-f]{64}$ ]] || return 1
  printf '%s' "$candidate"
}
remove_one() {
  local_docker rm -fv "$1" >/dev/null || return 1
  ! local_docker inspect --format '{{.Id}}' "$1" >/dev/null
}
remove_containers() {
  local failed=0 remaining
  # Recover only IDs written by these two creates, including on interruption.
  if [[ -z $runner && -e $work/runner ]]; then runner=$(read_id "$work/runner") || failed=1; fi
  if [[ -z $db && -e $work/db ]]; then db=$(read_id "$work/db") || failed=1; fi
  if [[ -n $runner ]]; then
    remove_one "$runner" || failed=1
  fi
  if [[ -n $db ]]; then
    if [[ -z $volume ]]; then
      volume=$(local_docker inspect --format '{{range .Mounts}}{{.Name}}{{end}}' "$db") || failed=1
    fi
    remove_one "$db" || failed=1
    if [[ $volume =~ ^[0-9a-f]{64}$ ]]; then
      remaining=$(local_docker volume ls -q --filter "name=^$volume$") || failed=1
      [[ -z $remaining ]] || failed=1
    else
      failed=1
    fi
  fi
  rm -f -- "$work/runner" "$work/db"
  db= runner= volume=
  if (( failed )); then
    echo "Cannot verify snapshot container and volume cleanup." >&2
    return 1
  fi
}
cleanup() {
  local status=$?
  trap '' HUP INT TERM
  remove_containers || status=1
  if [[ -n $stage ]]; then rm -rf -- "$stage"; fi
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

# Only the two disposable containers share this loopback interface.
name=cr_maint_619_$(node -p 'require("node:crypto").randomBytes(12).toString("hex")')
password=$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')
[[ $name =~ ^cr_maint_619_[0-9a-f]{24}$ && $password =~ ^[0-9a-f]{64}$ ]] || exit 1
POSTGRES_PASSWORD="$password" local_docker create --cidfile "$work/db" --name "$name" \
  --network bridge -e POSTGRES_PASSWORD -e POSTGRES_DB="$name" -e PGPORT=5619 \
  postgres:16-alpine postgres -p 5619 -c listen_addresses=127.0.0.1 >/dev/null
db=$(read_id "$work/db")
local_docker start "$db" >/dev/null
inspect='{{.Id}} {{.HostConfig.NetworkMode}} {{if .HostConfig.PortBindings}}1{{else}}0{{end}} {{if .HostConfig.Binds}}1{{else}}0{{end}}'
state=$(local_docker inspect --format "$inspect" "$db")
[[ $state == "$db bridge 0 0" ]] || exit 1
volume=$(local_docker inspect --format '{{range .Mounts}}{{.Name}}{{end}}' "$db")
[[ $volume =~ ^[0-9a-f]{64}$ ]] || exit 1

workspace="/tmp/$name"
local_docker create --cidfile "$work/runner" --init --workdir "$workspace" \
  --network "container:$db" -e NEXT_TELEMETRY_DISABLED=1 -e E2E_PORT=3619 \
  -e CLOUDRON_POSTGRESQL_URL= -e TEST_DATABASE_URL= -e DATABASE_URL= \
  -e CLOUDRON_MAIL_SMTP_SERVER= -e npm_config_logs_max=0 \
  -e "PINNED_NODE=$node_version" -e "PINNED_NPM=$npm_version" \
  "$image" sleep infinity >/dev/null
runner=$(read_id "$work/runner")
[[ $runner != "$db" ]] || exit 1
local_docker start "$runner" >/dev/null
state=$(local_docker inspect --format "$inspect" "$runner")
[[ $state == "$runner container:$db 0 0" ]] || exit 1

git ls-files -z -- app content data lib messages prisma public scripts stories .storybook tests \
  instrumentation.ts next.config.mjs package.json package-lock.json \
  performance-budgets.json playwright.config.ts \
  postcss.config.mjs tsconfig.json \
  ':(exclude,glob)**/.env*' ':(exclude,glob)**/.npmrc' ':(exclude,glob)**/*.pem' \
  ':(exclude,glob)**/node_modules/**' ':(exclude,glob)**/.next/**' |
  COPYFILE_DISABLE=1 tar -cf - --no-recursion --null -T - |
  local_docker exec -i "$runner" tar --no-same-owner -xpf -

echo "Installing pinned snapshot dependencies"
local_docker exec "$runner" bash -euc '
  npm install --prefix /opt/runtime --no-audit --no-fund "node@$PINNED_NODE" "npm@$PINNED_NPM"
  export PATH="/opt/runtime/node_modules/.bin:$PATH"
  [[ $(node --version) == "v$PINNED_NODE" && $(npm --version) == "$PINNED_NPM" ]] || exit 1
  npm ci --engine-strict --no-audit --no-fund
' >/dev/null &
wait "$!"

run_phase() {
  printf '%s' "$password" | local_docker exec -i "$runner" bash -euc '
    export PATH="/opt/runtime/node_modules/.bin:$PATH"
    exec node scripts/snapshot-runner.mjs "$@"
  ' snapshots "$name" "$@" &
  wait "$!"
}
for attempt in {1..30}; do
  if local_docker exec "$db" pg_isready -h 127.0.0.1 -p 5619 -U postgres -d "$name" >/dev/null; then
    break
  fi
  (( attempt < 30 )) || exit 1
  sleep 1
done
run_phase prepare
# Only the preparation may need the network. The browsers need loopback alone.
local_docker network disconnect bridge "$db"
networks=$(local_docker inspect --format '{{len .NetworkSettings.Networks}}' "$db")
[[ $networks == 0 ]] || exit 1
if [[ -n $target ]]; then local_docker exec "$runner" rm -- "$target"; fi
run_phase compare "${args[@]}"

if [[ -n $target ]]; then
  # Stage on the checkout filesystem so replacement is a single rename.
  stage=$(mktemp -d ./.snapshot-update.XXXXXXXX)
  local_docker cp "$runner:$workspace/$target" "$stage/image.png"
  remove_containers
  [[ -f $stage/image.png && ! -L $stage/image.png ]] || exit 1
  node -e '
    const png = require("node:fs").readFileSync(process.argv[1]);
    if (png.subarray(0, 16).toString("hex") !== "89504e470d0a1a0a0000000d49484452" ||
        png.subarray(-12).toString("hex") !== "0000000049454e44ae426082") {
      throw new Error("Expected a complete PNG");
    }
  ' "$stage/image.png"
  check_target
  mv -f -- "$stage/image.png" "$target"
  echo "Updated $target. Review the image before committing."
fi

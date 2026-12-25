#!/bin/sh
# Build, tag, and push the community-rule image to the Gitea container
# registry on git.medlab.host. See docs/guides/ops-runbook.md §3.
# Before building, manually increase and commit the CloudronManifest.json
# version. Build from that clean commit and use its version as the release tag.
#
# Usage:
#   ./scripts/docker-release.sh              # tag = git short SHA
#   TAG=v0.1.1 ./scripts/docker-release.sh   # explicit tag
#
# Builds for linux/amd64 explicitly so the image runs on the Cloudron host
# (x86_64) even when this script runs on an Apple Silicon laptop (aarch64).
# buildx pushes directly to the registry — no intermediate local image.
#
# Prerequisites:
#   - docker login git.medlab.host  (Gitea PAT with read+write:package)
#   - Push permission to the CommunityRule org's packages
#   - docker buildx (ships with Docker Desktop)

set -e

IMAGE="${IMAGE:-git.medlab.host/communityrule/community-rule}"
TAG="${TAG:-$(git rev-parse --short HEAD)}"
PLATFORM="${PLATFORM:-linux/amd64}"

docker buildx build \
  --platform "$PLATFORM" \
  --tag "$IMAGE:$TAG" \
  --push \
  .

echo
echo "Pushed: $IMAGE:$TAG  ($PLATFORM)"
echo
echo "Next steps:"
echo "  1. Verify the anonymous amd64 pull and the committed manifest version (runbook §3)."
echo "  2. First install:"
echo "       cloudron install --location staging.communityrule.info --image $IMAGE:$TAG"
echo "     Subsequent update:"
echo "       cloudron update --app staging.communityrule.info --image $IMAGE:$TAG"

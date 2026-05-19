#!/bin/bash
set -euo pipefail

#===============================================================================
# igotfund-ai-solo — Staging Deployment
#
# Builds on stage-server-01 and deploys there (single container).
# Uses shared docker infra: shared-network, shared-postgres, shared-nginx.
#
# Usage: ./deploy/deploy-stg.sh [OPTIONS]
#   --skip-build   Reuse latest image on stage server
#   --skip-push    Skip `prisma db push`
#   --seed         Run DB seed after schema push
#   --help, -h     Show usage
#===============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
IMAGE_NAME="igotfund"
APP_PORT=4321

GCP_PROJECT="fantalk-479509"
GCP_ACCOUNT="${GCP_ACCOUNT:-udidfantalk@gmail.com}"
ZONE="asia-northeast3-a"
STG_SERVER="stage-server-01"
REMOTE_PATH="/opt/docker/apps/igotfund"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log_info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step()  { echo -e "\n${BLUE}[$1]${NC} $2"; }

cleanup() {
    local exit_code=$?
    rm -f /tmp/igotfund-stg-src.tar.gz 2>/dev/null || true
    if [ $exit_code -ne 0 ]; then
        log_error "Staging deployment failed! Check logs above."
    fi
    return 0
}
trap cleanup EXIT

gssh() {
    local s="$1"; shift
    gcloud compute ssh "$s" --zone="$ZONE" --project="$GCP_PROJECT" --account="$GCP_ACCOUNT" \
        --ssh-flag="-o ServerAliveInterval=10" \
        --ssh-flag="-o ServerAliveCountMax=3" \
        --ssh-flag="-o ConnectTimeout=15" \
        "$@"
}
gscp() { gcloud compute scp --zone="$ZONE" --project="$GCP_PROJECT" --account="$GCP_ACCOUNT" "$@"; }

#===============================================================================
check_prerequisites() {
    log_step "1/5" "Checking prerequisites..."
    if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | head -n1 >/dev/null 2>&1; then
        log_error "Not authenticated with gcloud. Run: gcloud auth login"; exit 1
    fi
    if ! gssh "$STG_SERVER" --command="echo OK" >/dev/null 2>&1; then
        log_error "Cannot SSH to $STG_SERVER (account: $GCP_ACCOUNT)"; exit 1
    fi
    log_info "Prerequisites met"
}

#===============================================================================
build_on_stage() {
    log_step "2/5" "Building image on stage server..."
    cd "$PROJECT_ROOT"

    # COPYFILE_DISABLE=1 — macOS tar가 AppleDouble(._*) 메타파일을 아카이브에
    # 넣지 않도록 차단. 미설정 시 Linux 빌드의 ESLint가 ._*.ts 파싱 에러를 냄.
    COPYFILE_DISABLE=1 tar czf /tmp/igotfund-stg-src.tar.gz \
        --exclude='node_modules' --exclude='.next' --exclude='.git' \
        --exclude='.turbo' --exclude='.claude' --exclude='coverage' \
        --exclude='docs' --exclude='e2e' --exclude='*.tsbuildinfo' \
        --exclude='._*' --exclude='.DS_Store' \
        -C "$PROJECT_ROOT" .
    log_info "Source archive: $(du -h /tmp/igotfund-stg-src.tar.gz | cut -f1)"

    gscp /tmp/igotfund-stg-src.tar.gz "$STG_SERVER:/tmp/igotfund-stg-src.tar.gz" --compress
    gscp "$SCRIPT_DIR/.env.build.stg" "$STG_SERVER:/tmp/igotfund-stg-env.build"

    IMAGE_TAG=$(date +%Y%m%d-%H%M%S)
    local git_sha build_time
    git_sha=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
    build_time=$(date +%s)
    log_info "Image: $IMAGE_NAME:$IMAGE_TAG (commit: $git_sha)"

    gssh "$STG_SERVER" --command="
        set -e
        BUILD_DIR=\$(mktemp -d /tmp/igotfund-stg-build-XXXXXX)
        tar xzf /tmp/igotfund-stg-src.tar.gz -C \$BUILD_DIR
        cd \$BUILD_DIR
        set -a; source /tmp/igotfund-stg-env.build; set +a

        echo '[INFO] Building builder + runner images...'
        sudo docker build \
            --build-arg GIT_SHA=$git_sha \
            --build-arg BUILD_TIME=$build_time \
            --build-arg NEXT_PUBLIC_APP_NAME=\"\$NEXT_PUBLIC_APP_NAME\" \
            --build-arg AUTH_SECRET=\"\$AUTH_SECRET\" \
            --build-arg AUTH_TRUST_HOST=\"\$AUTH_TRUST_HOST\" \
            --build-arg DATABASE_URL=\"\$DATABASE_URL\" \
            --target builder -t $IMAGE_NAME-builder:$IMAGE_TAG \
            -f deploy/Dockerfile .

        sudo docker build \
            --build-arg GIT_SHA=$git_sha \
            --build-arg BUILD_TIME=$build_time \
            --build-arg NEXT_PUBLIC_APP_NAME=\"\$NEXT_PUBLIC_APP_NAME\" \
            --build-arg AUTH_SECRET=\"\$AUTH_SECRET\" \
            --build-arg AUTH_TRUST_HOST=\"\$AUTH_TRUST_HOST\" \
            --build-arg DATABASE_URL=\"\$DATABASE_URL\" \
            -t $IMAGE_NAME:$IMAGE_TAG -t $IMAGE_NAME:latest \
            -f deploy/Dockerfile .

        rm -rf \$BUILD_DIR /tmp/igotfund-stg-src.tar.gz /tmp/igotfund-stg-env.build
        echo '[INFO] Build done: $IMAGE_NAME:$IMAGE_TAG'
    "
    log_info "Image built: $IMAGE_NAME:$IMAGE_TAG"
}

#===============================================================================
push_schema() {
    log_step "3/5" "Pushing Prisma schema to shared-postgres..."
    gssh "$STG_SERVER" --command="
        sudo docker run --rm --network shared-network \
            --env-file $REMOTE_PATH/.env.production \
            $IMAGE_NAME-builder:$IMAGE_TAG \
            sh -c 'cd /app && pnpm exec prisma db push --skip-generate --accept-data-loss'
    "
    log_info "Schema pushed"
}

run_seed() {
    log_step "SEED" "Seeding database..."
    gssh "$STG_SERVER" --command="
        sudo docker run --rm --network shared-network \
            --env-file $REMOTE_PATH/.env.production \
            $IMAGE_NAME-builder:$IMAGE_TAG \
            sh -c 'cd /app && pnpm exec tsx prisma/seed.ts'
    "
    log_info "Seed done"
}

#===============================================================================
deploy_container() {
    log_step "4/5" "Deploying container..."
    gscp "$SCRIPT_DIR/docker-compose.yml" "$STG_SERVER:/tmp/igotfund-compose.yml"

    gssh "$STG_SERVER" --command="
        set -e
        sudo mkdir -p $REMOTE_PATH
        sudo cp /tmp/igotfund-compose.yml $REMOTE_PATH/docker-compose.yml
        rm -f /tmp/igotfund-compose.yml
        cd $REMOTE_PATH

        echo '[INFO] Recreating igotfund-stg ($IMAGE_NAME:$IMAGE_TAG)...'
        sudo env IMAGE_TAG=$IMAGE_TAG docker-compose up -d --force-recreate igotfund-stg

        echo '[INFO] Health check...'
        HEALTHY=false
        for i in \$(seq 1 30); do
            RESP=\$(curl -sf http://127.0.0.1:$APP_PORT/api/health 2>/dev/null || echo '')
            if echo \"\$RESP\" | grep -q '\"status\"'; then
                echo \"[INFO] Health OK (attempt \$i): \$RESP\"; HEALTHY=true; break
            fi
            sleep 3
        done
        if [ \"\$HEALTHY\" != true ]; then
            echo '[ERROR] Health check failed'; sudo docker logs igotfund-stg --tail 40; exit 1
        fi

        echo 'server 127.0.0.1:$APP_PORT;' | sudo tee /opt/docker/shared/nginx/conf.d/upstreams/igotfund-active.conf >/dev/null
        sudo docker exec shared-nginx nginx -t && sudo docker exec shared-nginx nginx -s reload || true

        echo '[INFO] Cleaning old images...'
        sudo docker rmi $IMAGE_NAME-builder:$IMAGE_TAG 2>/dev/null || true
        sudo docker images --format '{{.Repository}}:{{.Tag}} {{.CreatedAt}}' | \
            grep '^igotfund:' | grep -v latest | sort -k2 -r | tail -n +4 | \
            awk '{print \$1}' | xargs -r sudo docker rmi 2>/dev/null || true
    "
    log_info "Container deployed"
}

#===============================================================================
show_help() {
    cat <<'HELP'
Usage: ./deploy/deploy-stg.sh [OPTIONS]

igotfund-ai-solo Staging Deployment (stage-server-01)

Options:
  --skip-build   Reuse latest image on stage server
  --skip-push    Skip `prisma db push`
  --seed         Run DB seed after schema push
  --help, -h     Show this help
HELP
}

#===============================================================================
main() {
    echo ""
    echo "==========================================="
    echo "  igotfund Staging Deploy (stage-server-01)"
    echo "==========================================="

    check_prerequisites

    if [ "$SKIP_BUILD" = true ]; then
        IMAGE_TAG=$(gssh "$STG_SERVER" --command="sudo docker images igotfund --format '{{.Tag}}' | grep -v latest | head -1" 2>/dev/null)
        [ -z "$IMAGE_TAG" ] && { log_error "No existing image. Cannot skip build."; exit 1; }
        log_info "Using existing image: $IMAGE_NAME:$IMAGE_TAG"
    else
        build_on_stage
    fi

    if [ "$SKIP_PUSH" = true ]; then
        log_warn "Skipping schema push (--skip-push)"
    else
        push_schema
    fi
    [ "$RUN_SEED" = true ] && run_seed

    deploy_container

    log_step "5/5" "Done!"
    log_info "URL:    https://igf.atreez.cc"
    log_info "Health: https://igf.atreez.cc/api/health"
}

SKIP_BUILD=false
SKIP_PUSH=false
RUN_SEED=false
ACTION="deploy"
IMAGE_TAG=""

for arg in "$@"; do
    case $arg in
        --skip-build) SKIP_BUILD=true ;;
        --skip-push)  SKIP_PUSH=true ;;
        --seed)       RUN_SEED=true ;;
        --account=*)  GCP_ACCOUNT="${arg#--account=}" ;;
        --help|-h)    ACTION="help" ;;
    esac
done

case "$ACTION" in
    help)   show_help ;;
    deploy) main ;;
esac

#!/bin/bash
# New, dedicated Ubuntu 24.04 host. Run only after testing a second admin session.
set -euo pipefail
export LC_ALL=C
. /etc/os-release
[[ $ID = ubuntu && $VERSION_ID = 24.04 && $(uname -m) = x86_64 ]]
if [[ ${1:-} = inspect ]]; then
  echo "$PRETTY_NAME"
  lscpu | grep -E '^CPU\(s\):|^Model name:|^Architecture:|^Hypervisor vendor:'
  grep -m1 '^flags' /proc/cpuinfo | grep -Eo 'avx2|avx512f|avx_vnni|fma' | sort -u
  free -m
  df -h /
  ip -br link | awk '{print $1, $2}'
  ip route show default | awk '{print $1, $4, $5}'
  ss -H -ltn | awk '{print $4}' | sed -E 's/^.*:/TCP /' | sort -u
  python3 -c 'import time,zlib; data=bytes(1024*1024); t=time.monotonic(); [zlib.compress(data,1) for i in range(128)]; print("single-thread zlib MiB/s",round(128/(time.monotonic()-t),1))'
  exit
fi
if grep -qi microsoft /proc/sys/kernel/osrelease; then echo "Refusing host changes in WSL"; exit 1; fi
[[ $EUID = 0 && -n ${SUDO_USER:-} && $SUDO_USER != root && $SUDO_USER != nobody ]]
case "${1:-}" in
  install)
    export DEBIAN_FRONTEND=noninteractive
    apt-get update
    apt-get -y upgrade
    apt-get install -y ca-certificates curl git python3 openssl ufw fail2ban unattended-upgrades
    install -m 0755 -d /etc/apt/keyrings
    curl -qfsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod 0644 /etc/apt/keyrings/docker.asc
    cat >/etc/apt/sources.list.d/docker.sources <<'EOF'
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: amd64
Signed-By: /etc/apt/keyrings/docker.asc
EOF
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable --now docker
    docker compose version
    ;;
  harden)
    [[ ${2:-} = verified-admin-session && -s $(getent passwd "$SUDO_USER" | cut -d: -f6)/.ssh/authorized_keys ]]
    [[ $(sshd -T | awk '$1=="port"{print $2}') = 22 ]]
    grep -qx 'IPV6=yes' /etc/default/ufw
    ufw limit 22/tcp
    ufw default deny incoming
    ufw --force enable
    ufw status verbose
    install -d /etc/systemd/journald.conf.d
    printf '[Journal]\nSystemMaxUse=200M\nRuntimeMaxUse=64M\nMaxRetentionSec=14day\n' > /etc/systemd/journald.conf.d/60-bounds.conf
    systemctl restart systemd-journald
    printf '[sshd]\nenabled = true\nbackend = systemd\nmaxretry = 5\nfindtime = 10m\nbantime = 15m\n' > /etc/fail2ban/jail.d/ssh.local
    fail2ban-client -t
    systemctl enable fail2ban
    systemctl restart fail2ban
    file=/etc/ssh/sshd_config.d/00-pilot.conf
    test ! -e "$file"
    trap 'unlink "$file"' ERR
    cat >"$file" <<'EOF'
PermitRootLogin no
PubkeyAuthentication yes
AuthenticationMethods publickey
PasswordAuthentication no
KbdInteractiveAuthentication no
AllowAgentForwarding no
AllowTcpForwarding local
GatewayPorts no
X11Forwarding no
MaxAuthTries 4
EOF
    sshd -t
    effective=$(sshd -T)
    for setting in 'permitrootlogin no' 'passwordauthentication no' 'pubkeyauthentication yes' 'authenticationmethods publickey'; do
      grep -qx "$setting" <<<"$effective"
    done
    systemctl reload ssh.service
    trap - ERR
    ;;
  *) exit 2 ;;
esac

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'FINANCE_MANAGER', 'SUPPORT_AGENT'];

export function getRoleTargetUrl(role) {
  const normalized = String(role || '').toUpperCase();
  const isDockerWeb = typeof window !== 'undefined' && window.location.port === '8080';

  if (STAFF_ROLES.includes(normalized)) {
    return isDockerWeb ? 'http://localhost:8081' : 'http://localhost:5174';
  }
  if (normalized === 'EMPLOYEE') {
    return isDockerWeb ? 'http://localhost:8082' : 'http://localhost:5175';
  }
  return null;
}

export function redirectToRoleInterface({ token, user }) {
  const targetUrl = getRoleTargetUrl(user?.role);
  if (!targetUrl || typeof window === 'undefined') return false;
  const payload = encodeURIComponent(JSON.stringify({ token, user }));
  window.location.href = `${targetUrl}/#sso=${payload}`;
  return true;
}

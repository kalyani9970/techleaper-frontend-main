/**
 * Route Configuration & Template for Feature Module: Authentication
 */
export const authRoute = {
  path: '/login',
  protected: false,
  layout: (content) => `
    <div class="container-fluid vh-100 d-flex justify-content-center align-items-center bg-dark text-light">
      <div class="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4 px-2">
        <div class="card bg-dark text-light border-secondary shadow-lg fade-in">
          <div class="card-body p-4 p-md-5">
            ${content}
          </div>
        </div>
      </div>
    </div>
  `,
  view: () => `
    <div class="text-center mb-4">
      <div class="d-inline-flex align-items-center justify-content-center bg-primary bg-gradient text-white rounded-3 p-3 mb-3" style="width: 60px; height: 60px;">
        <i class="fs-3 fw-bold text-white">B</i>
      </div>
      <h3 class="fw-bold font-heading text-info">B-ERP Enterprise</h3>
      <p class="text-muted small">Please sign in to access control clusters.</p>
    </div>

    <form id="login-form">
      <div class="mb-3">
        <label class="form-label text-muted small">Access Username</label>
        <div class="input-group">
          <input type="text" id="username" class="form-control bg-transparent text-light border-secondary" placeholder="admin" value="admin" required autocomplete="username">
        </div>
      </div>
      <div class="mb-4">
        <label class="form-label text-muted small">Secure Password</label>
        <div class="input-group">
          <input type="password" id="password" class="form-control bg-transparent text-light border-secondary" placeholder="password" value="password" required autocomplete="current-password">
        </div>
      </div>
      <div class="d-grid mt-4">
        <button class="btn btn-info btn-lg text-white font-heading" type="submit">
          Sign In
        </button>
      </div>
    </form>
  `,
  initEvents: () => {
    const form = document.getElementById('login-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('username')?.value || '';

      const { authService } = await import('@core/services/authService');
      const { router } = await import('@core/router/router');
      const { toast } = await import('@shared/components/toast/toast');

      try {
        if (import.meta.env.PROD) {
  toast.show('Auth Error', 'Authentication service not configured.', 'error');
  return;
}
await authService.login(username, 'session-mock-secret', async () => {
  return {
    token: 'mock-jwt-token-key-2026',
    user: { username, role: 'admin' },
  };
});

        toast.show('Auth Success', `Authorized. Redirecting session '${username}'.`, 'success');

        // Allow micro-animations to run before router navigates
        setTimeout(() => {
          router.navigate('/dashboard');
        }, 800);
      } catch (err) {
        toast.show('Auth Error', 'Authentication request was rejected.', 'error');
      }
    });
  },
};

export default authRoute;

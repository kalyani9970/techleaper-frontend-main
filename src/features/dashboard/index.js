import { MainLayout, initLayoutEvents } from '@shared/layouts/MainLayout';

/**
 * Route Configuration & Template for Feature Module: Dashboard / Home Page
 */
export const dashboardRoute = {
  path: '/dashboard',
  protected: true,
  layout: MainLayout,
  view: () => `
    <div class="row g-4 fade-in">
      <!-- Title and Date Picker Action bar -->
      <div class="col-12 d-flex justify-content-between align-items-center flex-wrap gap-3 mb-2">
        <div>
          <h1 class="h2 fw-bold text-dark mb-1">Executive Overview</h1>
          <p class="text-muted small mb-0">Real-time operational metrics for Q3 Fiscal Year</p>
        </div>
        <div class="d-flex align-items-center gap-2">
          <div class="bg-white border rounded-3 px-3 py-2 d-flex align-items-center gap-2 text-secondary small fw-medium" id="datepicker-trigger" style="cursor: pointer;">
            <i class="bi bi-calendar3 text-primary"></i>
            <span>Aug 01 - Aug 31, 2024</span>
          </div>
          <button class="btn btn-primary d-flex align-items-center gap-2 px-3 py-2 fw-medium shadow-sm" id="export-report-btn">
            <i class="bi bi-download"></i>
            <span>Export Report</span>
          </button>
        </div>
      </div>

      <!-- Metric 1: Total Revenue -->
      <div class="col-12 col-sm-6 col-xxl-3">
        <div class="card shadow-sm h-100 p-4 border">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <span class="text-uppercase text-muted small fw-bold" style="font-size: 0.75rem; letter-spacing: 0.05em;">Total Revenue</span>
              <h3 class="display-7 fw-bold text-dark mt-2 mb-1" id="metric-revenue">$1,284,500</h3>
              <span class="text-success small fw-semibold">
                <span class="fw-bold">+12.4%</span> <span class="text-muted fw-normal">vs last month</span>
              </span>
            </div>
            <div class="bg-primary bg-opacity-10 text-primary rounded p-3 d-flex align-items-center justify-content-center" style="width: 48px; height: 48px;">
              <i class="bi bi-wallet2" style="font-size: 1.3rem;"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Metric 2: Active Employees -->
      <div class="col-12 col-sm-6 col-xxl-3">
        <div class="card shadow-sm h-100 p-4 border">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <span class="text-uppercase text-muted small fw-bold" style="font-size: 0.75rem; letter-spacing: 0.05em;">Active Employees</span>
              <h3 class="display-7 fw-bold text-dark mt-2 mb-1">412</h3>
              <span class="text-success small fw-semibold">
                <span class="fw-bold">+2</span> <span class="text-muted fw-normal">new hires this week</span>
              </span>
            </div>
            <div class="bg-success-subtle text-success rounded p-3 d-flex align-items-center justify-content-center" style="width: 48px; height: 48px;">
              <i class="bi bi-people" style="font-size: 1.3rem;"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Metric 3: Pending Tasks -->
      <div class="col-12 col-sm-6 col-xxl-3">
        <div class="card shadow-sm h-100 p-4 border">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <span class="text-uppercase text-muted small fw-bold" style="font-size: 0.75rem; letter-spacing: 0.05em;">Pending Tasks</span>
              <h3 class="display-7 fw-bold text-dark mt-2 mb-1">24</h3>
              <span class="text-danger small fw-semibold">
                <span class="fw-bold">+5</span> <span class="text-muted fw-normal">high priority</span>
              </span>
            </div>
            <div class="bg-danger-subtle text-danger rounded p-3 d-flex align-items-center justify-content-center" style="width: 48px; height: 48px;">
              <i class="bi bi-exclamation-octagon" style="font-size: 1.3rem;"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Metric 4: New Leads -->
      <div class="col-12 col-sm-6 col-xxl-3">
        <div class="card shadow-sm h-100 p-4 border">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <span class="text-uppercase text-muted small fw-bold" style="font-size: 0.75rem; letter-spacing: 0.05em;">New Leads</span>
              <h3 class="display-7 fw-bold text-dark mt-2 mb-1">89</h3>
              <span class="text-success small fw-semibold">
                <span class="fw-bold">+18.2%</span> <span class="text-muted fw-normal">conversion rate up</span>
              </span>
            </div>
            <div class="bg-secondary-subtle text-secondary rounded p-3 d-flex align-items-center justify-content-center" style="width: 48px; height: 48px;">
              <i class="bi bi-person-add" style="font-size: 1.3rem;"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly Performance Chart -->
      <div class="col-12 col-xl-8">
        <div class="card shadow-sm h-100 p-4 border">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h5 class="fw-bold text-dark mb-0">Monthly Performance</h5>
            </div>
            <div class="bg-light p-1 rounded d-flex gap-1" style="font-size: 0.8rem;">
              <button class="btn btn-sm btn-light border fw-semibold px-3 py-1" id="chart-tab-revenue" style="font-size: 0.75rem;">Revenue</button>
              <button class="btn btn-sm text-secondary fw-semibold px-3 py-1" id="chart-tab-expenses" style="font-size: 0.75rem; background: none; border: none;">Expenses</button>
            </div>
          </div>
          
          <!-- Custom Premium Wave Chart using CSS/SVG lines -->
          <div class="position-relative d-flex flex-column justify-content-between" style="height: 240px; margin-top: 1rem;">
            <svg viewBox="0 0 600 180" class="w-100 h-100" style="overflow: visible;" id="performance-chart-svg">
              <!-- Chart Grid Lines -->
              <line x1="0" y1="0" x2="600" y2="0" stroke="#f1f5f9" stroke-width="1.5" stroke-dasharray="4" />
              <line x1="0" y1="45" x2="600" y2="45" stroke="#f1f5f9" stroke-width="1.5" stroke-dasharray="4" />
              <line x1="0" y1="90" x2="600" y2="90" stroke="#f1f5f9" stroke-width="1.5" stroke-dasharray="4" />
              <line x1="0" y1="135" x2="600" y2="135" stroke="#f1f5f9" stroke-width="1.5" stroke-dasharray="4" />
              
              <!-- Gradient area under curve -->
              <defs>
                <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#2563eb" stop-opacity="0.2"/>
                  <stop offset="100%" stop-color="#2563eb" stop-opacity="0.0"/>
                </linearGradient>
              </defs>
              
              <!-- Paths -->
              <path id="chart-path-fill" d="M 0 140 C 50 120, 100 130, 150 100 C 200 70, 250 90, 300 120 C 350 150, 400 135, 450 80 C 500 30, 550 60, 600 90 L 600 180 L 0 180 Z" fill="url(#chart-gradient)" />
              <path id="chart-path-line" d="M 0 140 C 50 120, 100 130, 150 100 C 200 70, 250 90, 300 120 C 350 150, 400 135, 450 80 C 500 30, 550 60, 600 90" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" />
              
              <!-- Data dots -->
              <g id="chart-dots">
                <circle cx="150" cy="100" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
                <circle cx="300" cy="120" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
                <circle cx="450" cy="80" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
                <circle cx="600" cy="90" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
              </g>
            </svg>
            
            <div class="d-flex justify-content-between text-muted small fw-medium mt-2 px-1">
              <span>MAR</span>
              <span>APR</span>
              <span>MAY</span>
              <span>JUN</span>
              <span>JUL</span>
              <span>AUG</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Lead Sources Progress bar card -->
      <div class="col-12 col-xl-4">
        <div class="card shadow-sm h-100 p-4 border d-flex flex-column justify-content-between">
          <div>
            <h5 class="fw-bold text-dark mb-4">Lead Sources</h5>
            
            <!-- Source 1 -->
            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="small text-secondary fw-medium">Direct Sales</span>
                <span class="small text-dark fw-bold">45%</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar" role="progressbar" style="width: 45%; background-color: #2563eb;" aria-valuenow="45" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
            
            <!-- Source 2 -->
            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="small text-secondary fw-medium">Email Marketing</span>
                <span class="small text-dark fw-bold">30%</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar" role="progressbar" style="width: 30%; background-color: #198754;" aria-valuenow="30" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
            
            <!-- Source 3 -->
            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="small text-secondary fw-medium">Referrals</span>
                <span class="small text-dark fw-bold">15%</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar" role="progressbar" style="width: 15%; background-color: #6c757d;" aria-valuenow="15" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
            
            <!-- Source 4 -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="small text-secondary fw-medium">Social Media</span>
                <span class="small text-dark fw-bold">10%</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar" role="progressbar" style="width: 10%; background-color: #dc3545;" aria-valuenow="10" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
          </div>
          
          <!-- Pro Tip Alert Panel -->
          <div class="alert alert-info border p-3 rounded-3 mb-0">
            <span class="text-uppercase text-primary small fw-bold d-block mb-1" style="font-size: 0.75rem; letter-spacing: 0.05em;">Pro Tip</span>
            <p class="mb-0 text-secondary" style="font-size: 0.85rem; line-height: 1.4;">
              Lead conversion is 20% higher on Tuesdays. Schedule your campaigns accordingly.
            </p>
          </div>
        </div>
      </div>

      <!-- Recent Activity Table -->
      <div class="col-12">
        <div class="card shadow-sm p-0 border">
          <div class="d-flex justify-content-between align-items-center border-bottom p-4">
            <h5 class="fw-bold text-dark mb-0">Recent Activity</h5>
            <a href="javascript:void(0)" class="text-primary text-decoration-none fw-semibold small" id="view-activities-btn">View All Activities</a>
          </div>
          <div class="table-responsive">
            <table class="table table-striped table-hover mb-0 align-middle">
              <thead>
                <tr>
                  <th class="ps-4">User</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Timestamp</th>
                  <th class="pe-4">Status</th>
                </tr>
              </thead>
              <tbody id="logs-tbody">
                <tr>
                  <td class="ps-4 d-flex align-items-center gap-2">
                    <div class="rounded-circle bg-primary bg-opacity-10 text-primary fw-bold d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-size: 0.85rem;">SH</div>
                    <span class="fw-bold text-dark">Sarah Henderson</span>
                  </td>
                  <td>Invoice Approved</td>
                  <td class="text-mono small">INV-2024-8842</td>
                  <td class="text-muted">2 mins ago</td>
                  <td class="pe-4"><span class="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1">COMPLETED</span></td>
                </tr>
                <tr>
                  <td class="ps-4 d-flex align-items-center gap-2">
                    <div class="rounded-circle bg-primary bg-opacity-10 text-primary fw-bold d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-size: 0.85rem;">JD</div>
                    <span class="fw-bold text-dark">James Dalton</span>
                  </td>
                  <td>Lead Created</td>
                  <td class="text-secondary">Global Tech Corp</td>
                  <td class="text-muted">14 mins ago</td>
                  <td class="pe-4"><span class="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1">NEW</span></td>
                </tr>
                <tr>
                  <td class="ps-4 d-flex align-items-center gap-2">
                    <div class="rounded-circle bg-warning bg-opacity-10 text-warning fw-bold d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-size: 0.85rem;">ER</div>
                    <span class="fw-bold text-dark">Elena Rodriguez</span>
                  </td>
                  <td>System Update</td>
                  <td class="text-secondary">Payroll Module</td>
                  <td class="text-muted">1 hour ago</td>
                  <td class="pe-4"><span class="badge bg-info-subtle text-info border border-info-subtle px-2.5 py-1">INFO</span></td>
                </tr>
                <tr>
                  <td class="ps-4 d-flex align-items-center gap-2">
                    <div class="rounded-circle bg-danger bg-opacity-10 text-danger fw-bold d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-size: 0.85rem;">MS</div>
                    <span class="fw-bold text-dark">Marcus Smith</span>
                  </td>
                  <td>Failed Login</td>
                  <td class="text-secondary">Admin Console</td>
                  <td class="text-muted">3 hours ago</td>
                  <td class="pe-4"><span class="badge bg-warning-subtle text-warning border border-warning-subtle px-2.5 py-1">WARNING</span></td>
                </tr>
                <tr>
                  <td class="ps-4 d-flex align-items-center gap-2">
                    <div class="rounded-circle bg-success bg-opacity-10 text-success fw-bold d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-size: 0.85rem;">AW</div>
                    <span class="fw-bold text-dark">Anna Wright</span>
                  </td>
                  <td>Role Assigned</td>
                  <td class="text-secondary">Junior Developer</td>
                  <td class="text-muted">5 hours ago</td>
                  <td class="pe-4"><span class="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1">COMPLETED</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="col-12 mt-4 pt-3 border-top border-light d-flex justify-content-between align-items-center flex-wrap gap-2 text-muted small">
        <div class="d-flex align-items-center gap-1.5">
          <i class="bi bi-shield-check text-success"></i>
          <span>All systems operational. Last sync: 2 minutes ago.</span>
        </div>
        <div class="d-flex gap-3">
          <a href="javascript:void(0)" class="text-muted text-decoration-none hover-primary" id="footer-doc-btn">Documentation</a>
          <a href="javascript:void(0)" class="text-muted text-decoration-none hover-primary" id="footer-privacy-btn">Privacy Policy</a>
          <a href="javascript:void(0)" class="text-muted text-decoration-none hover-primary" id="footer-terms-btn">Terms of Service</a>
        </div>
      </div>
    </div>
  `,
  initEvents: () => {
    // 1. Initialize Layout triggers (mobile toggles, active routing, logout bindings, Profile Toasts)
    initLayoutEvents();

    // 2. Export Report Actions
    document.getElementById('export-report-btn')?.addEventListener('click', async () => {
      const { toast } = await import('@shared/components/toast/toast');
      toast.show(
        'Report Export',
        'Generating executive Excel spreadsheet compile. Download will begin.',
        'success'
      );
    });

    // 3. Datepicker click triggers
    document.getElementById('datepicker-trigger')?.addEventListener('click', async () => {
      const { toast } = await import('@shared/components/toast/toast');
      toast.show('Date Scope Selector', 'Calendar system modules are synced successfully.', 'info');
    });

    // 4. Monthly Performance Chart Toggle (Revenue vs Expenses simulation)
    const revBtn = document.getElementById('chart-tab-revenue');
    const expBtn = document.getElementById('chart-tab-expenses');

    const fillPath = document.getElementById('chart-path-fill');
    const linePath = document.getElementById('chart-path-line');
    const chartDots = document.getElementById('chart-dots');

    const triggerChartToggle = async (tab) => {
      const { toast } = await import('@shared/components/toast/toast');

      if (tab === 'revenue') {
        revBtn.className = 'btn btn-sm btn-light border fw-semibold px-3 py-1';
        expBtn.className = 'btn btn-sm text-secondary fw-semibold px-3 py-1';

        // Soft wave path animation triggers (Revenue data representation)
        fillPath?.setAttribute(
          'd',
          'M 0 140 C 50 120, 100 130, 150 100 C 200 70, 250 90, 300 120 C 350 150, 400 135, 450 80 C 500 30, 550 60, 600 90 L 600 180 L 0 180 Z'
        );
        linePath?.setAttribute(
          'd',
          'M 0 140 C 50 120, 100 130, 150 100 C 200 70, 250 90, 300 120 C 350 150, 400 135, 450 80 C 500 30, 550 60, 600 90'
        );

        if (chartDots) {
          chartDots.innerHTML = `
            <circle cx="150" cy="100" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="300" cy="120" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="450" cy="80" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="600" cy="90" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
          `;
        }

        toast.show('Performance View', 'Displaying cumulative Q3 Revenue streams.', 'success');
      } else {
        expBtn.className = 'btn btn-sm btn-light border fw-semibold px-3 py-1';
        revBtn.className = 'btn btn-sm text-secondary fw-semibold px-3 py-1';

        // Alternative path animation triggers (Expenses data representation)
        fillPath?.setAttribute(
          'd',
          'M 0 100 C 50 130, 100 90, 150 110 C 200 140, 250 110, 300 80 C 350 50, 400 90, 450 120 C 500 150, 550 130, 600 110 L 600 180 L 0 180 Z'
        );
        linePath?.setAttribute(
          'd',
          'M 0 100 C 50 130, 100 90, 150 110 C 200 140, 250 110, 300 80 C 350 50, 400 90, 450 120 C 500 150, 550 130, 600 110'
        );

        if (chartDots) {
          chartDots.innerHTML = `
            <circle cx="150" cy="110" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="300" cy="80" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="450" cy="120" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
            <circle cx="600" cy="110" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
          `;
        }

        toast.show('Performance View', 'Displaying operational expenses allocations.', 'info');
      }
    };

    revBtn?.addEventListener('click', () => triggerChartToggle('revenue'));
    expBtn?.addEventListener('click', () => triggerChartToggle('expenses'));

    // 5. General interactive dashboard items feedback
    const registerClickToast = (elementId, title, message, type = 'info') => {
      document.getElementById(elementId)?.addEventListener('click', async (e) => {
        e.preventDefault();
        const { toast } = await import('@shared/components/toast/toast');
        toast.show(title, message, type);
      });
    };

    registerClickToast(
      'view-activities-btn',
      'Audit Logs Access',
      'Accessing master audit trails, pulling logs indices.',
      'info'
    );
    registerClickToast(
      'footer-doc-btn',
      'System Documentation',
      'Opening cluster operator manuals.',
      'info'
    );
    registerClickToast(
      'footer-privacy-btn',
      'Privacy Advisory',
      'Accessing regulatory compliance policies.',
      'info'
    );
    registerClickToast(
      'footer-terms-btn',
      'Terms of Service',
      'Opening legal operations parameters.',
      'info'
    );
  },
};

export default dashboardRoute;

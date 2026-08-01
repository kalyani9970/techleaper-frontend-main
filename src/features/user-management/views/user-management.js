import { logger } from '@core/services/loggingService';
import { userService } from '../services/userService';

/**
 * Controller/Presenter for User Management View
 * Orchestrates event listeners, dynamic DOM rendering, search filters, and modal CRUD operations.
 */
export function initUserManagementEvents() {
  logger.info('UserManagement', 'Initializing event listeners and reactive table controllers.');

  const tableBody = document.getElementById('users-table-body');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search-users-input');
  const roleSelect = document.getElementById('filter-role-select');
  const statusSelect = document.getElementById('filter-status-select');
  const resetBtn = document.getElementById('reset-filters-btn');
  const addUserBtn = document.getElementById('add-user-btn');

  // Form elements
  const userForm = document.getElementById('user-form');
  const modalEl = document.getElementById('userModal');
  const modalTitle = document.getElementById('userModalLabel');
  const modalUserIdInput = document.getElementById('modal-user-id');
  const modalUsernameInput = document.getElementById('modal-username');
  const modalRoleSelect = document.getElementById('modal-role');
  const modalScopeSelect = document.getElementById('modal-scope');
  const modalStatusSelect = document.getElementById('modal-status');

  let bsModalInstance = null;
  if (modalEl && window.bootstrap?.Modal) {
    bsModalInstance = new window.bootstrap.Modal(modalEl);
  }

  // 1. Session Logout Binding
  document.getElementById('logout-btn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    const { authService } = await import('@core/services/authService');
    authService.logout();
  });

  // 2. Load Active User Info dynamically for Topbar Display
  import('@core/state/globalStore').then(({ globalStore }) => {
    const user = globalStore.getState().user;
    const userDisplay = document.getElementById('user-display-name');
    if (userDisplay && user) {
      userDisplay.textContent = user.username;
    }
  });

  /**
   * Main Render Loop - populates table rows based on active search & filters
   */
  function renderUserTable() {
    const query = searchInput?.value.toLowerCase().trim() || '';
    const selectedRole = roleSelect?.value || 'ALL';
    const selectedStatus = statusSelect?.value || 'ALL';

    const allUsers = userService.getUsers();

    // Perform Filter Pipeline
    const filteredUsers = allUsers.filter((user) => {
      const matchesSearch = user.username.toLowerCase().includes(query);
      const matchesRole = selectedRole === 'ALL' || user.role === selectedRole;
      const matchesStatus = selectedStatus === 'ALL' || user.status === selectedStatus;
      return matchesSearch && matchesRole && matchesStatus;
    });

    if (!tableBody) return;

// Warning banner — safely inserted into document body, not dependent on table structure
let existingBanner = document.getElementById('berp-local-warning');
if (!existingBanner) {
  const warningBanner = document.createElement('div');
  warningBanner.id = 'berp-local-warning';
  warningBanner.className = 'alert alert-warning py-2 mb-3';
  warningBanner.style.cssText = 'font-size:12px;margin:12px 0;';
  warningBanner.innerHTML = '<i class="bi bi-exclamation-triangle-fill me-1"></i><strong>Note:</strong> Users here are local records only and are <strong>not saved to the backend</strong>. File sharing requires a real backend user account with a numeric database ID.';
  tableBody.parentElement?.insertAdjacentElement('beforebegin', warningBanner);
}

if (filteredUsers.length === 0) {
      tableBody.innerHTML = '';
      emptyState?.classList.remove('d-none');
      return;
    }

    emptyState?.classList.add('d-none');

    tableBody.innerHTML = filteredUsers
      .map((user) => {
        // Status Badge Styling
        let statusBadgeClass = 'bg-warning-subtle text-warning border border-warning-subtle';
        if (user.status === 'Active') {
          statusBadgeClass = 'bg-success-subtle text-success border border-success-subtle';
        } else if (user.status === 'Suspended') {
          statusBadgeClass = 'bg-danger-subtle text-danger border border-danger-subtle';
        }

        // Role Badge Styling
        let roleBadgeClass = 'bg-secondary';
        if (user.role === 'Administrator') {
          roleBadgeClass = 'bg-primary';
        } else if (user.role === 'Manager') {
          roleBadgeClass = 'bg-info text-dark';
        } else if (user.role === 'Auditor') {
          roleBadgeClass = 'bg-warning text-dark';
        }

        // Avatar Generator (Get initials)
        const initials = user.username.substring(0, 2).toUpperCase();

        return `
          <tr class="fade-in">
            <td class="ps-4 fw-mono text-info small align-middle">${user.uid}</td>
            <td class="fw-bold align-middle">
              <div class="d-flex align-items-center gap-2">
                <div class="rounded-circle d-flex align-items-center justify-content-center bg-secondary bg-opacity-25 text-info fw-bold" style="width: 32px; height: 32px; font-size: 0.85rem;">
                  ${initials}
                </div>
                <span>${user.username}</span>
              </div>
            </td>
            <td class="align-middle"><span class="badge ${roleBadgeClass} px-3 py-1.5">${user.role}</span></td>
            <td class="align-middle"><span class="text-info small fw-semibold">${user.scope}</span></td>
            <td class="align-middle"><span class="badge ${statusBadgeClass} px-3 py-1.5">${user.status}</span></td>
            <td class="pe-4 text-end align-middle">
              <button class="btn btn-sm btn-outline-info px-3 me-2 btn-edit-user" data-uid="${user.uid}">
                <i class="bi bi-pencil-square me-1"></i>Edit
              </button>
              <button class="btn btn-sm btn-outline-danger px-3 btn-delete-user" data-uid="${user.uid}" ${user.uid === 'USR-001' ? 'disabled' : ''}>
                <i class="bi bi-trash-fill me-1"></i>Delete
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // 3. Search and filter keyboard/click listeners
  searchInput?.addEventListener('input', renderUserTable);
  roleSelect?.addEventListener('change', renderUserTable);
  statusSelect?.addEventListener('change', renderUserTable);

  resetBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (roleSelect) roleSelect.value = 'ALL';
    if (statusSelect) statusSelect.value = 'ALL';
    renderUserTable();
  });

  // 4. Modal Open - Add Operator Mode
  addUserBtn?.addEventListener('click', () => {
    if (!bsModalInstance) return;

    // Reset Form Fields
    modalUserIdInput.value = '';
    modalUsernameInput.value = '';
    modalUsernameInput.removeAttribute('readonly');
    modalRoleSelect.value = 'Operator';
    modalScopeSelect.value = 'Read/Write';
    modalStatusSelect.value = 'Pending';

    // Clear custom form validations
    userForm?.classList.remove('was-validated');

    modalTitle.innerHTML = '<i class="bi bi-person-plus-fill me-2"></i>Register New Operator';
    bsModalInstance.show();
  });

  // 5. Event Delegation for Table Row Actions (Edit / Delete)
  tableBody?.addEventListener('click', async (e) => {
    // Edit Action
    const editBtn = e.target.closest('.btn-edit-user');
    if (editBtn) {
      const uid = editBtn.getAttribute('data-uid');
      const operator = userService.getUserById(uid);

      if (operator && bsModalInstance) {
        // Hydrate Form fields
        modalUserIdInput.value = operator.uid;
        modalUsernameInput.value = operator.username;

        // Prevent editing 'admin' username to preserve seed credentials sanity
        if (operator.uid === 'USR-001') {
          modalUsernameInput.setAttribute('readonly', 'true');
        } else {
          modalUsernameInput.removeAttribute('readonly');
        }

        modalRoleSelect.value = operator.role;
        modalScopeSelect.value = operator.scope;
        modalStatusSelect.value = operator.status;

        // Clear custom validations
        userForm?.classList.remove('was-validated');

        modalTitle.innerHTML = `<i class="bi bi-person-gear me-2"></i>Configure Operator Scopes: <span class="text-info">${operator.username}</span>`;
        bsModalInstance.show();
      }
      return;
    }

    // Delete Action
    const deleteBtn = e.target.closest('.btn-delete-user');
    if (deleteBtn) {
      const uid = deleteBtn.getAttribute('data-uid');
      const operator = userService.getUserById(uid);

      if (!operator) return;

      // Prevent Admin Deletion Safeguard
      if (uid === 'USR-001') {
        const { toast } = await import('@shared/components/toast/toast');
        toast.show(
          'System Security Safeguard',
          'The core Administrator credentials profile cannot be deleted.',
          'danger'
        );
        return;
      }

      if (confirm(`Are you sure you want to permanently delete user "${operator.username}"?`)) {
        const success = userService.deleteUser(uid);
        const { toast } = await import('@shared/components/toast/toast');

        if (success) {
          toast.show(
            'Access Control Registry',
            `Operator "${operator.username}" has been successfully decommissioned.`,
            'success'
          );
          renderUserTable();
        } else {
          toast.show(
            'Access Control Registry',
            'Failed to delete the user. Operator record might be locked.',
            'danger'
          );
        }
      }
    }
  });

  // 6. Form Submission (Add vs Edit validation execution)
  userForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = modalUsernameInput?.value.trim() || '';
    const role = modalRoleSelect?.value;
    const scope = modalScopeSelect?.value;
    const status = modalStatusSelect?.value;
    const uid = modalUserIdInput?.value;

    // Check custom validations
    if (!username) {
      userForm.classList.add('was-validated');
      return;
    }

    const { toast } = await import('@shared/components/toast/toast');

    if (uid) {
      // Edit User logic
      const updated = userService.updateUser(uid, { username, role, scope, status });
      if (updated) {
        toast.show(
          'Access Scopes Configuration',
          `Operator settings updated successfully for: ${username}`,
          'success'
        );
      } else {
        toast.show(
          'Access Scopes Configuration',
          'Unable to apply updates. Operator profile not found.',
          'danger'
        );
      }
    } else {
      // Add User logic
      const created = userService.createUser({ username, role, scope, status });
      if (created) {
        toast.show(
          'Operator Registered',
          `Successfully created credentials profile: ${username}`,
          'success'
        );
      } else {
        toast.show(
          'Operator Registration',
          'Failed to register the operator credentials.',
          'danger'
        );
      }
    }

    bsModalInstance?.hide();
    renderUserTable();
  });

  // Initial load invocation
  renderUserTable();
}

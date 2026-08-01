import toastHtml from './toast.html?raw';

/**
 * Single Instance Global Notification Manager
 */
class Toast {
  constructor() {
    this.container = null;
  }

  /**
   * Safe initialization of root-level absolute viewport overlay
   */
  _ensureContainer() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      this.container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      this.container.style.zIndex = '9999';
      document.body.appendChild(this.container);
    }
  }

  /**
   * Append a dynamic alerts message on screen
   * @param {string} title Message title/subheading
   * @param {string} message Primary text message body
   * @param {'success'|'error'|'danger'|'info'|'warning'} type Visual indicator theme
   */
  show(title, message, type = 'info') {
    this._ensureContainer();

    // Map types to Bootstrap contextual themes
    let bgClass = 'bg-primary';
    let textClass = 'text-white';
    let closeButtonClass = 'btn-close-white';

    if (type === 'success') bgClass = 'bg-success';
    if (type === 'error' || type === 'danger') bgClass = 'bg-danger';
    if (type === 'warning') {
      bgClass = 'bg-warning';
      textClass = 'text-dark';
      closeButtonClass = '';
    }

    const toastId = `toast-${Date.now()}`;

    // Perform dynamic template interpolation on the imported HTML string
    const renderedHTML = toastHtml
      .replace('{{toastId}}', toastId)
      .replace('{{bgClass}}', bgClass)
      .replace('{{textClass}}', textClass)
      .replace('{{title}}', title)
      .replace('{{message}}', message)
      .replace('{{closeButtonClass}}', closeButtonClass);

    const tempWrapper = document.createElement('div');
    tempWrapper.innerHTML = renderedHTML.trim();
    const element = tempWrapper.firstChild;

    this.container.appendChild(element);

    // Bind close event manually
    const closeBtn = element.querySelector('[data-bs-dismiss="toast"]');
    closeBtn?.addEventListener('click', () => {
      element.classList.remove('show');
      setTimeout(() => element.remove(), 300);
    });

    // Auto-destruct after 4 seconds
    setTimeout(() => {
      if (element.parentNode) {
        element.classList.remove('show');
        setTimeout(() => element.remove(), 300);
      }
    }, 4000);
  }
}

export const toast = new Toast();
export default toast;

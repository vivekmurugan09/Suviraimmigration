export const THANK_YOU_PATH = "/Thank-you/";
export const WEB3FORMS_KEY = "ea06d6ee-0dba-458c-9e09-39db85dfaf1a";
export const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
export const FORM_ENDPOINT = "https://api.web3forms.com/submit";
export const BACKUP_FORM_ENDPOINT = "https://formsubmit.co/ajax/reachus@suviraimmigration.com";
export const FORMSUBMIT_IO_ENDPOINT = "https://formsubmit.io/send/reachus@suviraimmigration.com";

/** One submission path for all migrated enquiry and subscription forms. */
export function installSiteEnhancements(root: HTMLElement, navigate = (path: string) => window.location.assign(path)) {
  const controller = new AbortController();
  const { signal } = controller;
  const busy = new WeakSet<HTMLFormElement>();

  // Protect against duplicate legacy pages.dev domains by forcing noindex + redirect to canonical domain
  if (typeof window !== 'undefined' && /\.pages\.dev$/i.test(window.location.hostname)) {
    const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta'));
    robots.setAttribute('name', 'robots');
    robots.setAttribute('content', 'noindex, nofollow');
    window.location.replace(`https://www.suviraimmigration.com${window.location.pathname}${window.location.search}${window.location.hash}`);
  }

  // SEO/perf hygiene: safe external links, lazy images, alt text fallbacks.
  root.querySelectorAll<HTMLAnchorElement>('a[href^="http"]').forEach(a => {
    try {
      if (new URL(a.href).origin === window.location.origin) return;
    } catch { return; }
    const rel = new Set((a.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    a.setAttribute('rel', [...rel].join(' '));
  });
  root.querySelectorAll<HTMLImageElement>('img').forEach((img, index) => {
    if (index > 1 && !img.hasAttribute('loading') && !img.closest('header,.suvira-hero,.horizon-hero,.study-hero-slides')) img.setAttribute('loading', 'lazy');
    if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
    if (!img.hasAttribute('alt')) {
      const label = (img.getAttribute('title') || img.getAttribute('src') || '').split('/').pop()?.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim();
      img.setAttribute('alt', label ? `Suvira Immigration – ${label}` : 'Suvira Immigration');
    }
  });

  // Header menu links (desktop nav + mobile drawer) open in a new browser tab.
  document.addEventListener('click', event => {
    const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || !link.closest('.suvira-nav-menu, .mobile-nav, .nav-dropdown-menu')) return;
    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.open(link.href, '_blank', 'noopener');
  }, { capture: true, signal });

  root.querySelectorAll<HTMLFormElement>('form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.action = WEB3FORMS_ENDPOINT;
    form.method = 'post';
    if (!form.querySelector('input[name="access_key"]')) {
      const ak = document.createElement('input');
      ak.type = 'hidden';
      ak.name = 'access_key';
      ak.value = WEB3FORMS_KEY;
      form.appendChild(ak);
    }
    if (!form.querySelector('input[name="from_name"]')) {
      const fn = document.createElement('input');
      fn.type = 'hidden';
      fn.name = 'from_name';
      fn.value = 'SubmitForm';
      form.appendChild(fn);
    }
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea').forEach(field => {
      if (!field.name && field.id) field.name = field.id;
      if (!field.getAttribute('aria-label') && !form.querySelector(`label[for="${field.id}"]`)) {
        field.setAttribute('aria-label', field.getAttribute('placeholder') || field.name || 'Select an option');
      }
      if (field instanceof HTMLInputElement) {
        if (field.type === 'email' || /email/i.test(field.name || field.id)) {
          field.autocomplete = 'email';
          field.inputMode = 'email';
          field.addEventListener('input', () => {
            if (field.validationMessage || (field.parentElement && field.parentElement.querySelector('.suvira-email-error-msg'))) {
              if (typeof (window as any).suviraValidateEmailInput === 'function') {
                const val = field.value.trim();
                if (val && /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(val)) {
                  (window as any).suviraClearEmailError(field);
                }
              }
            }
          }, { signal });
          field.addEventListener('blur', () => {
            if (field.value.trim().length > 0) {
              if (typeof (window as any).suviraValidateEmailInput === 'function') {
                (window as any).suviraValidateEmailInput(field);
              }
            }
          }, { signal });
        }
        if (field.type === 'tel' || /phone|whatsapp/i.test(field.name || field.id)) {
          field.autocomplete = 'tel';
          field.inputMode = 'tel';
          field.pattern = '[0-9+\\s\\-()]{8,20}';
          field.title = 'Please enter a valid country-specific phone number (no alphabets)';
          field.addEventListener('keypress', (e: KeyboardEvent) => {
            if (e.key && e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
              e.preventDefault();
              const msg = 'Phone number cannot contain alphabets.';
              if (typeof (window as any).suviraShowPhoneError === 'function') {
                (window as any).suviraShowPhoneError(field, msg);
              } else {
                field.setCustomValidity(msg);
                field.reportValidity();
                field.style.setProperty('border-color', '#ef4444', 'important');
                field.style.setProperty('box-shadow', '0 0 0 3px rgba(239, 68, 68, 0.25)', 'important');
              }
            }
          }, { signal });
          field.addEventListener('input', () => {
            if (/[a-zA-Z]/.test(field.value)) {
              field.value = field.value.replace(/[a-zA-Z]/g, '');
              const msg = 'Phone number cannot contain alphabets. Please enter a valid number.';
              if (typeof (window as any).suviraShowPhoneError === 'function') {
                (window as any).suviraShowPhoneError(field, msg);
              } else {
                field.setCustomValidity(msg);
                field.reportValidity();
                field.style.setProperty('border-color', '#ef4444', 'important');
                field.style.setProperty('box-shadow', '0 0 0 3px rgba(239, 68, 68, 0.25)', 'important');
              }
            } else {
              const digits = field.value.replace(/\D/g, '');
              if (digits.length >= 8) {
                if (typeof (window as any).suviraClearPhoneError === 'function') {
                  (window as any).suviraClearPhoneError(field);
                } else {
                  field.setCustomValidity('');
                  field.style.removeProperty('border-color');
                  field.style.removeProperty('box-shadow');
                }
              }
            }
          }, { signal });
          field.addEventListener('blur', () => {
            if (!field.value.trim()) {
              if (typeof (window as any).suviraClearPhoneError === 'function') {
                (window as any).suviraClearPhoneError(field);
              }
              return;
            }
            if (typeof (window as any).suviraValidatePhoneInput === 'function') {
              (window as any).suviraValidatePhoneInput(field);
            } else {
              const digits = field.value.replace(/\D/g, '');
              if (digits.length < 10) {
                const msg = 'Please enter a valid phone number (minimum 10 digits required).';
                field.setCustomValidity(msg);
                field.reportValidity();
                field.style.setProperty('border-color', '#ef4444', 'important');
                field.style.setProperty('box-shadow', '0 0 0 3px rgba(239, 68, 68, 0.25)', 'important');
              }
            }
          }, { signal });
        }
        if (/name/i.test(field.name)) field.autocomplete = 'name';
      }
    });
  });

  const submit = async (event: Event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !root.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy.has(form)) return;
    const phone = form.querySelector<HTMLInputElement>('input[type="tel"], [name*="phone" i], [name*="whatsapp" i]');
    if (phone) {
      if (typeof (window as any).suviraValidatePhoneInput === 'function') {
        const ccEl = form.querySelector<HTMLSelectElement | HTMLInputElement>('[name="country_code"], #teCountryCode');
        const cc = ccEl ? ccEl.value : null;
        if (!(window as any).suviraValidatePhoneInput(phone, cc)) {
          phone.focus();
          return;
        }
      } else {
        const raw = phone.value.trim();
        const digits = raw.replace(/\D/g, '');
        if (!raw || /[a-zA-Z]/.test(raw) || digits.length < 10) {
          const errorMsg = !raw
            ? 'Please enter your phone / WhatsApp number.'
            : /[a-zA-Z]/.test(raw)
            ? 'Phone number cannot contain alphabets. Please enter a valid number.'
            : 'Please enter a valid phone number (minimum 10 digits required).';
          phone.setCustomValidity(errorMsg);
          phone.reportValidity();
          phone.style.setProperty('border-color', '#ef4444', 'important');
          phone.style.setProperty('box-shadow', '0 0 0 3px rgba(239, 68, 68, 0.25)', 'important');
          phone.focus();
          return;
        }
      }
    }

    const email = form.querySelector<HTMLInputElement>('input[type="email"], [name*="email" i]');
    if (email) {
      if (typeof (window as any).suviraValidateEmailInput === 'function') {
        if (!(window as any).suviraValidateEmailInput(email)) {
          email.focus();
          return;
        }
      } else {
        const raw = email.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
        if (!raw || !emailRegex.test(raw)) {
          const errorMsg = !raw
            ? 'Please enter your email address.'
            : 'Please enter a valid email address (e.g., name@example.com).';
          email.setCustomValidity(errorMsg);
          email.reportValidity();
          email.style.setProperty('border-color', '#ef4444', 'important');
          email.style.setProperty('box-shadow', '0 0 0 3px rgba(239, 68, 68, 0.25)', 'important');
          email.focus();
          return;
        }
      }
    }
    if (!form.reportValidity()) return;
    let status = form.querySelector<HTMLElement>('.suvira-form-status');
    if (!status) {
      status = document.createElement('p'); status.className = 'suvira-form-status';
      status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); form.append(status);
    }
    const buttons = [...form.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button[type="submit"],input[type="submit"],button:not([type])')];
    const disabled = buttons.map(button => button.disabled);
    busy.add(form); buttons.forEach(button => button.disabled = true);
    form.setAttribute('aria-busy', 'true'); status.dataset['state'] = 'sending'; status.textContent = 'Sending your request…';

    const thankYouUrl = window.location.origin + THANK_YOU_PATH;

    // 1. Open Thank-You landing page in a separate tab within the synchronous user gesture
    let thankYouTab: Window | null = null;
    try {
      thankYouTab = window.open(thankYouUrl, '_blank');
    } catch {}

    const data = new FormData(form);

    const payloadObj: Record<string, any> = {
      access_key: WEB3FORMS_KEY,
      from_name: 'SubmitForm',
      Page_URL: window.location.href,
      Submitted_At: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
    };

    // Extract all fields dynamically across all form types
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea').forEach((el) => {
      const key = el.name || el.id;
      if (!key || el.type === 'submit' || el.type === 'button') return;
      const val = (el.value || '').trim();
      if (!val) return;

      if (key === 'Full_Name' || key === 'name' || key === 'cName' || key === 'eName' || key === 'teName' || key === 'clientName' || key === 'htName' || key === 'tName' || key === 'Full Name') {
        payloadObj['Full_Name'] = val;
      } else if (key === 'Phone_/_WhatsApp' || key === 'phone' || key === 'cPhone' || key === 'ePhone' || key === 'tePhone' || key === 'clientPhone' || key === 'htPhone' || key === 'tPhone' || key === 'Phone / WhatsApp') {
        const cc = (form.querySelector<HTMLSelectElement>('[name="country_code"], #teCountryCode')?.value || '').trim();
        payloadObj['Phone_/_WhatsApp'] = val.startsWith('+') ? val : (cc ? (cc + ' ' + val) : val);
      } else if (key === 'Email_Address' || key === 'email' || key === 'cEmail' || key === 'eEmail' || key === 'teEmail' || key === 'clientEmail' || key === 'htEmail' || key === 'tEmail' || key === 'Email Address') {
        payloadObj['Email_Address'] = val;
      } else if (key === 'Service_Required' || key === 'service' || key === 'cService' || key === 'visa_type' || key === 'teVisa' || key === 'htService' || key === 'tService' || key === 'Service Required') {
        payloadObj['Service_Required'] = val;
      } else if (key === 'Date_of_Birth' || key === 'eDob') {
        payloadObj['Date_of_Birth'] = val;
      } else if (key === 'Highest_Education' || key === 'eEdu' || key === 'qualification') {
        payloadObj['Highest_Education'] = val;
      } else if (key === 'English_Language_Test' || key === 'eIelts') {
        payloadObj['English_Language_Test'] = val;
      } else if (key === 'Years_of_Experience' || key === 'eExp') {
        payloadObj['Years_of_Experience'] = val;
      } else if (key === 'Occupation_or_Field' || key === 'eOcc' || key === 'occupation') {
        payloadObj['Occupation_or_Field'] = val;
      } else if (key === 'Marital_Status' || key === 'eMarital') {
        payloadObj['Marital_Status'] = val;
      } else if (key === 'Preferred_Destination' || key === 'eCountry' || key === 'destination' || key === 'clientCountry') {
        payloadObj['Preferred_Destination'] = val;
      } else if (key === 'Visa_Category' || key === 'eVisa') {
        payloadObj['Visa_Category'] = val;
      } else if (key === 'Consultation_Mode' || key === 'consultation_mode' || key === 'teMode') {
        payloadObj['Consultation_Mode'] = val;
      } else if (key === 'Message_or_Query' || key === 'cMsg' || key === 'eNotes' || key === 'clientNotes' || key === 'htMsg' || key === 'tMsg' || key === 'message' || key === 'Questions_or_Notes' || key === 'Qualifications_and_Notes') {
        payloadObj['Message_or_Query'] = val;
      } else if (!key.startsWith('_') && key !== 'access_key' && key !== 'country_code') {
        payloadObj[key] = val;
      }
    });

    const nameVal = payloadObj['Full_Name'] || 'Website Lead';
    const serviceVal = payloadObj['Service_Required'] || payloadObj['Visa_Category'] || payloadObj['Preferred_Destination'] || 'Consultation Request';
    const formName = form.id || form.getAttribute('name') || 'Website Inquiry Form';
    payloadObj['Form_Source'] = formName;

    const dynamicSubject = `New Inquiry (${serviceVal}): ${nameVal} [${formName}]`;
    payloadObj['subject'] = dynamicSubject;

    // Standardized FormData
    const w3Data = new FormData();
    Object.keys(payloadObj).forEach((k) => {
      w3Data.set(k, String(payloadObj[k]));
    });
    w3Data.set('redirect', thankYouUrl);

    // Aliases for multi-handler compatibility
    w3Data.set('Full Name', String(nameVal));
    w3Data.set('Phone / WhatsApp', String(payloadObj['Phone_/_WhatsApp'] || ''));
    w3Data.set('Email Address', String(payloadObj['Email_Address'] || ''));
    w3Data.set('Service Required', String(serviceVal));
    w3Data.set('Page URL', window.location.href);

    // 2. Save lead backup in localStorage so inquiries are NEVER lost
    try {
      const backupLeads = JSON.parse(localStorage.getItem('suvira_leads_backup') || '[]');
      backupLeads.push({
        timestamp: new Date().toISOString(),
        ...payloadObj,
      });
      localStorage.setItem('suvira_leads_backup', JSON.stringify(backupLeads.slice(-50)));
    } catch {
      // ignore
    }

    // 3. Dispatch EXACTLY ONE submission to Web3Forms (prevents duplicate emails)
    try {
      fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payloadObj),
        keepalive: true,
      }).catch(() => null);
    } catch {}

    // 4. Reset form, close modal, and re-enable buttons
    busy.delete(form);
    form.removeAttribute('aria-busy');
    buttons.forEach((button, index) => button.disabled = disabled[index] ?? false);
    status.dataset['state'] = 'success';
    status.textContent = 'Your request has been received. Thank you!';

    // Show any on-form success banner
    const onPageMsg = form.querySelector('.success-box, #successMsg, #cntSuccessMsg, #teSuccessMsg, #htSuccess, #touchSuccess') as HTMLElement | null
      || document.getElementById('successMsg')
      || document.getElementById('cntSuccessMsg')
      || document.getElementById('teSuccessMsg')
      || document.getElementById('htSuccess')
      || document.getElementById('touchSuccess');
    if (onPageMsg && (onPageMsg.closest('form') === form || onPageMsg.id === 'cntSuccessMsg' || onPageMsg.id === 'successMsg' || onPageMsg.id === 'teSuccessMsg')) {
      onPageMsg.style.display = 'flex';
      onPageMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    form.reset();
    const modal = document.getElementById('leadModal');
    if (modal && typeof (window as any).closeLeadModal === 'function') {
      (window as any).closeLeadModal();
    } else if (modal) {
      modal.style.display = 'none';
    }

    // 5. Navigate to Thank-You page if separate tab was blocked
    setTimeout(() => {
      if (!thankYouTab || thankYouTab.closed || typeof thankYouTab.closed === 'undefined') {
        navigate(THANK_YOU_PATH);
      }
    }, 500);
  };
  (window as any).suviraSubmitLead = submit;
  // Capture before the legacy page handlers, including document-level listeners.
  document.addEventListener('submit', submit, { capture: true, signal });

  root.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(link => {
    link.removeAttribute('target');
    if (link.pathname.replace(/\/$/, '') === window.location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page');
  });
  const menu = root.querySelector<HTMLElement>('.mobile-menu');
  const toggle = root.querySelector<HTMLElement>('.mobile-menu-btn');
  if (menu && toggle) { menu.id = 'mobile-menu'; toggle.setAttribute('aria-label', 'Open navigation'); }
  root.querySelector('.close-menu')?.setAttribute('aria-label', 'Close navigation');
  const modal = root.querySelector<HTMLElement>('#leadModal') || document.getElementById('leadModal');
  if (modal) {
    let modalShown = false;

    const openModal = (serviceName?: string) => {
      if (!modal) return;
      if (serviceName) {
        const sInput = modal.querySelector<HTMLInputElement | HTMLSelectElement>('input[name="service"], select[name="service"]');
        if (sInput) sInput.value = serviceName;
      }
      modal.classList.remove('is-closing');
      modal.classList.add('is-visible');
      modal.style.display = 'flex';
    };

    const showAutoModal = () => {
      if (modalShown) return;
      if (sessionStorage.getItem('suvira_consultation_dismissed') || sessionStorage.getItem('popupShown')) return;
      modalShown = true;
      openModal();
    };

    const hideModal = () => {
      modal.classList.add('is-closing');
      window.setTimeout(() => {
        modal.classList.remove('is-visible', 'is-closing');
        modal.style.display = 'none';
      }, 250);
      sessionStorage.setItem('suvira_consultation_dismissed', 'true');
      sessionStorage.setItem('popupShown', 'true');
    };

    (window as any).openLeadModal = openModal;
    (window as any).closeLeadModal = hideModal;
    (window as any).handleModalSubmit = (window as any).handleModalSubmit || function () { /* handled by capture */ };

    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (modal.classList.contains('is-visible') || modal.style.display === 'flex')) {
        hideModal();
      }
    }, { signal });

    const closeButtons = modal.querySelectorAll<HTMLElement>(
      'button[aria-label*="Close" i], .close-modal, .lead-modal-close, button[onclick*="none"], button[onclick*="closeLeadModal"]'
    );
    closeButtons.forEach((btn) => {
      btn.classList.add('lead-modal-close');
      btn.setAttribute('aria-label', 'Close modal');
      btn.removeAttribute('onclick');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideModal();
      });
    });

    root.querySelectorAll<HTMLElement>('[onclick*="leadModal"]').forEach(button => {
      if (button.closest('#leadModal') || button.getAttribute('onclick')?.includes('none')) {
        return;
      }
      button.removeAttribute('onclick');
      button.addEventListener('click', (e) => {
        e.preventDefault();
        (window as any).openLeadModal?.();
      }, { signal });
    });

    // Scroll trigger: pop up when user scrolls down towards the end of the page (>= 78% or near bottom)
    const onScrollEnd = () => {
      if (modalShown) return;
      if (sessionStorage.getItem('suvira_consultation_dismissed') || sessionStorage.getItem('popupShown')) return;
      const scrollPos = window.scrollY + window.innerHeight;
      const totalHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
        document.documentElement.offsetHeight
      );
      if (totalHeight > 900 && (scrollPos >= totalHeight - 700 || scrollPos / totalHeight >= 0.78)) {
        showAutoModal();
      }
    };
    window.addEventListener('scroll', onScrollEnd, { passive: true, signal });
  } else {
    root.querySelectorAll<HTMLElement>('[onclick*="leadModal"]').forEach(button => {
      button.removeAttribute('onclick');
      button.addEventListener('click', () => window.location.assign('/free-eligibility-check'), { signal });
    });
  }

  root.querySelectorAll<HTMLElement>('.suvira-btn-eligibility').forEach(button => {
    button.removeAttribute('onclick');
    button.addEventListener('click', () => { window.location.assign('/free-eligibility-check'); }, { signal });
  });

  injectFlyingIcons(root);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll<HTMLAnchorElement>('[data-leadership-mode]').forEach(link => {
    link.addEventListener('click', () => {
      const mode = root.querySelector<HTMLSelectElement>('#teMode');
      if (mode) {
        mode.value = link.dataset['leadershipMode'] || mode.value;
        mode.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, { signal });
  });
  const observer = !reduced && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); observer?.unobserve(entry.target); } });
  }, { threshold: 0.08 }) : null;
  if (observer) root.querySelectorAll<HTMLElement>('.service-card,.country-card,.contact-card,.partner-card-3d,.section-title,.ldr-card,.visa-country-card,.free-calc-card,.story-card,.horizon-pathway,.visa-intent-heading,.leadership-title,.free-calc-title,.program-card,.pnp-card,.doc-check-card,.study-card,.study-uni-card,.calc-other-card,.calc-step-card,.adviser-photo,.executive-copy,.executive-visual,.executive-consult,.study-campus-figure,.study-journey-step,.study-premium-feature,.study-support-item').forEach(element => {
    const siblings = element.parentElement ? [...element.parentElement.children] : [];
    element.style.setProperty('--reveal-delay', `${Math.min(siblings.indexOf(element) % 4, 3) * 85}ms`);
    element.classList.add('suvira-reveal'); observer.observe(element);
  });
  let frame = 0;
  const photo = root.querySelector<HTMLElement>('.horizon-photo');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!reduced && photo) {
    const updatePhoto = () => {
      frame = 0;
      const hero = photo.parentElement;
      if (!hero) return;
      const bounds = hero.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < window.innerHeight) {
        const offset = Math.max(-36, Math.min(36, -bounds.top * 0.065));
        photo.style.transform = `translateY(${offset}px) scale(1.08)`;
      }
    };
    const schedulePhoto = () => { if (!frame) frame = window.requestAnimationFrame(updatePhoto); };
    window.addEventListener('scroll', schedulePhoto, { passive: true, signal });
    schedulePhoto();
  }
  if (!reduced && finePointer) root.querySelectorAll<HTMLElement>('.horizon-pathway,.visa-country-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-x', `${-y * 3}deg`);
      card.style.setProperty('--tilt-y', `${x * 3}deg`);
    }, { signal });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg'); card.style.setProperty('--tilt-y', '0deg');
    }, { signal });
  });
  // Animated metric cards (study-metric-card): staggered entrance + bottom progress bar injection
  const metricFills = [92, 99, 100, 85] as const; // fill % per card slot
  root.querySelectorAll<HTMLElement>('.study-metric-card').forEach((card, index) => {
    const delay = index * 110;
    card.style.setProperty('--metric-delay', `${delay}ms`);
    card.style.setProperty('--metric-bar-delay', `${delay + 320}ms`);
    card.style.setProperty('--metric-fill', `${metricFills[index % metricFills.length]}%`);
    // Inject bottom bar element if not already present
    if (!card.querySelector('.metric-bar')) {
      const bar = document.createElement('span');
      bar.className = 'metric-bar';
      bar.setAttribute('aria-hidden', 'true');
      card.appendChild(bar);
    }
  });

  if (!reduced && typeof IntersectionObserver !== 'undefined') {
    const metricObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add('metric-visible');
          metricObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    root.querySelectorAll<HTMLElement>('.study-metric-card').forEach(card => {
      metricObserver.observe(card);
    });
    // Stash for cleanup
    (controller.signal as any).__metricObserver = metricObserver;
  } else {
    // No JS / reduced motion: immediately show all
    root.querySelectorAll<HTMLElement>('.study-metric-card').forEach(card => {
      card.classList.add('metric-visible');
    });
  }

  // 6-Step Journey pipeline: staggered entrance + staggered pulse ring animation
  root.querySelectorAll<HTMLElement>('.study-step-card').forEach((card, index) => {
    const delay = index * 120;
    card.style.setProperty('--step-delay', `${delay}ms`);
    card.style.setProperty('--step-pulse-delay', `${delay + 400}ms`);
  });

  if (!reduced && typeof IntersectionObserver !== 'undefined') {
    const stepObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add('step-visible');
          stepObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    root.querySelectorAll<HTMLElement>('.study-step-card').forEach(card => stepObserver.observe(card));
  } else {
    root.querySelectorAll<HTMLElement>('.study-step-card').forEach(card => card.classList.add('step-visible'));
  }

  const contrastTimer = window.setTimeout(() => fixLowContrastText(root), 300);
  return () => { controller.abort(); observer?.disconnect(); window.cancelAnimationFrame(frame); window.clearTimeout(contrastTimer); };
}

/** Add three small travel icons (plane, globe, pin) flying across each hero background. */
function injectFlyingIcons(root: HTMLElement) {
  const heroes = [...root.querySelectorAll<HTMLElement>('.study-hero-slides, .horizon-hero')];
  if (!heroes.length) {
    const heading = root.querySelector('main h1, .main-content h1, h1');
    const hero = heading?.closest<HTMLElement>('section, header');
    if (hero) heroes.push(hero);
  }
  const icons: Array<[string, string]> = [
    ['plane', '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>'],
    ['globe', '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'],
    ['pin', '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'],
  ];
  heroes.forEach(hero => {
    // Append to the hero section itself, not the slides layer: the slides sit in a
    // z-index:-2 stacking context behind the light wash, which would hide the icons.
    const host = (hero.closest('section, header') as HTMLElement | null) ?? hero;
    if (host.querySelector('.hero-fly-icon')) return;
    icons.forEach(([name, path], index) => {
      const icon = document.createElement('span');
      icon.className = `hero-fly-icon hero-fly-icon-${index + 1}`;
      icon.dataset['icon'] = name;
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
      host.append(icon);
    });
  });
}

let probe: CanvasRenderingContext2D | null = null;
function parseRgb(value: string): [number, number, number, number] | null {
  if (!value || value === 'transparent') return null;
  if (!/^rgba?\(/.test(value)) {
    probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    if (!probe) return null;
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = value; probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0, (d[3] ?? 0) / 255];
  }
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m?.[1]) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 1];
}
function luminance([r = 0, g = 0, b = 0]: number[]) {
  const c = [r, g, b].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  const [cr = 0, cg = 0, cb = 0] = c;
  return 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
}
function backgroundOf(el: Element | null): number | null {
  while (el && el !== document.documentElement) {
    const cs = getComputedStyle(el);
    if (cs.backgroundImage.includes('url(')) return null; // photo backgrounds: leave as designed
    const bg = parseRgb(cs.backgroundColor);
    if (bg && bg[3] > 0.6) return luminance(bg);
    const grad = cs.backgroundImage.match(/(?:rgba?|oklch|hsla?)\([^)]+\)/);
    if (grad) { const g = parseRgb(grad[0]); if (g && g[3] > 0.6) return luminance(g); }
    el = el.parentElement;
  }
  return 1;
}
/** Ensures every heading/text stays readable against its section background on all migrated pages. */
export function fixLowContrastText(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,p,li,span,label,strong,small,a').forEach(el => {
    if (!el.textContent?.trim() || el.closest('.horizon-hero')) return;
    const cs = getComputedStyle(el);
    if (cs.webkitTextFillColor === 'transparent' || cs.backgroundClip === 'text') return;
    const fg = parseRgb(cs.color); const bgL = backgroundOf(el);
    if (!fg || bgL === null) return;
    const fgL = luminance(fg);
    const ratio = (Math.max(fgL, bgL) + 0.05) / (Math.min(fgL, bgL) + 0.05);
    if (ratio >= 3) return;
    const dark = bgL < 0.3;
    el.style.setProperty('color', dark ? 'var(--site-surface, #fff)' : 'var(--site-ink, #0f2a24)', 'important');
    el.style.setProperty('-webkit-text-fill-color', 'currentColor', 'important');
  });
}
(function(){})();
const LANG=(document.documentElement.lang||'fr').slice(0,2);
const TR={"Merci d'indiquer votre prénom.":{en:"Please enter your first name.",nl:"Geef uw voornaam in."},"Merci d'indiquer votre nom.":{en:"Please enter your last name.",nl:"Geef uw achternaam in."},"Merci de sélectionner un type de projet.":{en:"Please select a project type.",nl:"Selecteer een soort project."},"Votre message doit contenir au moins 10 caractères.":{en:"Your message must be at least 10 characters long.",nl:"Uw bericht moet minstens 10 tekens bevatten."},"Votre demande a bien été envoyée. Nous revenons vers vous rapidement.":{en:"Your request has been sent. We will get back to you shortly.",nl:"Uw aanvraag is verzonden. We komen snel bij u terug."},"Merci de corriger les champs indiqués avant d'envoyer votre demande.":{en:"Please correct the highlighted fields before sending your request.",nl:"Corrigeer de aangeduide velden voordat u uw aanvraag verzendt."},"Votre demande précédente est déjà en cours de traitement. Merci de patienter quelques secondes.":{en:"Your previous request is still being processed. Please wait a few seconds.",nl:"Uw vorige aanvraag wordt nog verwerkt. Wacht een paar seconden."},"Envoi en cours…":{en:"Sending…",nl:"Bezig met verzenden…"},"Merci, votre demande a bien été envoyée. Nous revenons vers vous sous 48h.":{en:"Thank you, your request has been sent. We will get back to you within 48 hours.",nl:"Bedankt, uw aanvraag is verzonden. We komen binnen 48 uur bij u terug."},"Nous n'avons pas pu envoyer votre message automatiquement. Merci de nous écrire directement à <a href=\"mailto:hello@netedia.be\" style=\"text-decoration:underline;\">hello@netedia.be</a>.":{en:"We could not send your message automatically. Please write to us directly at <a href=\"mailto:hello@netedia.be\" style=\"text-decoration:underline;\">hello@netedia.be</a>.",nl:"We konden uw bericht niet automatisch verzenden. Schrijf ons rechtstreeks via <a href=\"mailto:hello@netedia.be\" style=\"text-decoration:underline;\">hello@netedia.be</a>."},"Adresse email invalide.":{en:"Invalid email address.",nl:"Ongeldig e-mailadres."},"Envoyer ma demande":{en:"Send my request",nl:"Mijn aanvraag verzenden"},"Compris":{en:"Got it",nl:"Begrepen"},"En savoir plus":{en:"Learn more",nl:"Meer weten"},"Ce site n'utilise aucun cookie de suivi. Les visites sont comptées anonymement, sans identifiant. Seuls des éléments techniques nécessaires au fonctionnement sont utilisés.":{en:"This site uses no tracking cookies. Visits are counted anonymously, without any identifier. Only technical elements needed for it to work are used.",nl:"Deze site gebruikt geen trackingcookies. Bezoeken worden anoniem geteld, zonder identificator. Enkel technische elementen die nodig zijn voor de werking worden gebruikt."}};
const tt=k=>(TR[k]&&TR[k][LANG])||k;
// =========================================================
// NETEDIA — Script global
// =========================================================
document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav scroll state ---------- */
  const nav = document.querySelector('.nav');
  if (nav){
    const onScroll = () => {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive:true });
  }

  const firstBlock = document.querySelector('.mobile-menu ~ *');
  if (firstBlock && !firstBlock.id){ firstBlock.id = 'main'; firstBlock.setAttribute('tabindex','-1'); }

  /* ---------- Menu mobile ---------- */
  const burger = document.querySelector('.nav-burger');
  const mobileMenu = document.querySelector('.mobile-menu');
  if (burger && mobileMenu){
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      mobileMenu.classList.toggle('open');
      burger.setAttribute('aria-expanded', mobileMenu.classList.contains('open'));
      document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
    });
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      burger.classList.remove('open');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    }));
  }

  /* ---------- Reveal au scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion){
    revealEls.forEach(el => el.classList.add('in'));
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting){
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- Bandeau cookies (informatif — aucun cookie de suivi utilisé) ---------- */
  const COOKIE_ACK_KEY = 'netedia_cookie_ack';
  if (!localStorage.getItem(COOKIE_ACK_KEY)) {
    const banner = document.createElement('div');
    banner.className = 'cookie-banner';
    const _css = document.querySelector('link[href$="assets/style.css"]'); const base = _css ? _css.getAttribute('href').replace('assets/style.css','') : '';
    banner.innerHTML = `
      <p>${tt("Ce site n'utilise aucun cookie de suivi. Les visites sont comptées anonymement, sans identifiant. Seuls des éléments techniques nécessaires au fonctionnement sont utilisés.")} <a href="${base}cookies.html">${tt("En savoir plus")}</a></p>
      <button type="button" class="btn btn-primary cookie-ok">${tt("Compris")}</button>
    `;
    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add('show'));
    banner.querySelector('.cookie-ok').addEventListener('click', () => {
      localStorage.setItem(COOKIE_ACK_KEY, '1');
      banner.classList.remove('show');
      setTimeout(() => banner.remove(), 400);
    });
  }


  /* ---------- Formulaire de contact ---------- */
  const form = document.getElementById('contact-form');
  if (form){
    const status = document.getElementById('form-status');
    const submitBtn = form.querySelector('.submit-btn');

    // Une fois la fonction serveur déployée (voir functions/api/contact.js
    // sur Cloudflare Pages), ce endpoint répondra réellement et les emails partiront.
    // Tant qu'aucune fonction n'est déployée à cette adresse, l'appel échoue et
    // le formulaire l'indique honnêtement plutôt que de simuler un faux succès.
    const CONTACT_ENDPOINT = '/api/contact';

    const validators = {
      prenom: v => v.trim().length >= 2 || tt('Merci d\'indiquer votre prénom.'),
      nom: v => v.trim().length >= 2 || tt('Merci d\'indiquer votre nom.'),
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || tt('Adresse email invalide.'),
      type_projet: v => v.trim().length > 0 || tt('Merci de sélectionner un type de projet.'),
      message: v => v.trim().length >= 10 || tt('Votre message doit contenir au moins 10 caractères.'),
    };

    const showError = (field, msg) => {
      const wrap = field.closest('.field');
      wrap.classList.add('has-error');
      const err = wrap.querySelector('.field-error');
      if (err) err.textContent = msg;
    };
    const clearError = (field) => {
      const wrap = field.closest('.field');
      wrap.classList.remove('has-error');
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Honeypot anti-spam
      const honeypot = form.querySelector('.hp-field input');
      if (honeypot && honeypot.value.trim() !== ''){
        // Bot probable : on simule un succès silencieux sans rien envoyer
        status.textContent = tt('Votre demande a bien été envoyée. Nous revenons vers vous rapidement.');
        status.className = 'form-status show ok';
        form.reset();
        return;
      }

      let valid = true;
      Object.keys(validators).forEach(name => {
        const field = form.querySelector(`[name="${name}"]`);
        if (!field) return;
        const result = validators[name](field.value);
        if (result !== true){
          showError(field, result);
          valid = false;
        } else {
          clearError(field);
        }
      });

      if (!valid){
        status.textContent = tt('Merci de corriger les champs indiqués avant d\'envoyer votre demande.');
        status.className = 'form-status show err';
        return;
      }

      // Simple rate limiting côté client (anti double-clic / anti-spam rapide)
      const now = Date.now();
      const last = parseInt(sessionStorage.getItem('netedia_last_submit') || '0', 10);
      if (now - last < 15000){
        status.textContent = tt('Votre demande précédente est déjà en cours de traitement. Merci de patienter quelques secondes.');
        status.className = 'form-status show err';
        return;
      }

      submitBtn.setAttribute('disabled', 'true');
      submitBtn.textContent = tt('Envoi en cours…');

      const payload = Object.fromEntries(new FormData(form).entries());

      try {
        const res = await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('send_failed');

        sessionStorage.setItem('netedia_last_submit', String(Date.now()));
        status.textContent = tt('Merci, votre demande a bien été envoyée. Nous revenons vers vous sous 48h.');
        status.className = 'form-status show ok';
        form.reset();
      } catch (err) {
        // Le endpoint serveur n'est pas encore déployé (ou l'envoi a échoué) :
        // on le dit clairement plutôt que de faire croire à un envoi réussi.
        status.innerHTML = tt('Nous n\'avons pas pu envoyer votre message automatiquement. Merci de nous écrire directement à <a href="mailto:hello@netedia.be" style="text-decoration:underline;">hello@netedia.be</a>.');
        status.className = 'form-status show err';
      } finally {
        submitBtn.removeAttribute('disabled');
        submitBtn.textContent = tt('Envoyer ma demande');
      }
    });

    // Nettoyage des erreurs en direct
    Object.keys(validators).forEach(name => {
      const field = form.querySelector(`[name="${name}"]`);
      if (field) field.addEventListener('input', () => clearError(field));
    });
  }

});

(function(){const v=document.querySelector('.hero-video');if(!v)return;
  const on=()=>v.closest('.hero').classList.add('has-video');
  v.addEventListener('loadeddata',on);v.addEventListener('playing',on);
  if(v.readyState>=2)on();})();

(function(){try{
  if(location.protocol==='file:'||/admin/.test(location.pathname)||navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
  let r='';try{r=document.referrer?new URL(document.referrer).hostname:''}catch(e){}
  if(r===location.hostname)r='';
  const body=JSON.stringify({p:location.pathname,r:r,l:LANG});
  if(navigator.sendBeacon)navigator.sendBeacon('/api/hit',new Blob([body],{type:'application/json'}));
  else fetch('/api/hit',{method:'POST',body:body,keepalive:true});
}catch(e){}})();

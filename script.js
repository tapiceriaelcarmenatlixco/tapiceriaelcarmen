// Tapicería El Carmen: interacción de la página.
// Todo lo esencial (enlaces de WhatsApp, teléfono, Maps) funciona sin JavaScript;
// este archivo añade el menú móvil, las preguntas frecuentes, el carrusel y el formulario.

const WHATSAPP_NUMBER = '522441130181';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- WhatsApp ----------
function abrirWhatsApp(mensaje) {
    const texto = mensaje || 'Hola, me interesa información sobre sus servicios de tapicería';
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;
    window.open(url, '_blank', 'noopener');
}

function initFormulario() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        // La validación la hace el navegador con `required`; aquí solo se compone el mensaje.
        const nombre = form.nombre.value.trim();
        const descripcion = form.descripcion.value.trim();
        if (!nombre || !descripcion) {
            form.reportValidity();
            return;
        }
        abrirWhatsApp(`Hola, soy ${nombre}. ${descripcion}`);
        form.reset();
    });
}

// ---------- Menú móvil ----------
function initMenuMovil() {
    const boton = document.querySelector('.mobile-menu-btn');
    const nav = document.getElementById('menu-principal');
    if (!boton || !nav) return;

    const abrir = (abierto) => {
        nav.classList.toggle('mobile-active', abierto);
        boton.setAttribute('aria-expanded', String(abierto));
        boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    };

    boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'));

    nav.querySelectorAll('a').forEach((enlace) => {
        enlace.addEventListener('click', () => abrir(false));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && nav.classList.contains('mobile-active')) {
            abrir(false);
            boton.focus();
        }
    });

    document.addEventListener('click', (event) => {
        if (nav.classList.contains('mobile-active') && !nav.contains(event.target) && !boton.contains(event.target)) {
            abrir(false);
        }
    });

    // Si se pasa a escritorio con el menú abierto, se cierra.
    window.matchMedia('(min-width: 768px)').addEventListener('change', () => abrir(false));
}

// ---------- Preguntas frecuentes ----------
function initFAQ() {
    const preguntas = document.querySelectorAll('.faq-question');
    preguntas.forEach((boton) => {
        boton.addEventListener('click', () => {
            const item = boton.closest('.faq-item');
            const estabaAbierta = item.classList.contains('active');

            preguntas.forEach((otro) => {
                otro.closest('.faq-item').classList.remove('active');
                otro.setAttribute('aria-expanded', 'false');
            });

            if (!estabaAbierta) {
                item.classList.add('active');
                boton.setAttribute('aria-expanded', 'true');
            }
        });
    });
}

// ---------- Header al hacer scroll ----------
function initHeader() {
    const header = document.querySelector('.header');
    if (!header) return;
    const actualizar = () => header.classList.toggle('header-scrolled', window.scrollY > 50);
    window.addEventListener('scroll', actualizar, { passive: true });
    actualizar();
}

// ---------- Aparición de tarjetas ----------
function initAparicion() {
    const elementos = document.querySelectorAll('.servicio-card, .stat-item');
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    // La clase oculta las tarjetas hasta que entran en pantalla; sin JS se ven siempre.
    document.documentElement.classList.add('anim-listo');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -10% 0px' });

    elementos.forEach((el) => observer.observe(el));
}

// ---------- Carrusel de opiniones ----------
function initCarrusel() {
    const wrapper = document.querySelector('.testimonios-carousel');
    const container = document.getElementById('testimoniosContainer');
    const indicadores = document.getElementById('carouselIndicators');
    const btnPrev = document.querySelector('.carousel-btn.prev');
    const btnNext = document.querySelector('.carousel-btn.next');
    const btnPausa = document.querySelector('.carousel-btn.pause');
    if (!wrapper || !container) return;

    const cards = Array.from(container.querySelectorAll('.testimonio-card'));
    const total = cards.length;
    const INTERVALO = 6000;
    let actual = 0;
    let timer = null;
    let pausadoPorUsuario = reduceMotion.matches;
    let pausadoPorFoco = false;

    cards.forEach((card, i) => {
        card.setAttribute('role', 'group');
        card.setAttribute('aria-roledescription', 'opinión');
        card.setAttribute('aria-label', `${i + 1} de ${total}`);
    });

    const puntos = cards.map((_, i) => {
        const punto = document.createElement('button');
        punto.type = 'button';
        punto.className = 'carousel-indicator';
        punto.setAttribute('aria-label', `Ver opinión ${i + 1} de ${total}`);
        punto.addEventListener('click', () => { ir(i); reiniciar(); });
        indicadores.appendChild(punto);
        return punto;
    });

    function render() {
        const gap = parseFloat(getComputedStyle(container).gap) || 32;
        const ancho = cards[0].offsetWidth;
        // La tira empieza tras el padding del contenedor: se centra sobre el área de contenido.
        const estilo = getComputedStyle(wrapper);
        const anchoVisible = wrapper.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
        const desplazamiento = (anchoVisible / 2) - (ancho / 2) - actual * (ancho + gap);
        container.style.transform = `translateX(${desplazamiento}px)`;

        cards.forEach((card, i) => {
            const distancia = Math.min(Math.abs(i - actual), total - Math.abs(i - actual));
            card.classList.toggle('active', i === actual);
            card.classList.toggle('side', distancia === 1);
            // Solo la opinión activa se ofrece a lectores de pantalla y al teclado.
            card.setAttribute('aria-hidden', String(i !== actual));
        });

        puntos.forEach((punto, i) => {
            if (i === actual) punto.setAttribute('aria-current', 'true');
            else punto.removeAttribute('aria-current');
        });
    }

    function ir(indice) {
        actual = (indice + total) % total;
        render();
    }

    function detener() {
        clearInterval(timer);
        timer = null;
    }

    function arrancar() {
        detener();
        if (pausadoPorUsuario || pausadoPorFoco) return;
        timer = setInterval(() => ir(actual + 1), INTERVALO);
    }

    function reiniciar() {
        if (timer) arrancar();
    }

    function actualizarBotonPausa() {
        if (!btnPausa) return;
        btnPausa.setAttribute('aria-pressed', String(pausadoPorUsuario));
        btnPausa.setAttribute('aria-label', pausadoPorUsuario ? 'Reanudar el carrusel' : 'Pausar el carrusel');
        const icono = btnPausa.querySelector('i');
        if (icono) icono.className = pausadoPorUsuario ? 'fas fa-play' : 'fas fa-pause';
        // Con el carrusel parado, los cambios se anuncian; mientras gira, no.
        container.setAttribute('aria-live', pausadoPorUsuario ? 'polite' : 'off');
    }

    btnPrev?.addEventListener('click', () => { ir(actual - 1); reiniciar(); });
    btnNext?.addEventListener('click', () => { ir(actual + 1); reiniciar(); });
    btnPausa?.addEventListener('click', () => {
        pausadoPorUsuario = !pausadoPorUsuario;
        actualizarBotonPausa();
        arrancar();
    });

    // Se detiene mientras el ratón o el foco están dentro.
    wrapper.addEventListener('mouseenter', () => { pausadoPorFoco = true; detener(); });
    wrapper.addEventListener('mouseleave', () => { pausadoPorFoco = false; arrancar(); });
    wrapper.addEventListener('focusin', () => { pausadoPorFoco = true; detener(); });
    wrapper.addEventListener('focusout', (event) => {
        if (!wrapper.contains(event.relatedTarget)) { pausadoPorFoco = false; arrancar(); }
    });

    // Deslizar con el dedo o arrastrar.
    let inicioX = null;
    container.addEventListener('pointerdown', (event) => {
        inicioX = event.clientX;
    });
    const terminarGesto = (event) => {
        if (inicioX === null) return;
        const dx = event.clientX - inicioX;
        inicioX = null;
        if (Math.abs(dx) > 40) { ir(actual + (dx < 0 ? 1 : -1)); reiniciar(); }
    };
    container.addEventListener('pointerup', terminarGesto);
    container.addEventListener('pointercancel', () => { inicioX = null; });
    container.addEventListener('pointerleave', () => { inicioX = null; });

    reduceMotion.addEventListener('change', () => {
        if (reduceMotion.matches) { pausadoPorUsuario = true; actualizarBotonPausa(); arrancar(); }
    });

    window.addEventListener('resize', render);
    actualizarBotonPausa();
    render();
    arrancar();
}

// ---------- Fotos que aún no existen ----------
// Si una foto no carga, su contenedor muestra la marca en lugar del icono roto.
function initFotos() {
    document.querySelectorAll('.nosotros-img').forEach((img) => {
        const marcar = () => img.parentElement.classList.add('sin-foto');
        if (img.complete && img.naturalWidth === 0) marcar();
        else img.addEventListener('error', marcar);
    });
}

// ---------- Arranque ----------
document.addEventListener('DOMContentLoaded', () => {
    const anio = document.getElementById('current-year');
    if (anio) anio.textContent = new Date().getFullYear();

    initMenuMovil();
    initFAQ();
    initHeader();
    initAparicion();
    initCarrusel();
    initFormulario();
    initFotos();
});

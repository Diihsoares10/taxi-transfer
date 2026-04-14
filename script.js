function normalizePhoneNumber(value) {
    return String(value || '').replace(/[^\d]/g, '');
}

function buildWhatsAppUrlForPhone(phone, message) {
    const digits = normalizePhoneNumber(phone);
    const encodedMessage = encodeURIComponent(String(message || ''));
    return `https://wa.me/${digits}?text=${encodedMessage}`;
}

function getDefaultRegisteredAddresses() {
    return [
        'Aeroporto de Salvador (SSA)',
        'Rodoviária de Salvador',
        'Centro Histórico (Pelourinho)',
        'Shopping da Bahia',
        'Praia do Forte'
    ];
}

function getRegisteredAddresses() {
    const fallback = getDefaultRegisteredAddresses();
    const hasWindow = typeof window !== 'undefined';
    if (!hasWindow) return Promise.resolve(fallback);

    function fromLocalStorage() {
        try {
            const raw = window.localStorage ? window.localStorage.getItem('zap_addresses') : '';
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const list = parsed.map((x) => String(x || '').trim()).filter(Boolean);
                    if (list.length) return list;
                }
            }
        } catch (e) {}
        return fallback;
    }

    if (!window.fetch) return Promise.resolve(fromLocalStorage());

    return window.fetch('/api/addresses', { headers: { Accept: 'application/json' } })
        .then((res) => {
            if (!res || !res.ok) return null;
            return res.json();
        })
        .then((data) => {
            if (!Array.isArray(data)) return fromLocalStorage();
            const list = data.map((x) => (x && x.label ? String(x.label) : String(x))).filter(Boolean);
            return list.length ? list : fromLocalStorage();
        })
        .catch(() => fromLocalStorage());
}

function tripTypeLabel(tripType) {
    return tripType === 'CURRENT_TO_AIRPORT' ? 'Local atual → Aeroporto' : 'Aeroporto → Destino';
}

function buildTripLines(tripType, origin, destination) {
    const originStr = String(origin || '').trim();
    const destStr = String(destination || '').trim();
    return {
        trip: `*Trajeto:* ${tripTypeLabel(tripType)}`,
        origin: originStr ? `*Origem:* ${originStr}` : '',
        destination: destStr ? `*Destino:* ${destStr}` : ''
    };
}

function createLeoModalController(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const modalEl = opts.modalEl || null;
    const dialogEl = opts.dialogEl || null;
    const closeBtn = opts.closeBtn || null;
    const bodyEl = opts.bodyEl || null;
    const isOtherModalOpen = typeof opts.isOtherModalOpen === 'function' ? opts.isOtherModalOpen : () => false;
    const getActiveElement = typeof opts.getActiveElement === 'function' ? opts.getActiveElement : () => null;
    const getFocusableElements = typeof opts.getFocusableElements === 'function'
        ? opts.getFocusableElements
        : (container) => {
            if (!container || typeof container.querySelectorAll !== 'function') return [];
            const nodes = Array.from(
                container.querySelectorAll(
                    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            );
            return nodes.filter((el) => el && typeof el.focus === 'function');
        };

    let lastFocused = null;

    function setBodyOverflow(value) {
        if (!bodyEl || !bodyEl.style) return;
        bodyEl.style.overflow = value;
    }

    function open() {
        if (!modalEl) return;
        lastFocused = getActiveElement();
        modalEl.classList.add('is-open');
        modalEl.setAttribute('aria-hidden', 'false');
        setBodyOverflow('hidden');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
        else if (dialogEl && typeof dialogEl.focus === 'function') dialogEl.focus();
    }

    function close() {
        if (!modalEl) return;
        modalEl.classList.remove('is-open');
        modalEl.setAttribute('aria-hidden', 'true');
        if (!isOtherModalOpen()) setBodyOverflow('auto');
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }

    function onOverlayClick(event) {
        if (!modalEl) return;
        if (!modalEl.classList.contains('is-open')) return;
        if (event && event.target === modalEl) close();
    }

    function onKeyDown(event) {
        if (!modalEl || !modalEl.classList.contains('is-open')) return;
        if (!event) return;

        if (event.key === 'Escape') {
            event.preventDefault();
            close();
            return;
        }

        if (event.key !== 'Tab') return;
        const container = dialogEl || modalEl;
        const focusables = getFocusableElements(container);
        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = getActiveElement();
        const isShift = Boolean(event.shiftKey);

        if (isShift && active === first) {
            event.preventDefault();
            last.focus();
            return;
        }

        if (!isShift && active === last) {
            event.preventDefault();
            first.focus();
        }
    }

    return { open, close, onOverlayClick, onKeyDown };
}

if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = {
        createLeoModalController,
        buildWhatsAppUrlForPhone,
        normalizePhoneNumber,
        getRegisteredAddresses,
        getDefaultRegisteredAddresses,
        buildTripLines,
        tripTypeLabel
    };
}

if (typeof document !== 'undefined') {
document.addEventListener('DOMContentLoaded', function() {
    window.addEventListener('error', function(ev) {
        try {
            const msg = ev && ev.message ? String(ev.message) : 'Erro inesperado.';
            const where = ev && ev.filename ? ` (${String(ev.filename).split('/').pop()}:${ev.lineno || 0})` : '';
            if (typeof console !== 'undefined' && console && console.error) console.error(ev);
            if (document && document.getElementById && document.getElementById('toast')) {
                const toastEl = document.getElementById('toast');
                const span = toastEl ? toastEl.querySelector('span') : null;
                if (span) span.textContent = `Erro no site: ${msg}${where}`;
                if (toastEl) {
                    toastEl.style.backgroundColor = '#d32f2f';
                    toastEl.className = 'toast show';
                }
            }
        } catch (e) {}
    });
    window.addEventListener('unhandledrejection', function(ev) {
        try {
            if (typeof console !== 'undefined' && console && console.error) console.error(ev);
        } catch (e) {}
    });
    // --- Configuração ---
    const Calc = window.ZapCalc || null;
    const Cleanup = window.ZapModalCleanup || null;
    const phoneNumber = Calc ? Calc.normalizePhoneNumber('5571986606310') : null;
    const AIRPORT_LABEL = 'Aeroporto de Salvador (SSA)';
    
    // Preços Base por Destino (Simulação)
    const destinationPrices = {
        'Hotéis próximos ao aeroporto': 60,
        'Região Rio Vermelho': 120,
        'Centro e regiões próximas': 140,
        'Praia do Forte': 280,
        'Sauípe Resorts': 350,
        'Imbassaí': 300,
        'Default': 250
    };
    const rawCatalog = null; /*
        airportHighlights: [
            {
                id: 'transfer-aeroporto-hoteis-proximos',
                type: 'transfer',
                title: 'Hotéis próximos ao aeroporto',
                description: 'Ideal para chegadas rápidas em Widhan, Best Western, Catussaba, Gran Stela Maris e Deville, com embarque assistido e tarifa reduzida para quem agenda antes.',
                destinations: ['Widhan', 'Best Western', 'Catussaba', 'Gran Stela Maris', 'Deville'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '12 a 20 min',
                hours: '24h conforme voo',
                location: 'Lauro de Freitas e Stella Maris',
                originalPrice: 72.84,
                promoPrice: 55,
                price: 55,
                discountLabel: 'Até 20% OFF',
                cta: 'Agendar antecipadamente'
            },
            {
                id: 'transfer-aeroporto-rio-vermelho',
                type: 'transfer',
                title: 'Região Rio Vermelho',
                description: 'Traslado direto para Ibis e Mercury Rio Vermelho com motorista acompanhando o desembarque e rota otimizada para um trajeto confortável até a orla boêmia.',
                destinations: ['Ibis Rio Vermelho', 'Mercury Rio Vermelho'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '35 a 45 min',
                hours: '24h conforme voo',
                location: 'Rio Vermelho',
                originalPrice: 166.31,
                promoPrice: 130,
                price: 130,
                discountLabel: 'Até 20% OFF',
                cta: 'Agendar antecipadamente'
            },
            {
                id: 'transfer-aeroporto-centro',
                type: 'transfer',
                title: 'Centro e regiões próximas',
                description: 'Atendimento para Feras, Fasano e Wish Hotel com recepção no aeroporto, bagagem assistida e valor promocional para reservas feitas com antecedência.',
                destinations: ['Feras', 'Fasano', 'Wish Hotel'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '40 a 55 min',
                hours: '24h conforme voo',
                location: 'Centro, Campo Grande e Comércio',
                originalPrice: 184.53,
                promoPrice: 140,
                price: 140,
                discountLabel: 'Até 25% OFF',
                cta: 'Agendar antecipadamente'
            },
            {
                id: 'transfer-aeroporto-praia-do-forte',
                type: 'transfer',
                title: 'Praia do Forte',
                description: 'Vila charmosa a 65 km do aeroporto, com viagem acima de 1h e trajeto privativo para hotéis, pousadas e endereços da região sem escalas desnecessárias.',
                destinations: ['Vila da Praia do Forte', 'Hotéis e pousadas da região'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '1h+',
                hours: 'Saídas 24h sob reserva',
                location: 'Praia do Forte',
                originalPrice: 376.88,
                promoPrice: 280,
                price: 280,
                discountLabel: 'Até 25% OFF',
                cta: 'Agendar com antecedência'
            },
            {
                id: 'transfer-aeroporto-sauipe',
                type: 'transfer',
                title: 'Sauípe Resorts',
                description: 'Percurso privativo de 93 km até os resorts de Sauípe com monitoramento do voo, motorista profissional e valor fechado para evitar surpresa na chegada.',
                destinations: ['Sauípe Brisa', 'Sauípe Sol', 'Sauípe Premium', 'Sauípe Resorts'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '1h35 a 1h50',
                hours: 'Saídas 24h sob reserva',
                location: 'Costa do Sauípe',
                originalPrice: 478.01,
                promoPrice: 350,
                price: 350,
                discountLabel: 'Até 25% OFF',
                cta: 'Agendar com antecedência'
            },
            {
                id: 'transfer-aeroporto-imbassai',
                type: 'transfer',
                title: 'Imbassaí',
                description: 'Opção confortável para resorts, pousadas e casas de temporada em Imbassaí, com tarifa promocional confirmada antes da viagem e atendimento porta a porta.',
                destinations: ['Resorts e pousadas de Imbassaí', 'Condomínios e casas de temporada'],
                departure: 'Aeroporto de Salvador (SSA)',
                duration: '1h25 a 1h40',
                hours: 'Saídas 24h sob reserva',
                location: 'Imbassaí',
                originalPrice: 430.02,
                promoPrice: 300,
                price: 300,
                discountLabel: 'Até 25% OFF',
                cta: 'Agendar com antecipação'
            }
        ],
        hotels: [
            {
                id: 'hotel-widhan-aeroporto',
                type: 'hotel',
                title: 'Widhan Aeroporto',
                description: 'Hospedagem prática para conexões curtas, viagens corporativas e chegadas noturnas a poucos minutos do terminal.',
                location: 'São Cristóvão',
                category: '4 estrelas',
                price: 55,
                schedule: 'Atendimento 24h',
                amenities: ['Recepção 24h', 'Wi-Fi', 'Transfer agendado'],
                longDescription: 'Uma opção funcional para quem precisa sair do aeroporto e chegar rápido ao hotel com traslado pré-agendado e atendimento profissional.'
            },
            {
                id: 'hotel-best-western-aeroporto',
                type: 'hotel',
                title: 'Best Western Aeroporto',
                description: 'Boa relação entre conforto e localização para passageiros em trânsito ou com compromissos na região do aeroporto.',
                location: 'Lauro de Freitas',
                category: '4 estrelas',
                price: 55,
                schedule: 'Atendimento 24h',
                amenities: ['Café da manhã', 'Estacionamento', 'Wi-Fi'],
                longDescription: 'Ideal para quem busca chegada rápida, recepção organizada e trajeto curto entre o desembarque e a hospedagem.'
            },
            {
                id: 'hotel-catussaba-resort',
                type: 'hotel',
                title: 'Catussaba Resort',
                description: 'Hotel tradicional próximo à praia, indicado para estadias de lazer com fácil acesso ao aeroporto.',
                location: 'Itapuã',
                category: '4 estrelas',
                price: 55,
                schedule: 'Atendimento 24h',
                amenities: ['Piscina', 'Restaurante', 'Área verde'],
                longDescription: 'Combina praticidade para chegada e clima de férias logo no primeiro deslocamento saindo do aeroporto.'
            },
            {
                id: 'hotel-gran-stela-maris',
                type: 'hotel',
                title: 'Gran Stela Maris',
                description: 'Hospedagem à beira-mar com trajeto curto saindo do aeroporto e embarque privativo sob reserva.',
                location: 'Stella Maris',
                category: '4 estrelas',
                price: 55,
                schedule: 'Atendimento 24h',
                amenities: ['Piscina', 'Vista mar', 'Restaurante'],
                longDescription: 'Uma alternativa confortável para começar a viagem com rapidez, segurança e chegada direta à orla.'
            },
            {
                id: 'hotel-deville-prime',
                type: 'hotel',
                title: 'Deville Prime Salvador',
                description: 'Perfil executivo e familiar com deslocamento rápido do aeroporto para uma hospedagem mais completa.',
                location: 'Itapuã',
                category: '5 estrelas',
                price: 55,
                schedule: 'Atendimento 24h',
                amenities: ['Piscina', 'Academia', 'Room service'],
                longDescription: 'Atende quem procura padrão superior, conforto no trajeto e chegada organizada diretamente do aeroporto.'
            },
            {
                id: 'hotel-ibis-rio-vermelho',
                type: 'hotel',
                title: 'Ibis Rio Vermelho',
                description: 'Escolha prática para quem quer ficar na região boêmia com tarifa antecipada e desembarque assistido.',
                location: 'Rio Vermelho',
                category: '3 estrelas',
                price: 130,
                schedule: 'Atendimento 24h',
                amenities: ['Wi-Fi', 'Recepção 24h', 'Localização central'],
                longDescription: 'Transfer indicado para hóspedes que desejam chegar ao Rio Vermelho sem depender das filas do box do aeroporto.'
            },
            {
                id: 'hotel-mercury-rio-vermelho',
                type: 'hotel',
                title: 'Mercury Rio Vermelho',
                description: 'Hospedagem com vista para a orla e traslado privativo com monitoramento de voo desde a chegada.',
                location: 'Rio Vermelho',
                category: '4 estrelas',
                price: 130,
                schedule: 'Atendimento 24h',
                amenities: ['Piscina', 'Restaurante', 'Vista mar'],
                longDescription: 'Ideal para quem quer unir conforto de hotel e logística simples desde o desembarque em Salvador.'
            },
            {
                id: 'hotel-feras-centro',
                type: 'hotel',
                title: 'Feras',
                description: 'Hospedagem no eixo central com transfer direto do aeroporto e atendimento para check-in em qualquer horário.',
                location: 'Centro Histórico',
                category: '4 estrelas',
                price: 140,
                schedule: 'Atendimento 24h',
                amenities: ['Wi-Fi', 'Café da manhã', 'Localização central'],
                longDescription: 'Uma solução eficiente para chegar ao centro com conforto e sem surpresa de tarifa na saída do aeroporto.'
            },
            {
                id: 'hotel-fasano-salvador',
                type: 'hotel',
                title: 'Fasano Salvador',
                description: 'Padrão premium para quem quer desembarcar e seguir com privacidade até uma hospedagem de alto nível.',
                location: 'Centro Histórico',
                category: '5 estrelas',
                price: 140,
                schedule: 'Atendimento 24h',
                amenities: ['Spa', 'Piscina', 'Serviço premium'],
                longDescription: 'Transfer executivo pensado para uma chegada elegante, segura e sem esperas desnecessárias.'
            },
            {
                id: 'hotel-wish-da-bahia',
                type: 'hotel',
                title: 'Wish Hotel da Bahia',
                description: 'Opção clássica para hospedagem no centro com rota otimizada entre aeroporto, hotel e compromissos urbanos.',
                location: 'Campo Grande',
                category: '5 estrelas',
                price: 140,
                schedule: 'Atendimento 24h',
                amenities: ['Piscina', 'Academia', 'Restaurante'],
                longDescription: 'Chegada fluida para quem precisa unir turismo, negócios e deslocamento seguro até o hotel.'
            }
        ],
        transfers: [
            {
                id: 'transfer-barra-ondina',
                type: 'transfer',
                title: 'Barra e Ondina',
                description: 'Traslado para hotéis e apartamentos da orla com rota prática, recepção no desembarque e tarifa promocional para reserva antecipada.',
                location: 'Barra, Ondina e região',
                vehicle: 'Sedã executivo',
                baseFare: 120,
                duration: '35 a 50 min',
                hours: '24h conforme voo',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Atendimento indicado para hóspedes da orla urbana que querem sair do aeroporto com preço definido e motorista aguardando.'
            },
            {
                id: 'transfer-pelourinho-santo-antonio',
                type: 'transfer',
                title: 'Pelourinho e Santo Antônio',
                description: 'Opção dedicada para pousadas, hotéis boutique e imóveis do centro histórico com embarque organizado no aeroporto.',
                location: 'Centro Histórico',
                vehicle: 'Sedã privativo',
                baseFare: 145,
                duration: '40 a 55 min',
                hours: '24h mediante reserva',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Perfeito para quem prefere chegar ao centro histórico com assistência de bagagem e percurso direto.'
            },
            {
                id: 'transfer-rodoviaria-e-ferry',
                type: 'transfer',
                title: 'Rodoviária e Terminal Ferry-Boat',
                description: 'Conexão eficiente para quem segue viagem após chegar a Salvador, com monitoramento do voo e saída rápida.',
                location: 'Terminais de embarque',
                vehicle: 'Táxi credenciado',
                baseFare: 110,
                duration: '25 a 45 min',
                hours: '24h conforme operação',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Ideal para passageiros em conexão terrestre ou marítima que precisam de deslocamento pontual.'
            },
            {
                id: 'transfer-camacari',
                type: 'transfer',
                title: 'Camaçari e Polo Industrial',
                description: 'Transfer corporativo para hotéis, empresas e condomínios da região com atendimento profissional e nota sob solicitação.',
                location: 'Camaçari',
                vehicle: 'Executivo',
                baseFare: 165,
                duration: '45 a 60 min',
                hours: '24h mediante agenda',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Solução prática para viagens de trabalho com foco em pontualidade e conforto.'
            },
            {
                id: 'transfer-guarajuba',
                type: 'transfer',
                title: 'Guarajuba e litoral próximo',
                description: 'Trajeto confortável para resorts, pousadas e casas de temporada com valor fechado antes do embarque.',
                location: 'Guarajuba',
                vehicle: 'SUV ou sedã',
                baseFare: 220,
                duration: '55 a 70 min',
                hours: 'Saídas 24h sob reserva',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Indicado para famílias e grupos pequenos que desejam viajar sem paradas e com tarifa previsível.'
            },
            {
                id: 'transfer-executivo-premium',
                type: 'transfer',
                title: 'Transporte executivo premium',
                description: 'Serviço exclusivo para recepções VIP, reuniões e eventos com motorista alinhado ao horário do voo e atendimento reservado.',
                location: 'Salvador e região metropolitana',
                vehicle: 'Executivo premium',
                baseFare: 260,
                duration: 'Sob demanda',
                hours: '24h com agendamento',
                departure: 'Aeroporto de Salvador (SSA)',
                longDescription: 'Formato ideal para clientes corporativos ou viajantes que priorizam discrição e padrão superior no traslado.'
            }
        ],
        tours: []
    */

    const destinationPricePairs = {
        'Hotéis próximos ao aeroporto': { reference: 72.84, promo: 60 },
        'Widhan': { reference: 72.84, promo: 60 },
        'Best Western': { reference: 72.84, promo: 60 },
        'Catussaba': { reference: 72.84, promo: 60 },
        'Gran Stela Maris': { reference: 72.84, promo: 60 },
        'Deville': { reference: 72.84, promo: 60 },
        'Região Rio Vermelho': { reference: 166.31, promo: 120 },
        'Ibis Rio Vermelho': { reference: 166.31, promo: 120 },
        'Mercury Rio Vermelho': { reference: 166.31, promo: 120 },
        'Centro e regiões próximas': { reference: 184.53, promo: 140 },
        'Feras': { reference: 184.53, promo: 140 },
        'Fasano': { reference: 184.53, promo: 140 },
        'Fasano Salvador': { reference: 184.53, promo: 140 },
        'Wish Hotel': { reference: 184.53, promo: 140 },
        'Wish Hotel da Bahia': { reference: 184.53, promo: 140 },
        'Praia do Forte': { reference: 376.88, promo: 280 },
        'Sauípe Resorts': { reference: 478.01, promo: 350 },
        'Imbassaí': { reference: 430.02, promo: 300 },
        'Passeio Completo Várias paradas': { reference: 680, promo: 600 },
        'Passeio Completo Várias Paradas': { reference: 680, promo: 600 },
        'Passeio Salvador - 5 paradas': { reference: 450, promo: 400 },
        'Passeio Salvador - 5 Paradas': { reference: 450, promo: 400 },
        'City Tour Panorâmico': { reference: 350, promo: 300 },
        'City Tour Panorâmico (3 paradas)': { reference: 350, promo: 300 },
        'Passeios Exclusivo Ilhas dos Frades e Piscinas Naturais': { reference: 1350, promo: 1000 },
        'Passeio Litoral - Praia do Forte - Imbassaí - Guarajuba': { reference: 1050, promo: 700 },
        'Default': { reference: 320, promo: 250 }
    };

    function parseCurrencyLoose(value) {
        const raw = String(value || '').replace(/[^\d,.\-]/g, '').trim();
        if (!raw) return NaN;
        const hasComma = raw.indexOf(',') >= 0;
        const cleaned = hasComma ? raw.replace(/\./g, '').replace(',', '.') : raw;
        const num = parseFloat(cleaned);
        return Number.isFinite(num) ? num : NaN;
    }

    function parseDistanceKm(value) {
        const str = String(value || '');
        const m = str.match(/(\d{1,4})/);
        if (!m) return 0;
        const km = parseInt(m[1], 10);
        return Number.isFinite(km) ? km : 0;
    }

    const interiorRoutesConfig = [
        { city: 'Petrolina', distanceKm: 500, reference: 3340.38 },
        { city: 'Ilhéus', distanceKm: 440, reference: 2811.34 },
        { city: 'Itabuna', distanceKm: 430, reference: 2617.09 },
        { city: 'Lençóis', distanceKm: 410, reference: 2738.08 },
        { city: 'Paulo Afonso', distanceKm: 450, reference: 2898.11 },
        { city: 'Jacobina', distanceKm: 330, reference: 2024.04 },
        { city: 'Euclides da Cunha', distanceKm: 320, reference: 2137.61 },
        { city: 'Aracaju', distanceKm: 300, reference: 1861.74 },
        { city: 'Itacaré', distanceKm: 380, reference: 2587.38 },
        { city: 'Senhor do Bonfim', distanceKm: 370, reference: 2446.23 },
        { city: 'Jequié', distanceKm: 360, reference: 2323.87 },
        { city: 'Capim Grosso', distanceKm: 270, reference: 1893.70 },
        { city: 'Itaberaba', distanceKm: 270, reference: 1893.79 },
        { city: 'Alagoinhas', distanceKm: 120, reference: 651.04 },
        { city: 'Feira de Santana', distanceKm: 120, reference: 661.33 },
        { city: 'Cachoeira', distanceKm: 115, reference: 668.18 },
        { city: 'Candeias', distanceKm: 50, reference: 291.94 }
    ];

    const interiorCepPrefixToCity = {
        '563': 'Petrolina',
        '456': 'Ilhéus',
        '469': 'Lençóis',
        '486': 'Paulo Afonso',
        '447': 'Jacobina',
        '485': 'Euclides da Cunha',
        '490': 'Aracaju',
        '455': 'Itacaré',
        '489': 'Senhor do Bonfim',
        '452': 'Jequié',
        '446': 'Capim Grosso',
        '468': 'Itaberaba',
        '480': 'Alagoinhas',
        '440': 'Feira de Santana',
        '443': 'Cachoeira',
        '438': 'Candeias'
    };

    function extractCepDigits(value) {
        const digits = String(value || '').replace(/[^\d]/g, '');
        if (digits.length < 8) return '';
        return digits.slice(0, 8);
    }

    function cityFromCep(value) {
        const cep = extractCepDigits(value);
        if (!cep) return '';
        const prefix3 = cep.slice(0, 3);
        return interiorCepPrefixToCity[prefix3] || '';
    }

    function ensureInteriorPricePairs() {
        if (!Calc || typeof Calc.discountedFareFromReference !== 'function' || typeof Calc.interiorDiscountRateFromDistance !== 'function') return;
        for (let i = 0; i < interiorRoutesConfig.length; i++) {
            const item = interiorRoutesConfig[i];
            const rate = Calc.interiorDiscountRateFromDistance(item.distanceKm);
            const pair = Calc.discountedFareFromReference(item.reference, rate);
            if (pair && pair.reference && pair.promo) {
                destinationPricePairs[item.city] = { reference: pair.reference, promo: pair.promo, rate: pair.rate, distanceKm: item.distanceKm };
            }
        }
    }

    ensureInteriorPricePairs();

    const supplementalCatalogItems = [
        {
            id: 'hotel-widhan',
            title: 'Widhan',
            description: 'Hotel prático para chegadas rápidas na região do aeroporto.',
            basePrice: 60,
            availability: 'Atendimento 24h',
            location: 'São Cristóvão',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Hospedagem próxima ao aeroporto com embarque rápido e atendimento ágil.'
        },
        {
            id: 'hotel-best-western',
            title: 'Best Western',
            description: 'Hospedagem confortável com fácil acesso ao terminal.',
            basePrice: 60,
            availability: 'Atendimento 24h',
            location: 'Lauro de Freitas',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Opção indicada para quem quer sair do aeroporto e chegar ao hotel sem filas.'
        },
        {
            id: 'hotel-catussaba',
            title: 'Catussaba',
            description: 'Transfer antecipado para uma das hospedagens mais procuradas da região.',
            basePrice: 60,
            availability: 'Atendimento 24h',
            location: 'Itapuã',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Chegada prática e confortável para hóspedes que desembarcam em Salvador.'
        },
        {
            id: 'hotel-gran-stela-maris',
            title: 'Gran Stela Maris',
            description: 'Traslado com embarque direto para a orla próxima ao aeroporto.',
            basePrice: 60,
            availability: 'Atendimento 24h',
            location: 'Stella Maris',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Percurso curto, seguro e confortável para quem vai se hospedar em Stella Maris.'
        },
        {
            id: 'hotel-deville',
            title: 'Deville',
            description: 'Recepção profissional e tarifa confirmada antes do desembarque.',
            basePrice: 60,
            availability: 'Atendimento 24h',
            location: 'Itapuã',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Atendimento pensado para hóspedes que querem evitar o valor cheio do box.'
        },
        {
            id: 'hotel-ibis-rio-vermelho',
            title: 'Ibis Rio Vermelho',
            description: 'Rota direta para a região boêmia com preço fechado antecipadamente.',
            basePrice: 120,
            availability: 'Atendimento 24h',
            location: 'Rio Vermelho',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Traslado indicado para hóspedes do Rio Vermelho com chegada monitorada.'
        },
        {
            id: 'hotel-mercury-rio-vermelho',
            title: 'Mercury Rio Vermelho',
            description: 'Transfer privativo para uma chegada confortável à beira-mar.',
            basePrice: 120,
            availability: 'Atendimento 24h',
            location: 'Rio Vermelho',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Ideal para quem quer sair do aeroporto com motorista aguardando no desembarque.'
        },
        {
            id: 'hotel-feras',
            title: 'Feras',
            description: 'Atendimento para hospedagem no centro com deslocamento seguro.',
            basePrice: 140,
            availability: 'Atendimento 24h',
            location: 'Centro Histórico',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Trajeto prático até a região central com tarifa promocional agendada.'
        },
        {
            id: 'hotel-fasano',
            title: 'Fasano',
            description: 'Serviço para hóspedes que buscam uma chegada mais exclusiva.',
            basePrice: 140,
            availability: 'Atendimento 24h',
            location: 'Centro Histórico',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Transfer executivo com chegada organizada ao centro de Salvador.'
        },
        {
            id: 'hotel-wish',
            title: 'Wish Hotel',
            description: 'Rota otimizada do aeroporto para a região central da cidade.',
            basePrice: 140,
            availability: 'Atendimento 24h',
            location: 'Campo Grande',
            type: 'hotel',
            category: 'Hotel parceiro',
            longDescription: 'Chegada tranquila para hóspedes que preferem reservar com antecedência.'
        },
        {
            id: 'tour-completo-varias-paradas',
            title: 'Passeio Completo Várias paradas',
            description: 'City Tour Salvador: cultura, história e sabores inesquecíveis! 🌊✨',
            basePrice: 600,
            availability: 'Sob consulta',
            location: 'Salvador',
            departure: 'Saída: Salvador',
            duration: 'Dia inteiro (roteiro completo)',
            hours: 'Horários sob agendamento',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Agendamento antecipado • 1 a 4 passageiros • Paradas planejadas',
            longDescription: `City Tour Salvador: cultura, história e sabores inesquecíveis! 🌊✨<br><br>
Prepare-se para um passeio completo pelos encantos de Salvador!<br><br>
Um roteiro pensado pra você viver o melhor da cidade com conforto, segurança e no seu tempo.<br><br>
Começamos pelo icônico Farol da Barra, seguimos para o tradicional Mercado Modelo e exploramos as cores e a história do Pelourinho.<br><br>
A experiência continua com uma visita à famosa Igreja do Senhor do Bonfim, passando pelo Forte de Monte Serrat (Boa Viagem) e pela charmosa Orla da Ribeira.<br><br>
E claro, uma parada deliciosa na tradicional Sorveteria da Ribeira 🍦😋<br><br>
Encerramos com emoção no Memorial Santa Dulce dos Pobres, além de contemplar o famoso Elevador Lacerda e diversas igrejas históricas da cidade.<br><br>
Um passeio completo, cheio de história, fé, cultura e sabores — tudo com conforto e tranquilidade! 😎🚖`
        },
        {
            id: 'tour-salvador-5-paradas',
            title: 'Passeio Salvador - 5 Paradas',
            description: 'City Tour Salvador: tradição, fé e paisagens incríveis! 🌊✨',
            basePrice: 400,
            availability: 'Sob consulta',
            location: 'Salvador',
            departure: 'Saída: Salvador',
            duration: 'Meio período (5 paradas)',
            hours: 'Horários sob agendamento',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Agendamento antecipado • 1 a 4 passageiros • Roteiro em 5 paradas',
            longDescription: `City Tour Salvador: tradição, fé e paisagens incríveis! 🌊✨<br><br>
Prepare-se para descobrir o melhor de Salvador em um passeio cheio de história e cultura!<br><br>
Começamos pela charmosa região da Barra, com suas paisagens deslumbrantes, seguindo para o coração histórico no Pelourinho.<br><br>
Depois, uma parada no icônico Elevador Lacerda, conectando a cidade alta e baixa, e visita ao tradicional Mercado Modelo.<br><br>
O passeio continua com visitas a igrejas históricas que contam a rica herança cultural da cidade, finalizando com um momento especial no Dique do Tororó (Lago dos Orixás), um dos cartões-postais mais marcantes de Salvador.<br><br>
Um tour completo para viver Salvador em cada detalhe — com conforto, tranquilidade e muita história! 😎🚖`
        },
        {
            id: 'tour-city-panoramico',
            title: 'City Tour Panorâmico (3 paradas)',
            description: 'Passeio pelo coração de Salvador! 🌊🏛️',
            basePrice: 300,
            availability: 'Sob consulta',
            location: 'Salvador',
            departure: 'Saída: Salvador',
            duration: 'Roteiro (3 paradas)',
            hours: 'Horários sob agendamento',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Agendamento antecipado • 1 a 4 passageiros • Paradas: Pelourinho, Elevador Lacerda, Mercado Modelo',
            longDescription: `Passeio pelo coração de Salvador! 🌊🏛️<br><br>
Explore os pontos mais icônicos da cidade em um roteiro cheio de história, cultura e charme!<br><br>
Caminhe pelas ruas coloridas do Pelourinho, desça pelo famoso Elevador Lacerda e finalize no tradicional Mercado Modelo, repleto de artesanato, sabores e cultura baiana.<br><br>
Um passeio perfeito pra quem quer sentir a essência de Salvador de forma leve e inesquecível!<br><br>
Viva a história, sinta a energia e aproveite cada momento! 😎🌴`
        },
        {
            id: 'tour-ilhas-dos-frades',
            title: 'Passeios Exclusivo Ilhas dos Frades e Piscinas Naturais',
            description: 'Barco exclusivo + volta pela ilha + piscinas naturais de Paramana. 🌴✨',
            basePrice: 1000,
            availability: 'Sob consulta',
            location: 'Ilha dos Frades (Baía de Todos-os-Santos)',
            departure: 'Saída: Salvador → Madre de Deus',
            duration: 'Dia inteiro (deslocamento ~1h20)',
            hours: 'Horários sob agendamento',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Agendamento antecipado • 1 a 4 passageiros • Passeio de barco (sob disponibilidade)',
            longDescription: `Saindo de Salvador em direção à cidade de Madre de Deus, de lá pegamos um barco exclusivo que fará uma volta pela ilha, passando por muitas outras pequenas ilhas.<br><br>
A Ilha dos Frades é um paraíso ecológico com formato de estrela, famoso por suas águas cristalinas, mornas e praias com o selo Bandeira Azul, como a Ponta de Nossa Senhora de Guadalupe. A ilha oferece natureza exuberante, trilhas, história e gastronomia local.<br><br>
As piscinas naturais de Paramana, localizadas na Ilha dos Frades, são formadas por bancos de areia que criam áreas de águas cristalinas, mornas e calmas no meio do mar. O local é comparado ao Caribe devido à transparência da água e à presença de diversos peixinhos coloridos.`
        },
        {
            id: 'tour-litoral',
            title: 'Passeio Litoral - Praia do Forte - Imbassaí - Guarajuba',
            description: 'Praia do Forte: natureza, história e experiências inesquecíveis! 🌊✨',
            basePrice: 700,
            availability: 'Sob consulta',
            location: 'Litoral Norte (Praia do Forte, Imbassaí, Guarajuba)',
            departure: 'Saída: Salvador',
            duration: 'Dia inteiro (roteiro completo)',
            hours: 'Horários sob agendamento',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Agendamento antecipado • 1 a 4 passageiros • Paradas conforme roteiro',
            longDescription: `Praia do Forte: natureza, história e experiências inesquecíveis! 🌊✨<br><br>
Descubra um dos destinos mais encantadores da Bahia com um passeio completo pela charmosa Praia do Forte!<br><br>
🌿 Natureza e conservação<br>
Conheça o Projeto Tamar, referência na proteção das tartarugas marinhas, com tanques de observação e muita informação.<br>
Visite também o Espaço Baleia Jubarte, dedicado às baleias que visitam o litoral baiano.<br><br>
🏛️ História e cultura<br>
Explore as ruínas do Castelo Garcia d'Ávila, uma das primeiras grandes construções portuguesas no Brasil.<br>
Passeie pela charmosa vila e conheça a icônica Igreja de São Francisco de Assis, à beira-mar.<br><br>
🛍️ Vila charmosa<br>
A vila da Praia do Forte encanta com sua rua principal cheia de lojas, artesanato e o melhor da gastronomia baiana.<br><br>
🚴‍♂️ Aventura e paisagens naturais<br>
Aventure-se na Reserva Ecológica de Sapiranga com trilhas, passeios de buggy ou bicicleta e banhos de rio.<br>
Explore o Rio Pojuca em passeios de barco ou caiaque.<br>
E não deixe de conhecer a linda Praia de Imbassaí, onde o rio encontra o mar.<br><br>
Um passeio completo para relaxar, explorar e se encantar! 😎🌴<br><br>
📩 Consulte valores e agende seu passeio!`
        },
        {
            id: 'tour-escuna-ilha-dos-frades',
            title: 'Passeio de Escuna na Ilha dos Frades',
            description: 'Passeio de escuna pelas ilhas: música, frutas e paradas paradisíacas. 🌴✨ (R$ 160 por pessoa)',
            basePrice: 160,
            availability: 'Sob consulta',
            location: 'Baía de Todos os Santos (Ilha dos Frades + Itaparica)',
            departure: 'Terminal Náutico',
            duration: 'Dia inteiro (navegação + paradas)',
            hours: 'Saída 08:00 • Retorno 17:20',
            type: 'tour',
            category: 'Passeio Turístico',
            requirements: 'Taxa ambiental Ilha dos Frades: R$ 35,00 • Taxa de embarque Terminal Náutico: R$ 20,00 (pagamento no local)',
            longDescription: `Passeio de Escuna pelas Ilhas: um dia inesquecível na Baía de Todos os Santos! 🌴✨<br><br>
Saída às 08:00 com retorno previsto para 17:20, em um dia completo de lazer, natureza e muita diversão!<br><br>
A bordo de uma escuna equipada com todos os itens de segurança, serviço de bar, banda de samba ao vivo e rodada de frutas 🍉🎶, você navega por aproximadamente 1h30 até a encantadora Ilha dos Frades.<br><br>
🏝️ Ilha dos Frades<br>
Primeira ilha do Nordeste com selo internacional “Bandeira Azul”, conhecida por suas águas cristalinas e natureza preservada.<br>
Tempo livre de aproximadamente 3 horas para banho de mar e exploração, incluindo a charmosa Ponta de Nossa Senhora de Guadalupe.<br><br>
Seguimos então por cerca de 40 minutos até a Ilha de Itaparica, a maior ilha da Baía de Todos os Santos.<br><br>
🌊 Ilha de Itaparica<br>
Desembarque em apoio com botes menores para curtir um restaurante típico à beira-mar, com redes para relaxar e aproveitar o clima local.<br>
Tempo livre de aproximadamente 2 horas para descanso, banho e almoço (opcional).<br><br>
Retorno para Salvador com navegação de aproximadamente 1h10, fechando o dia com muito conforto e boas lembranças.<br><br>
⚠️ Informações importantes:<br>
• Taxa ambiental na Ilha dos Frades: R$ 35,00<br>
• Taxa de embarque no Terminal Náutico: R$ 20,00<br>
(Valores não inclusos no passeio – pagamento no local)<br><br>
Um dia perfeito entre ilhas paradisíacas, música e paisagens incríveis! 😎🌴🚤<br><br>
📩 Consulte valores e garanta seu lugar!`
        }
    ];

    function normalizeLookup(value) {
        const raw = String(value || '');
        const normalized = raw.normalize ? raw.normalize('NFD') : raw;
        return normalized.replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function slugify(value) {
        const raw = String(value || '').toLowerCase();
        const normalized = raw.normalize ? raw.normalize('NFD') : raw;
        const stripped = normalized.replace(/[\u0300-\u036f]/g, '');
        return stripped.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    function getPricePairForName(name) {
        const cepCity = cityFromCep(name);
        if (cepCity && destinationPricePairs[cepCity]) return destinationPricePairs[cepCity];
        const normalizedName = normalizeLookup(name);
        if (!normalizedName) return destinationPricePairs.Default;
        const keys = Object.keys(destinationPricePairs);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const normalizedKey = normalizeLookup(key);
            if (
                normalizedName === normalizedKey ||
                normalizedName.includes(normalizedKey) ||
                normalizedKey.includes(normalizedName)
            ) {
                return destinationPricePairs[key];
            }
        }
        return destinationPricePairs.Default;
    }

    let currentDestination = '';
    let selectedDates = [];
    let fpInstance = null; // Flatpickr instance
    let scheduleFpInstance = null;
    let scheduleSelectedDates = [];
    const sharedSelection = {
        guests: 0,
        selectedDates: []
    };

    // --- Elementos do DOM ---
    const modal = document.getElementById('booking-modal');
    const closeModalBtn = document.querySelector('#booking-modal .close-modal');
    const modalTitle = document.getElementById('modal-destination-title');
    const bookingForm = document.getElementById('booking-form');
    const dateInput = document.getElementById('booking-date');
    const bookingTimeContainer = document.getElementById('booking-time-container');
    const bookingTimeInput = document.getElementById('booking-time');
    const bookingHotelInfoEl = document.getElementById('booking-hotel-info');
    const bookingTripRadios = Array.from(document.querySelectorAll('input[name="booking-trip"]'));
    const bookingPickupContainer = document.getElementById('booking-pickup-container');
    const bookingPickupInput = document.getElementById('booking-pickup-address');
    const bookingUseLocationBtn = document.getElementById('booking-use-location');
    const bookingAddressesDatalist = document.getElementById('booking-addresses');
    const bookingPassengersInput = document.getElementById('booking-passengers');
    const bookingPhoneInput = document.getElementById('booking-phone');
    const bookingPhoneError = document.getElementById('booking-phone-error');
    const dailyPriceEl = document.getElementById('daily-price');
    const totalPriceEl = document.getElementById('total-price');
    const toast = document.getElementById('toast');
    const scheduleModal = document.getElementById('sa-modal');
    const scheduleCloseModalBtn = document.getElementById('sa-close');
    const scheduleDialog = scheduleModal ? scheduleModal.querySelector('.sa-modal__dialog') : null;
    const scheduleForm = document.getElementById('sa-form');
    const scheduleTripRadios = Array.from(document.querySelectorAll('input[name="sa-trip"]'));
    const scheduleDestinationGroup = document.getElementById('sa-destination-group');
    const scheduleDestinationTypeSelect = document.getElementById('sa-destination-type');
    const scheduleDestinationOtherGroup = document.getElementById('sa-destination-other-group');
    const scheduleDestinationOtherInput = document.getElementById('sa-destination-other');
    const scheduleUseLocationBtn = document.getElementById('sa-use-location');
    const scheduleHotelContainer = document.getElementById('sa-hotel-group');
    const scheduleHotelSelect = document.getElementById('sa-hotel');
    const scheduleHotelError = document.getElementById('sa-hotel-error');
    const scheduleOriginGroup = document.getElementById('sa-origin-group');
    const scheduleOriginInput = document.getElementById('sa-origin');
    const scheduleOriginUseLocationBtn = document.getElementById('sa-origin-use-location');
    const scheduleAddressesDatalist = document.getElementById('sa-addresses');
    const scheduleDateInput = document.getElementById('sa-date');
    const scheduleTimeContainer = document.getElementById('sa-time-group');
    const scheduleTimeInput = document.getElementById('sa-time');
    const schedulePassengersInput = document.getElementById('sa-passengers');
    const scheduleFirstNameInput = document.getElementById('sa-first-name');
    const scheduleLastNameInput = document.getElementById('sa-last-name');
    const schedulePhoneInput = document.getElementById('sa-phone');
    const schedulePhoneError = document.getElementById('sa-phone-error');
    const scheduleTotalPriceEl = document.getElementById('sa-total-price');
    const guestsSelect = bookingPassengersInput || { value: '', addEventListener() {} };
    const customGuestsContainer = {
        style: {},
        classList: { add() {}, remove() {} }
    };
    const customGuestsInput = {
        value: '',
        style: {},
        addEventListener() {},
        setAttribute() {},
        removeAttribute() {},
        focus() {}
    };
    const aboutLink = document.getElementById('about-link');
    const leoModal = document.getElementById('leo-modal');
    const leoCloseBtn = leoModal ? leoModal.querySelector('.leo-fechar') : null;
    const detailsModal = document.getElementById('details-modal');
    let scheduleHotelData = null;
    let bookingTripType = 'AIRPORT_TO_DESTINATION';
    let bookingOriginalDestination = '';
    let scheduleTripType = 'AIRPORT_TO_DESTINATION';
    let catalogData = [];

    function buildTimeSlotGroups() {
        return [
            { label: 'Madrugada', startHour: 0, endHour: 5 },
            { label: 'Manhã', startHour: 6, endHour: 11 },
            { label: 'Tarde', startHour: 12, endHour: 17 },
            { label: 'Noite', startHour: 18, endHour: 23 }
        ];
    }

    function populateTimeOptions(selectEl) {
        if (!selectEl) return;
        const currentValue = selectEl.value || '';
        selectEl.innerHTML = '<option value="">Selecione um horário</option>';
        const groups = buildTimeSlotGroups();
        for (let g = 0; g < groups.length; g++) {
            const group = groups[g];
            const optgroup = document.createElement('optgroup');
            optgroup.label = group.label;
            for (let hour = group.startHour; hour <= group.endHour; hour++) {
                for (let minute = 0; minute < 60; minute += 30) {
                    const hh = String(hour).padStart(2, '0');
                    const mm = String(minute).padStart(2, '0');
                    const value = `${hh}:${mm}`;
                    const option = document.createElement('option');
                    option.value = value;
                    option.textContent = value;
                    optgroup.appendChild(option);
                }
            }
            selectEl.appendChild(optgroup);
        }
        if (currentValue) selectEl.value = currentValue;
    }

    populateTimeOptions(bookingTimeInput);
    populateTimeOptions(scheduleTimeInput);

    function initSelectFocusCleanup(selectEl) {
        if (!selectEl) return;
        selectEl.addEventListener('pointerdown', function() {
            selectEl.dataset.pointerIntent = 'true';
        });
        selectEl.addEventListener('keydown', function() {
            selectEl.dataset.pointerIntent = 'false';
        });
        selectEl.addEventListener('change', function() {
            if (selectEl.dataset.pointerIntent !== 'true') return;
            window.setTimeout(function() {
                if (document.activeElement === selectEl) {
                    selectEl.blur();
                }
            }, 0);
        });
    }

    initSelectFocusCleanup(bookingTimeInput);
    initSelectFocusCleanup(scheduleTimeInput);

    function fillDatalist(datalistEl, values) {
        if (!datalistEl) return;
        const list = Array.isArray(values) ? values : [];
        datalistEl.innerHTML = list.map((v) => `<option value="${escapeHtml(v)}"></option>`).join('');
    }

    function setElementVisibility(el, isVisible) {
        if (!el || !el.style) return;
        el.style.display = isVisible ? 'block' : 'none';
        el.setAttribute('aria-hidden', String(!isVisible));
    }

    function hydrateAddressInputs() {
        return getRegisteredAddresses()
            .then((addresses) => {
                fillDatalist(bookingAddressesDatalist, addresses);
                fillDatalist(scheduleAddressesDatalist, addresses);
                return addresses;
            })
            .catch(() => {
                const addresses = getDefaultRegisteredAddresses();
                fillDatalist(bookingAddressesDatalist, addresses);
                fillDatalist(scheduleAddressesDatalist, addresses);
                return addresses;
            });
    }

    function useGeolocationIntoInput(inputEl) {
        if (!inputEl) return;
        if (!navigator || !navigator.geolocation) {
            showToast('Geolocalização indisponível neste dispositivo.', true);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            function(pos) {
                const lat = pos && pos.coords ? pos.coords.latitude : null;
                const lng = pos && pos.coords ? pos.coords.longitude : null;
                if (typeof lat !== 'number' || typeof lng !== 'number') {
                    showToast('Não foi possível obter a localização.', true);
                    return;
                }
                inputEl.value = `https://maps.google.com/?q=${lat},${lng}`;
                showToast('Localização preenchida.', false);
                inputEl.focus();
            },
            function() {
                showToast('Permissão de localização negada.', true);
            },
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
        );
    }

    if (bookingUseLocationBtn && bookingPickupInput) {
        bookingUseLocationBtn.addEventListener('click', function() {
            useGeolocationIntoInput(bookingPickupInput);
        });
    }
    if (scheduleUseLocationBtn && scheduleDestinationOtherInput) {
        scheduleUseLocationBtn.addEventListener('click', function() {
            useGeolocationIntoInput(scheduleDestinationOtherInput);
        });
    }
    if (scheduleOriginUseLocationBtn && scheduleOriginInput) {
        scheduleOriginUseLocationBtn.addEventListener('click', function() {
            useGeolocationIntoInput(scheduleOriginInput);
        });
    }

    function getRadioValue(radios, fallback) {
        const list = Array.isArray(radios) ? radios : [];
        for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (r && r.checked) return r.value;
        }
        return fallback;
    }

    function setRadioValue(radios, value) {
        const list = Array.isArray(radios) ? radios : [];
        for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (!r) continue;
            r.checked = r.value === value;
        }
    }

    function readStoredValue(key, fallback) {
        try {
            const raw = window.localStorage ? window.localStorage.getItem(key) : '';
            return raw ? String(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function storeValue(key, value) {
        try {
            if (!window.localStorage) return;
            window.localStorage.setItem(key, String(value || ''));
        } catch (e) {}
    }

    function setBookingTripType(nextType) {
        bookingTripType = nextType === 'CURRENT_TO_AIRPORT' ? 'CURRENT_TO_AIRPORT' : 'AIRPORT_TO_DESTINATION';
        const isCurrentToAirport = bookingTripType === 'CURRENT_TO_AIRPORT';
        if (bookingPickupContainer) {
            setElementVisibility(bookingPickupContainer, isCurrentToAirport);
        }
        if (bookingPickupInput) bookingPickupInput.required = isCurrentToAirport;

        if (isCurrentToAirport) {
            if (!bookingOriginalDestination) bookingOriginalDestination = currentDestination;
            currentDestination = AIRPORT_LABEL;
        } else if (bookingOriginalDestination) {
            currentDestination = bookingOriginalDestination;
        }

        if (modalTitle) {
            modalTitle.textContent = currentDestination || 'Destino Selecionado';
        }

        const basePair = getPricePairForName(currentDestination);
        if (dailyPriceEl) {
            if (isCurrentToAirport) {
                dailyPriceEl.textContent = 'A combinar';
            } else {
                dailyPriceEl.innerHTML = renderPriceDualFromPair(basePair.reference, basePair.promo, true);
            }
        }
        updateTotal(destinationPrices[currentDestination] || destinationPrices['Default']);
    }

    function setScheduleTripType(nextType) {
        scheduleTripType = nextType === 'CURRENT_TO_AIRPORT' ? 'CURRENT_TO_AIRPORT' : 'AIRPORT_TO_DESTINATION';
        const isCurrentToAirport = scheduleTripType === 'CURRENT_TO_AIRPORT';

        if (scheduleOriginGroup) setElementVisibility(scheduleOriginGroup, isCurrentToAirport);
        if (scheduleOriginInput) scheduleOriginInput.required = isCurrentToAirport;
        if (!isCurrentToAirport && scheduleOriginInput) scheduleOriginInput.value = '';

        if (scheduleDestinationGroup) setElementVisibility(scheduleDestinationGroup, !isCurrentToAirport);
        if (scheduleDestinationTypeSelect) scheduleDestinationTypeSelect.required = !isCurrentToAirport;

        if (isCurrentToAirport) {
            if (scheduleDestinationTypeSelect) scheduleDestinationTypeSelect.value = '';
            if (scheduleDestinationOtherGroup) setElementVisibility(scheduleDestinationOtherGroup, false);
            if (scheduleDestinationOtherInput) {
                scheduleDestinationOtherInput.required = false;
                scheduleDestinationOtherInput.value = '';
            }
            if (scheduleHotelContainer && scheduleHotelSelect) {
                setElementVisibility(scheduleHotelContainer, false);
                scheduleHotelSelect.required = false;
                scheduleHotelSelect.value = '';
            }
            if (scheduleHotelError) scheduleHotelError.textContent = '';
            scheduleHotelData = null;
        }

        updateScheduleResults();
    }

    if (bookingTripRadios.length) {
        const savedBookingTrip = readStoredValue('zap_booking_trip_type', 'AIRPORT_TO_DESTINATION');
        setRadioValue(bookingTripRadios, savedBookingTrip);
        for (let i = 0; i < bookingTripRadios.length; i++) {
            bookingTripRadios[i].addEventListener('change', function() {
                const value = getRadioValue(bookingTripRadios, 'AIRPORT_TO_DESTINATION');
                storeValue('zap_booking_trip_type', value);
                setBookingTripType(value);
            });
        }
        setBookingTripType(getRadioValue(bookingTripRadios, 'AIRPORT_TO_DESTINATION'));
    }

    if (scheduleTripRadios.length) {
        const savedScheduleTrip = readStoredValue('zap_sa_trip_type', 'AIRPORT_TO_DESTINATION');
        setRadioValue(scheduleTripRadios, savedScheduleTrip);
        for (let i = 0; i < scheduleTripRadios.length; i++) {
            scheduleTripRadios[i].addEventListener('change', function() {
                const value = getRadioValue(scheduleTripRadios, 'AIRPORT_TO_DESTINATION');
                storeValue('zap_sa_trip_type', value);
                setScheduleTripType(value);
            });
        }
        setScheduleTripType(getRadioValue(scheduleTripRadios, 'AIRPORT_TO_DESTINATION'));
    }

    function buildHotelInfoCardHtml(hotelItem) {
        if (!hotelItem) return '';
        const title = hotelItem.title || 'Hotel';
        const address = hotelItem.address || hotelItem.location || 'Salvador, BA';
        const hours = hotelItem.hours || hotelItem.availability || 'Sob consulta';
        const digits11 = String(phoneNumber || '').replace(/[^\d]/g, '').slice(-11);
        const contact = digits11 ? formatPhoneBR(digits11) : 'Sob consulta';

        const services = Array.isArray(hotelItem.amenities) && hotelItem.amenities.length
            ? hotelItem.amenities.slice(0, 6)
            : [
                hotelItem.category ? String(hotelItem.category) : '',
                hotelItem.availability ? String(hotelItem.availability) : '',
                hotelItem.description ? String(hotelItem.description) : ''
            ].map((s) => String(s || '').trim()).filter(Boolean).slice(0, 4);

        const servicesHtml = services.length
            ? `<div class="hotel-info-card__services"><div class="hotel-info-card__services-title">Serviços</div><ul>${services.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>`
            : '';

        return `
            <div class="hotel-info-card__title">${escapeHtml(title)}</div>
            <div class="hotel-info-card__grid">
                <div class="hotel-info-card__row"><i class="fas fa-location-dot" aria-hidden="true"></i><span><strong>Endereço:</strong> ${escapeHtml(address)}</span></div>
                <div class="hotel-info-card__row"><i class="fas fa-business-time" aria-hidden="true"></i><span><strong>Funcionamento:</strong> ${escapeHtml(hours)}</span></div>
                <div class="hotel-info-card__row"><i class="fab fa-whatsapp" aria-hidden="true"></i><span><strong>Contato:</strong> ${escapeHtml(contact)}</span></div>
            </div>
            ${servicesHtml}
        `.trim();
    }

    function setBookingHotelInfoOpen(isOpen) {
        if (!bookingHotelInfoEl) return;
        bookingHotelInfoEl.classList.toggle('is-open', Boolean(isOpen));
        bookingHotelInfoEl.setAttribute('aria-hidden', String(!isOpen));
    }

    function updateBookingHotelInfoCard() {
        if (!bookingHotelInfoEl) return;
        const timeValue = bookingTimeInput ? String(bookingTimeInput.value || '').trim() : '';
        const hasValidTime = /^\d{2}:\d{2}$/.test(timeValue);
        if (!hasValidTime) {
            bookingHotelInfoEl.innerHTML = '';
            setBookingHotelInfoOpen(false);
            return;
        }

        const hotel = (catalogData || []).find((x) =>
            x && x.type === 'hotel' && (x.title === currentDestination || x.destination === currentDestination)
        );
        if (!hotel) {
            bookingHotelInfoEl.innerHTML = '';
            setBookingHotelInfoOpen(false);
            return;
        }

        bookingHotelInfoEl.innerHTML = buildHotelInfoCardHtml(hotel);
        setBookingHotelInfoOpen(true);
    }

    if (bookingTimeInput) {
        bookingTimeInput.addEventListener('change', updateBookingHotelInfoCard);
    }

    function syncSummaryVisibility(card, isExpanded) {
        if (!card) return;
        const summary = card.querySelector('.transfer-card__summary');
        const summaryToggle = card.querySelector('.transfer-card__summary-toggle');
        if (summary) {
            summary.setAttribute('aria-hidden', String(!isExpanded));
        }
        if (summaryToggle) {
            summaryToggle.setAttribute('aria-expanded', String(isExpanded));
            const label = summaryToggle.querySelector('.transfer-card__summary-toggle-text');
            if (label) label.textContent = isExpanded ? 'Ocultar resumo' : 'Ver resumo';
        }
    }

    function initTransferCardInteractions() {
        const cards = document.querySelectorAll('.card--transfer-highlight');
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            const summaryToggle = card.querySelector('.transfer-card__summary-toggle');
            const accordion = card.querySelector('.transfer-card__accordion');
            const accordionToggle = card.querySelector('.transfer-card__accordion-toggle');
            const accordionPanel = card.querySelector('.transfer-card__accordion-panel');

            syncSummaryVisibility(card, false);

            if (summaryToggle) {
                summaryToggle.addEventListener('click', function() {
                    const isExpanded = card.classList.toggle('is-summary-open');
                    syncSummaryVisibility(card, isExpanded);
                });
            }

            if (accordion && accordionToggle && accordionPanel) {
                accordionPanel.setAttribute('aria-hidden', 'true');
                accordionToggle.addEventListener('click', function() {
                    const isExpanded = accordion.classList.toggle('is-open');
                    accordionToggle.setAttribute('aria-expanded', String(isExpanded));
                    accordionPanel.setAttribute('aria-hidden', String(!isExpanded));
                });
            }
        }
    }

    function initCardImageCarousels() {
        const carousels = document.querySelectorAll('.card-image--carousel');
        for (let i = 0; i < carousels.length; i++) {
            const carouselRoot = carousels[i];
            const slides = carouselRoot.querySelectorAll('.card-carousel__slide');
            const dots = carouselRoot.querySelectorAll('.card-carousel__dot');
            const intervalMs = Number(carouselRoot.getAttribute('data-carousel-interval')) || 3000;
            let activeIndex = 0;
            let timerId = null;

            if (slides.length <= 1) continue;

            function renderSlide(nextIndex) {
                activeIndex = nextIndex;
                for (let s = 0; s < slides.length; s++) {
                    slides[s].classList.toggle('is-active', s === activeIndex);
                }
                for (let d = 0; d < dots.length; d++) {
                    dots[d].classList.toggle('is-active', d === activeIndex);
                }
            }

            function startCarousel() {
                stopCarousel();
                timerId = window.setInterval(function() {
                    const nextIndex = (activeIndex + 1) % slides.length;
                    renderSlide(nextIndex);
                }, intervalMs);
            }

            function stopCarousel() {
                if (!timerId) return;
                window.clearInterval(timerId);
                timerId = null;
            }

            carouselRoot.addEventListener('mouseenter', stopCarousel);
            carouselRoot.addEventListener('mouseleave', startCarousel);
            carouselRoot.addEventListener('focusin', stopCarousel);
            carouselRoot.addEventListener('focusout', startCarousel);

            renderSlide(0);
            startCarousel();
        }
    }

    function isAnyAppModalOpen() {
        const bookingOpen = modal && modal.style.display === 'block';
        const detailsOpen = detailsModal && detailsModal.style.display === 'block';
        const leoOpen = leoModal && leoModal.classList.contains('is-open');
        return bookingOpen || detailsOpen || leoOpen;
    }

    const leoDialog = leoModal ? leoModal.querySelector('.leo-modal-conteudo') : null;
    const leoController = createLeoModalController({
        modalEl: leoModal,
        dialogEl: leoDialog,
        closeBtn: leoCloseBtn,
        bodyEl: document.body,
        isOtherModalOpen: function() {
            const bookingOpen = modal && modal.style.display === 'block';
            const detailsOpen = detailsModal && detailsModal.style.display === 'block';
            return bookingOpen || detailsOpen;
        },
        getActiveElement: function() {
            return document.activeElement;
        }
    });

    if (aboutLink) {
        aboutLink.addEventListener('click', function(e) {
            e.preventDefault();
            leoController.open();
        });
    }

    if (leoCloseBtn) {
        leoCloseBtn.addEventListener('click', leoController.close);
    }

    if (leoModal) {
        leoModal.addEventListener('click', leoController.onOverlayClick);
        leoModal.addEventListener('keydown', leoController.onKeyDown);
    }

    function extractCatalogCards() {
        const cards = Array.from(document.querySelectorAll('.cards-grid .card'));
        const items = [];
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            const titleEl = card.querySelector('.card-content h3');
            const descEl = card.querySelector('.card-content p');
            const imgEl = card.querySelector('.card-image img');
            const btnEl = card.querySelector('.whatsapp-btn');
            const locEl = card.querySelector('.location-tag');
            const explicitType = card.getAttribute('data-catalog-type') || '';

            const title = titleEl ? titleEl.textContent.trim() : '';
            const description = descEl ? descEl.textContent.trim() : '';
            const imageSrc = imgEl ? imgEl.getAttribute('src') : '';
            const imageAlt = imgEl ? imgEl.getAttribute('alt') : '';
            const destination = btnEl ? btnEl.getAttribute('data-destination') : '';
            const location = locEl ? locEl.textContent.trim() : '';

            if (!title) continue;

            const id = slugify(destination || title);
            const basePrice = destinationPrices[destination] || destinationPrices['Default'];
            const type = explicitType || (/hotel/i.test(title) ? 'hotel' : 'tour');

            items.push({
                id,
                title,
                description,
                imageSrc,
                imageAlt,
                destination,
                basePrice,
                availability: 'Sob consulta',
                location,
                type,
                duration: card.getAttribute('data-card-duration') || '',
                hours: card.getAttribute('data-card-hours') || '',
                departure: card.getAttribute('data-card-departure') || '',
                longDescription: card.getAttribute('data-card-long-description') || description
            });
        }
        return items;
    }

    catalogData = extractCatalogCards();
    for (let i = 0; i < supplementalCatalogItems.length; i++) {
        const item = supplementalCatalogItems[i];
        if (catalogData.some((existing) => existing.id === item.id)) continue;
        catalogData.push(item);
    }
    initTransferCardInteractions();
    initCardImageCarousels();
    if (rawCatalog && Array.isArray(catalogData)) {
        catalogData.length = 0;
        const mergedCatalog = [
            ...(Array.isArray(rawCatalog.airportHighlights) ? rawCatalog.airportHighlights : []),
            ...(Array.isArray(rawCatalog.tours) ? rawCatalog.tours : []),
            ...(Array.isArray(rawCatalog.hotels) ? rawCatalog.hotels : []),
            ...(Array.isArray(rawCatalog.transfers) ? rawCatalog.transfers : [])
        ];
        for (let i = 0; i < mergedCatalog.length; i++) {
            const item = mergedCatalog[i];
            const basePrice = Number(item.price || item.dailyRate || item.baseFare || 0);
            catalogData.push({
                id: item.id,
                title: item.title,
                description: item.description,
                imageSrc: item.image,
                imageAlt: item.imageAlt,
                destination: item.title,
                basePrice,
                availability: item.schedule || 'Sob consulta',
                location: item.location,
                type: item.type,
                category: item.category || '',
                dailyRate: item.dailyRate || 0,
                duration: item.duration || '',
                hours: item.schedule || '',
                departure: item.departure || '',
                amenities: Array.isArray(item.amenities) ? item.amenities.slice() : [],
                vehicle: item.vehicle || '',
                longDescription: item.longDescription || item.description
            });
            if (basePrice > 0) {
                destinationPrices[item.title] = basePrice;
            }
        }
    }

    const catalogContent = (function() {
        const map = {};
        function k(s) {
            return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/(^-|-$)/g, '');
        }
        function add(title, data) {
            map[k(title)] = data;
        }
        add('Hotel Catussaba', {
            longDescription: 'O Hotel Catussaba combina conforto, localização privilegiada e atendimento atencioso. Perfeito para quem busca tranquilidade com fácil acesso às principais praias e pontos turísticos de Salvador.',
            accommodationType: 'Suíte Superior',
            hours: 'Check-in 14h • Check-out 12h'
        });
        add('Gran Stela Maris', {
            longDescription: 'O Gran Stela Maris oferece uma experiência de hospedagem premium com ambientes modernos, gastronomia de alto nível e comodidades pensadas para o seu bem-estar.',
            accommodationType: 'Quarto Deluxe',
            hours: 'Check-in 14h • Check-out 12h'
        });
        add('Gran Palladium Resort', {
            longDescription: 'Do aeroporto direto para o descanso: seu traslado até o Gran Palladium Imbassaí já começa no clima das férias, com conforto, segurança e pontualidade. Pela Linha Verde, o caminho vira parte da experiência enquanto você relaxa e a gente cuida de tudo.',
            accommodationType: 'Resort All-Inclusive',
            duration: 'Percurso: 70 km • Duração: aproximadamente 1h20',
            hours: 'Atendimento 24h (sob agendamento)'
        });
        add('City Tour - Praia do Forte + Imbassaí + Castelo. Opcional passo de Buggy', {
            longDescription: 'Roteiro completo pelo Litoral Norte passando por Praia do Forte e Imbassaí, com paradas estratégicas para banho, fotos e vivências culturais. Opcional passeio de buggy para os aventureiros.',
            duration: 'Duração aproximada: 10h',
            hours: 'Saída 7h • Retorno 17h'
        });
        add('Morro de São Paulo', {
            longDescription: 'Uma escapada inesquecível a um dos destinos mais desejados da Bahia. Paisagens paradisíacas, águas transparentes e clima acolhedor.',
            duration: 'Bate-volta: 12h / Pernoite opcional',
            hours: 'Saídas combinadas'
        });
        add('Chapada Diamantina', {
            longDescription: 'Natureza exuberante, cachoeiras, grutas e trilhas cinematográficas. Um convite à contemplação e à aventura em cenários únicos.',
            duration: 'Roteiro sob medida (1 a 3 dias)',
            hours: 'Saídas combinadas'
        });
        add('Igreja do Bonfim', {
            longDescription: 'Visita cultural ao mais emblemático templo da fé baiana. História, tradição e as famosas fitinhas do Senhor do Bonfim.',
            duration: 'Duração aproximada: 3h',
            hours: 'Horários flexíveis'
        });
        return { map, key: k };
    })();
    if (catalogContent && catalogContent.map && Array.isArray(catalogData)) {
        for (let i = 0; i < catalogData.length; i++) {
            const item = catalogData[i];
            catalogContent.map[catalogContent.key(item.title)] = {
                longDescription: item.longDescription || item.description || 'Informacoes completas disponiveis no atendimento.',
                accommodationType: item.category || item.vehicle || '',
                duration: item.duration || item.departure || '',
                hours: item.hours || item.availability || ''
            };
        }
    }
    
    function clearSharedSelection() {
        if (Cleanup && typeof Cleanup.clearSharedSelection === 'function') {
            Cleanup.clearSharedSelection(sharedSelection);
            return;
        }
        sharedSelection.guests = 0;
        sharedSelection.selectedDates = [];
    }

    function resetBookingState() {
        if (bookingForm) bookingForm.reset();
        currentDestination = '';
        selectedDates = [];
        if (fpInstance) {
            try {
                fpInstance.destroy();
            } catch (e) {}
            fpInstance = null;
        }
        if (dateInput) dateInput.value = '';
        toggleTimeStep(bookingTimeContainer, bookingTimeInput, false);
        if (bookingTimeInput) {
            bookingTimeInput.value = '';
            bookingTimeInput.required = false;
        }
        if (bookingHotelInfoEl) {
            bookingHotelInfoEl.classList.remove('is-open');
            bookingHotelInfoEl.setAttribute('aria-hidden', 'true');
            bookingHotelInfoEl.innerHTML = '';
        }
        if (bookingPickupContainer) {
            bookingPickupContainer.style.display = 'none';
            bookingPickupContainer.setAttribute('aria-hidden', 'true');
        }
        if (bookingPickupInput) {
            bookingPickupInput.required = false;
            bookingPickupInput.value = '';
        }
        bookingTripType = 'AIRPORT_TO_DESTINATION';
        bookingOriginalDestination = '';
        if (totalPriceEl) totalPriceEl.innerHTML = renderPriceDualFromPair(0, 0);
        if (dailyPriceEl) dailyPriceEl.innerHTML = renderPriceDualFromPair(0, 0, true);
        clearSharedSelection();
    }

    function resetScheduleState() {
        if (scheduleForm) scheduleForm.reset();
        scheduleSelectedDates = [];
        scheduleHotelData = null;
        if (scheduleHotelError) scheduleHotelError.textContent = '';
        if (scheduleHotelContainer && scheduleHotelSelect) {
            setElementVisibility(scheduleHotelContainer, false);
            scheduleHotelSelect.required = false;
            scheduleHotelSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
        }
        if (scheduleDestinationOtherGroup) {
            setElementVisibility(scheduleDestinationOtherGroup, false);
        }
        if (scheduleDestinationOtherInput) {
            scheduleDestinationOtherInput.value = '';
            scheduleDestinationOtherInput.required = false;
        }
        if (scheduleDestinationTypeSelect) {
            scheduleDestinationTypeSelect.value = '';
        }
        if (scheduleOriginGroup) setElementVisibility(scheduleOriginGroup, false);
        if (scheduleOriginInput) {
            scheduleOriginInput.value = '';
            scheduleOriginInput.required = false;
        }
        if (scheduleDestinationGroup) setElementVisibility(scheduleDestinationGroup, true);
        if (schedulePhoneError) schedulePhoneError.textContent = '';
        if (schedulePhoneInput) schedulePhoneInput.setAttribute('aria-invalid', 'false');
        if (scheduleFpInstance) {
            try {
                scheduleFpInstance.destroy();
            } catch (e) {}
            scheduleFpInstance = null;
        }
        if (scheduleDateInput) scheduleDateInput.value = '';
        toggleTimeStep(scheduleTimeContainer, scheduleTimeInput, false);
        if (scheduleTimeInput) {
            scheduleTimeInput.value = '';
            scheduleTimeInput.required = false;
        }
        if (scheduleTotalPriceEl) scheduleTotalPriceEl.innerHTML = renderPriceDualFromPair(0, 0);
        clearSharedSelection();
    }

    function forceClearAll() {
        resetBookingState();
        resetScheduleState();
        if (modal) modal.style.display = 'none';
        if (scheduleModal) {
            scheduleModal.setAttribute('aria-hidden', 'true');
        }
        document.body.style.overflow = 'auto';
    }

    // --- Theme Toggle Logic ---
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = themeToggle ? themeToggle.querySelector('i') : null;
    const savedTheme = localStorage.getItem('theme');

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        if (!themeIcon) return;
        if (theme === 'dark') {
            themeIcon.classList.remove('fa-moon');
            themeIcon.classList.add('fa-sun');
        } else {
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon');
        }
        localStorage.setItem('theme', theme);
    }

    if (savedTheme) {
        applyTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        applyTheme('dark');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
        });
    }

    // --- Hero Slider Logic ---
    const slides = document.querySelectorAll('.slide');
    let currentSlide = 0;
    const slideInterval = 5000;

    function nextSlide() {
        if(slides.length > 0) {
            slides[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % slides.length;
            slides[currentSlide].classList.add('active');
        }
    }
    if(slides.length > 0) setInterval(nextSlide, slideInterval);

    // --- Header Scroll ---
    const header = document.querySelector('.header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) header.classList.add('scrolled');
        else header.classList.remove('scrolled');
    });

    // --- Mobile Menu ---
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const nav = document.querySelector('.nav');
    function setMobileNavOpen(isOpen) {
        if (!nav || !mobileMenuBtn) return;
        nav.classList.toggle('active', Boolean(isOpen));
        mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        const icon = mobileMenuBtn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars', !isOpen);
            icon.classList.toggle('fa-times', isOpen);
        }
        document.body.classList.toggle('nav-open', Boolean(isOpen));
        if (isOpen) {
            const firstLink = nav.querySelector('a, button');
            if (firstLink && typeof firstLink.focus === 'function') firstLink.focus();
        }
    }
    if (mobileMenuBtn && nav) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.addEventListener('click', () => setMobileNavOpen(!nav.classList.contains('active')));
        nav.addEventListener('click', (e) => {
            const link = e && e.target && e.target.closest ? e.target.closest('.nav-link') : null;
            if (link && nav.classList.contains('active')) setMobileNavOpen(false);
        });
        window.addEventListener('keydown', (e) => {
            if (!e || e.key !== 'Escape') return;
            if (nav.classList.contains('active')) setMobileNavOpen(false);
        });
    }

    // --- Modal Logic ---
    
    // Função para abrir o modal
    function openModal(destination) {
        // Reset form
        resetBookingState();

        currentDestination = destination || 'Passeio Personalizado';
        if (modalTitle) modalTitle.textContent = currentDestination;
        bookingOriginalDestination = currentDestination;
        if (bookingTripRadios.length) {
            setBookingTripType(getRadioValue(bookingTripRadios, 'AIRPORT_TO_DESTINATION'));
        }
        hydrateAddressInputs();
        
        // Configurar preço base
        function getBasePriceForName(name) {
            if (!name) return destinationPrices['Default'];
            if (destinationPrices[name]) return destinationPrices[name];
            const names = Object.keys(destinationPrices);
            for (let i = 0; i < names.length; i++) {
                const key = names[i];
                if (name.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(name.toLowerCase())) {
                    return destinationPrices[key];
                }
            }
            return destinationPrices['Default'];
        }
        const basePrice = getBasePriceForName(currentDestination);
        const basePair = getPricePairForName(currentDestination);
        if (dailyPriceEl) dailyPriceEl.innerHTML = renderPriceDualFromPair(basePair.reference, basePair.promo, true);

        // Inicializar/Atualizar Flatpickr
        if (typeof flatpickr === 'undefined') {
            console.error('Flatpickr library not loaded');
            alert('Erro ao carregar o calendário. Por favor, recarregue a página.');
            return;
        }

        try {
            if (fpInstance) {
                fpInstance.destroy();
            }

            if (dateInput) {
                fpInstance = flatpickr(dateInput, {
                    mode: "single",
                    dateFormat: "d/m/Y",
                    minDate: "today",
                    locale: "pt",
                    disableMobile: true,
                    onChange: function(selectedDatesArr, dateStr, instance) {
                        selectedDates = selectedDatesArr;
                        sharedSelection.selectedDates = Array.isArray(selectedDatesArr) ? selectedDatesArr.slice() : [];
                        toggleTimeStep(bookingTimeContainer, bookingTimeInput, selectedDatesArr.length > 0);
                        updateTotal(basePrice);
                    }
                });
                updateTotal(basePrice);
            }
        } catch (e) {
            console.error('Flatpickr init error:', e);
            alert('Erro ao inicializar o calendário.');
        }

        if (modal) {
            modal.style.display = "block";
            document.body.style.overflow = "hidden"; // Previne scroll no fundo
        }
    }

    // Função para fechar o modal
    function closeModal() {
        if (!modal) return;
        resetBookingState();
        modal.style.display = "none";
        document.body.style.overflow = "auto";
    }

    function validateSchedulePhone() {
        if (!schedulePhoneInput) return false;
        const digits = getDigits(schedulePhoneInput.value);
        const ok = digits.length === 10 || digits.length === 11;
        if (schedulePhoneError) {
            schedulePhoneError.textContent = ok ? '' : 'Digite um telefone válido (DDD + número).';
        }
        schedulePhoneInput.setAttribute('aria-invalid', String(!ok));
        return ok;
    }

    if (schedulePhoneInput) {
        schedulePhoneInput.addEventListener('input', function() {
            schedulePhoneInput.value = formatPhoneBR(schedulePhoneInput.value);
            validateSchedulePhone();
        });
        schedulePhoneInput.addEventListener('blur', validateSchedulePhone);
    }

    function updateScheduleResults() {
        if (!Calc) return;
        if (!scheduleTotalPriceEl) return;
        if (scheduleTripType === 'CURRENT_TO_AIRPORT') {
            scheduleTotalPriceEl.textContent = 'A combinar';
            return;
        }
        const guests = Calc.taxiPassengersFromInput(schedulePassengersInput ? schedulePassengersInput.value : '');
        if (!guests) {
            scheduleTotalPriceEl.innerHTML = renderPriceDualFromPair(0, 0);
            return;
        }
        const destinationType = scheduleDestinationTypeSelect ? String(scheduleDestinationTypeSelect.value || '').trim() : '';
        const targetName =
            scheduleTripType === 'CURRENT_TO_AIRPORT'
                ? AIRPORT_LABEL
                : destinationType === 'Hotel' && scheduleHotelData && scheduleHotelData.title
                    ? scheduleHotelData.title
                    : destinationType === 'Outro'
                        ? (scheduleDestinationOtherInput ? String(scheduleDestinationOtherInput.value || '').trim() : '')
                        : destinationType;
        const pair = getTotalPricePair(targetName, guests);
        scheduleTotalPriceEl.innerHTML = renderPriceDualFromPair(pair.reference, pair.promo);
    }

    function syncScheduleDestinationUi() {
        const destinationType = scheduleDestinationTypeSelect ? String(scheduleDestinationTypeSelect.value || '').trim() : '';
        const showOther = destinationType === 'Outro';
        const showHotel = destinationType === 'Hotel';

        if (scheduleDestinationOtherGroup) setElementVisibility(scheduleDestinationOtherGroup, showOther);
        if (scheduleDestinationOtherInput) scheduleDestinationOtherInput.required = Boolean(showOther);
        if (!showOther && scheduleDestinationOtherInput) scheduleDestinationOtherInput.value = '';

        if (scheduleHotelContainer && scheduleHotelSelect) {
            setElementVisibility(scheduleHotelContainer, showHotel);
            scheduleHotelSelect.required = Boolean(showHotel);
            if (!showHotel) {
                scheduleHotelSelect.value = '';
                scheduleHotelSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
                scheduleHotelData = null;
            }
        }

        if (showHotel && scheduleHotelSelect) {
            const hotels = (catalogData || []).filter((x) => x && x.type === 'hotel');
            scheduleHotelSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
            for (let i = 0; i < hotels.length; i++) {
                const item = hotels[i];
                const opt = document.createElement('option');
                opt.value = item.id;
                opt.textContent = item.title;
                scheduleHotelSelect.appendChild(opt);
            }
            scheduleHotelData = null;
        }

        if (scheduleHotelError) scheduleHotelError.textContent = '';
        updateScheduleResults();
    }

    function openScheduleModal() {
        if (modal && modal.style.display === 'block') {
            closeModal();
        }
        if (!scheduleModal) return;

        resetScheduleState();
        if (schedulePhoneError) schedulePhoneError.textContent = '';
        hydrateAddressInputs();
        if (scheduleTripRadios.length) {
            setScheduleTripType(getRadioValue(scheduleTripRadios, 'AIRPORT_TO_DESTINATION'));
        }
        syncScheduleDestinationUi();

        if (typeof flatpickr !== 'undefined') {
            try {
                if (scheduleFpInstance) scheduleFpInstance.destroy();
                if (scheduleDateInput) {
                    scheduleFpInstance = flatpickr(scheduleDateInput, {
                        mode: 'single',
                        dateFormat: 'd/m/Y',
                        minDate: 'today',
                        locale: 'pt',
                        disableMobile: true,
                        onChange: function(selectedDatesArr) {
                            scheduleSelectedDates = selectedDatesArr;
                            toggleTimeStep(scheduleTimeContainer, scheduleTimeInput, selectedDatesArr.length > 0);
                            updateScheduleResults();
                        }
                    });
                }
            } catch (e) {}
        }

        updateScheduleResults();
        scheduleModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (scheduleDialog) scheduleDialog.focus();
    }

    function closeScheduleModal() {
        if (!scheduleModal) return;
        resetScheduleState();
        scheduleModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = 'auto';
    }

    // Event Listeners do Modal
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (scheduleCloseModalBtn) scheduleCloseModalBtn.addEventListener('click', closeScheduleModal);

    if (schedulePassengersInput) {
        schedulePassengersInput.addEventListener('input', updateScheduleResults);
        schedulePassengersInput.addEventListener('change', updateScheduleResults);
    }

    if (scheduleDestinationTypeSelect) {
        scheduleDestinationTypeSelect.addEventListener('change', syncScheduleDestinationUi);
    }

    if (scheduleDestinationOtherInput) {
        scheduleDestinationOtherInput.addEventListener('input', updateScheduleResults);
        scheduleDestinationOtherInput.addEventListener('blur', updateScheduleResults);
    }

    if (scheduleHotelSelect) {
        scheduleHotelSelect.addEventListener('change', function() {
            if (scheduleHotelError) scheduleHotelError.textContent = '';
            const id = scheduleHotelSelect.value || '';
            const found = (catalogData || []).find((x) => x && x.id === id);
            if (!found) {
                scheduleHotelData = null;
                if (scheduleHotelError) scheduleHotelError.textContent = 'Dados do hotel indisponíveis. Selecione outro.';
                updateScheduleResults();
                return;
            }
            scheduleHotelData = found;
            updateScheduleResults();
        });
    }

    if (scheduleForm) {
        scheduleForm.addEventListener('submit', function(e) {
            e.preventDefault();

            if (!phoneNumber) {
                showToast('Número de WhatsApp inválido. Verifique a configuração.', true);
                return;
            }

            const tripType = getRadioValue(scheduleTripRadios, 'AIRPORT_TO_DESTINATION');
            const isCurrentToAirport = tripType === 'CURRENT_TO_AIRPORT';
            const originName = isCurrentToAirport
                ? (scheduleOriginInput ? String(scheduleOriginInput.value || '').trim() : '')
                : AIRPORT_LABEL;
            let destinationName = isCurrentToAirport ? AIRPORT_LABEL : '';

            if (isCurrentToAirport && !originName) {
                showToast('Informe seu local atual para continuar.', true);
                if (scheduleOriginInput) scheduleOriginInput.focus();
                return;
            }

            if (!isCurrentToAirport) {
                const destinationType = scheduleDestinationTypeSelect ? String(scheduleDestinationTypeSelect.value || '').trim() : '';
                if (!destinationType) {
                    showToast('Selecione o destino do agendamento.', true);
                    if (scheduleDestinationTypeSelect) scheduleDestinationTypeSelect.focus();
                    return;
                }
                if (destinationType === 'Hotel') {
                    if (!scheduleHotelData || !scheduleHotelData.title) {
                        showToast('Selecione um hotel para continuar.', true);
                        if (scheduleHotelError) scheduleHotelError.textContent = 'Selecione um hotel válido.';
                        if (scheduleHotelSelect) scheduleHotelSelect.focus();
                        return;
                    }
                    destinationName = scheduleHotelData.title;
                } else if (destinationType === 'Outro') {
                    const typed = scheduleDestinationOtherInput ? String(scheduleDestinationOtherInput.value || '').trim() : '';
                    if (!typed) {
                        showToast('Digite o destino para continuar.', true);
                        if (scheduleDestinationOtherInput) scheduleDestinationOtherInput.focus();
                        return;
                    }
                    destinationName = typed;
                } else {
                    destinationName = destinationType;
                }
            }
            storeValue('zap_last_trip_type', tripType);
            storeValue('zap_last_origin', originName);
            storeValue('zap_last_destination', destinationName);

            if (!scheduleSelectedDates || scheduleSelectedDates.length === 0) {
                showToast('Selecione pelo menos uma data.', true);
                return;
            }

            const scheduleTimeValue = scheduleTimeInput ? String(scheduleTimeInput.value || '').trim() : '';
            if (!scheduleTimeValue) {
                showToast('Selecione o horário do agendamento.', true);
                return;
            }

            const guests = Calc ? Calc.taxiPassengersFromInput(schedulePassengersInput ? schedulePassengersInput.value : '') : 0;
            if (!guests) {
                showToast('Informe a quantidade de passageiros (1 a 4).', true);
                return;
            }

            const firstName = scheduleFirstNameInput ? scheduleFirstNameInput.value.trim() : '';
            const lastName = scheduleLastNameInput ? scheduleLastNameInput.value.trim() : '';
            if (!firstName || !lastName) {
                showToast('Preencha nome e sobrenome.', true);
                return;
            }

            if (!validateSchedulePhone()) {
                showToast('Corrija o telefone para continuar.', true);
                if (schedulePhoneInput) schedulePhoneInput.focus();
                return;
            }

            const phone = schedulePhoneInput ? schedulePhoneInput.value.trim() : '';
            const datesStr = scheduleSelectedDates[0].toLocaleDateString('pt-BR');
            const scheduleTargetName = destinationName;
            const priceLine = tripType === 'CURRENT_TO_AIRPORT' ? '*Tarifa:* A combinar' : `*Tarifa:* ${formatReservationComparison(scheduleTargetName, guests)}`;
            const tripLines = buildTripLines(tripType, originName, destinationName);
            const headerLines = [tripLines.trip, tripLines.origin, tripLines.destination, priceLine].filter(Boolean).join('\n');

            const message = `
*AGENDAMENTO RÁPIDO* 📅
--------------------------------
${headerLines}
*Data:* ${datesStr}
*Horário:* ${scheduleTimeValue}
*Passageiros:* ${guests}
*Cliente:* ${firstName} ${lastName}
*Telefone:* ${phone}
--------------------------------
Olá! Gostaria de agendar com esses dados.
            `.trim();

            const url = buildWhatsAppUrl(message);
            const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
            if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
                showToast('Pop-up bloqueado. Permita pop-ups para abrir o WhatsApp.', true);
                return;
            }

            closeScheduleModal();
        });
    }
    
    window.addEventListener('beforeunload', forceClearAll);

    // Atualizar total quando mudar hóspedes
    guestsSelect.addEventListener('change', () => {
        const basePrice = destinationPrices[currentDestination] || destinationPrices['Default'];
        
        // Verifica se é personalizado
        if (guestsSelect.value === 'custom') {
            customGuestsContainer.style.display = 'block';
            setTimeout(() => customGuestsContainer.classList.add('show'), 10); // Animação
            customGuestsInput.setAttribute('required', 'true');
            customGuestsInput.focus();
            updateTotal(basePrice);
        } else {
            customGuestsContainer.classList.remove('show');
            setTimeout(() => customGuestsContainer.style.display = 'none', 300); // Espera animação
            customGuestsInput.removeAttribute('required');
            customGuestsInput.value = ''; // Limpa
            updateTotal(basePrice);
        }
    });

    // Atualizar total quando digitar número personalizado
    customGuestsInput.addEventListener('input', () => {
        const basePrice = destinationPrices[currentDestination] || destinationPrices['Default'];
        updateTotal(basePrice);
    });

    function updateTotal(basePrice) {
        const guests = Calc ? Calc.guestsFromBooking(guestsSelect.value, customGuestsInput.value) : 0;

        if (guestsSelect.value === 'custom') {
            if (guests > 0) customGuestsInput.style.borderColor = 'var(--primary-color)';
            else if (customGuestsInput.value !== '') customGuestsInput.style.borderColor = '#d32f2f';
        }

        if (Calc && typeof sharedSelection === 'object' && sharedSelection) {
            sharedSelection.guests = guests;
            sharedSelection.selectedDates = Array.isArray(selectedDates) ? selectedDates.slice() : [];
        }

        if (bookingTripType === 'CURRENT_TO_AIRPORT') {
            if (totalPriceEl) totalPriceEl.textContent = 'A combinar';
            return;
        }
        const pair = getTotalPricePair(currentDestination, guests);
        if (totalPriceEl) {
            totalPriceEl.innerHTML = renderPriceDualFromPair(pair.reference, pair.promo);
        }
    }

    // Interceptar cliques nos botões de reserva
    document.addEventListener('click', function(e) {
        const actionButton = e.target.closest('.whatsapp-btn');
        if (!actionButton) return;
        e.preventDefault();
        const destination = actionButton.getAttribute('data-destination');
        openModal(destination);
    });

    function buildWhatsAppUrl(message) {
        return buildWhatsAppUrlForPhone(phoneNumber, message);
    }

    function buildCatalogWhatsAppMessage(item) {
        const title = item && item.title ? String(item.title) : 'Serviço';
        const kind = item && item.type ? String(item.type) : 'transfer';
        const kindLabel = kind === 'hotel' ? 'Hospedagem / Transfer' : kind === 'tour' ? 'Passeio' : 'Transfer';
        const pair = getPricePairForName(title);
        const customPriceLines = [];
        if (item && item.packagePrice) customPriceLines.push(`*Preço real:* ${String(item.packagePrice)}`);
        if (item && item.taxiPrice) customPriceLines.push(`*Agendamento:* ${String(item.taxiPrice)}`);
        if (item && item.discountRate != null) {
            const pct = Math.round(Number(item.discountRate) * 100);
            if (Number.isFinite(pct) && pct > 0) customPriceLines.push(`*Desconto:* ${pct}% OFF`);
        }
        const priceLine = customPriceLines.length
            ? customPriceLines.join(' • ')
            : pair && pair.promo
                ? `*Tarifa (até 4 passageiros):* De ${formatCurrency(pair.reference)} por ${formatCurrency(pair.promo)}`
                : '*Tarifa (até 4 passageiros):* Sob consulta';

        const meta = [];
        if (item && item.departure) meta.push(`*Saída:* ${String(item.departure)}`);
        if (item && item.distance) meta.push(`*Distância:* ${String(item.distance)}`);
        if (item && item.duration) meta.push(`*Duração:* ${String(item.duration)}`);
        if (item && item.hours) meta.push(`*Horários:* ${String(item.hours)}`);

        return [
            `Olá! Quero informações para agendar o ${kindLabel} *${title}* via táxi.`,
            '',
            priceLine,
            ...(meta.length ? ['', ...meta] : []),
            '',
            'Pode me informar disponibilidade e como funciona o agendamento?'
        ].join('\n');
    }

    function buildCatalogWhatsAppHref(item) {
        if (!phoneNumber) return '#';
        return buildWhatsAppUrl(buildCatalogWhatsAppMessage(item));
    }

    document.addEventListener('click', function(e) {
        const direct = e.target.closest('.whatsapp-direct');
        if (!direct) return;
        if (phoneNumber) return;
        e.preventDefault();
        showToast('Número de WhatsApp inválido. Verifique a configuração.', true);
    });

    const scheduleNowBtn = document.getElementById('schedule-now');
    if (scheduleNowBtn) {
        scheduleNowBtn.addEventListener('click', function(e) {
            e.preventDefault();
            openScheduleModal();
        });
    }

    const contactBtn = document.getElementById('contact-whatsapp');
    if (contactBtn) {
        const message = 'Olá! Gostaria de informações sobre os passeios turísticos na Bahia. Pode me ajudar?';
        if (phoneNumber) {
            contactBtn.setAttribute('href', buildWhatsAppUrl(message));
            contactBtn.setAttribute('target', '_blank');
            contactBtn.setAttribute('rel', 'noopener noreferrer');
        }

        contactBtn.addEventListener('click', function(e) {
            if (!phoneNumber) {
                e.preventDefault();
                showToast('Número de WhatsApp inválido. Verifique a configuração.', true);
            }
        });
    }

    function formatPhoneBR(digits) {
        const d = String(digits || '').replace(/[^\d]/g, '').slice(0, 11);
        if (d.length <= 2) return d;
        const ddd = d.slice(0, 2);
        if (d.length <= 6) return `(${ddd}) ${d.slice(2)}`;
        if (d.length <= 10) return `(${ddd}) ${d.slice(2, 6)}-${d.slice(6)}`;
        return `(${ddd}) ${d.slice(2, 7)}-${d.slice(7)}`;
    }

    function getDigits(value) {
        return String(value || '').replace(/[^\d]/g, '');
    }

    function validateBookingPhone() {
        if (!bookingPhoneInput) return true;
        const digits = getDigits(bookingPhoneInput.value);
        const ok = digits.length === 10 || digits.length === 11;
        if (bookingPhoneError) {
            bookingPhoneError.textContent = ok ? '' : 'Digite um telefone válido (DDD + número).';
        }
        return ok;
    }

    if (bookingPhoneInput) {
        bookingPhoneInput.addEventListener('input', function() {
            bookingPhoneInput.value = formatPhoneBR(bookingPhoneInput.value);
            validateBookingPhone();
        });
        bookingPhoneInput.addEventListener('blur', validateBookingPhone);
    }

    const detailsCloseBtn = detailsModal ? detailsModal.querySelector('.details-close') : null;
    const detailsTitleEl = document.getElementById('details-title');
    const detailsSubtitleEl = document.getElementById('details-subtitle');
    const detailsBodyEl = document.getElementById('details-body');
    const bookingDetailsBtn = document.getElementById('booking-details-btn');

    function buildDetailsFromItem(item, kind) {
        const isHotel = kind === 'hotel' || item.type === 'hotel';
        const cover = item.imageSrc || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='200'%3E%3Crect width='320' height='200' rx='12' fill='%23E6F2FF'/%3E%3C/svg%3E";
        const name = item.title || item.destination || 'Sem nome';
        const contentKey = catalogContent.key(String(name).replace(/^Hotel\s+/i, '').trim());
        const content = catalogContent.map[contentKey] || {};
        const desc = content.longDescription || item.description || 'Informações adicionais serão fornecidas no atendimento.';
        const location = item.location || 'Local a combinar';
        const departure = item.departure || 'Aeroporto de Salvador (SSA)';
        const pair = getPricePairForName(name);
        const hasPair = pair && Number(pair.reference) > 0 && Number(pair.promo) > 0;
        const priceText = hasPair
            ? `De ${formatCurrency(pair.reference)} por ${formatCurrency(pair.promo)} (até 4 passageiros)`
            : (item.basePrice ? `Tarifa fixa da reserva: ${formatCurrency(item.basePrice)} (até 4 passageiros)` : 'Sob consulta');
        const durationOrType = isHotel ? (content.accommodationType || item.accommodationType || 'Acomodação') : (content.duration || item.duration || 'Duração aproximada: 8h');
        const hours = content.hours || item.hours || 'Horários sob consulta';
        const requirements =
            item.requirements
                ? String(item.requirements)
                : (item.type === 'tour' ? 'Agendamento antecipado • 1 a 4 passageiros • Horário sob seleção' : '');

        return {
            cover,
            name,
            desc,
            location,
            departure,
            priceText,
            durationOrType,
            hours,
            requirements,
            isHotel,
            kind: isHotel ? 'hotel' : (item.type === 'transfer' ? 'transfer' : 'tour')
        };
    }

    function renderDetails(details) {
        if (!detailsModal || !detailsBodyEl) return;
        if (detailsTitleEl) {
            detailsTitleEl.textContent = details.kind === 'hotel'
                ? 'Detalhes do Hotel'
                : details.kind === 'transfer'
                    ? 'Detalhes do Traslado'
                    : 'Detalhes do Passeio';
        }
        if (detailsSubtitleEl) {
            detailsSubtitleEl.textContent = details.kind === 'hotel'
                ? 'Acomodação e serviços'
                : details.kind === 'transfer'
                    ? 'Rota e informações'
                    : 'Roteiro e informações';
        }

        detailsBodyEl.innerHTML = `
            <div>
                <img class="details-cover" src="${details.cover}" alt="${details.name}">
            </div>
            <div>
                <div class="details-name">${details.name}</div>
                <div class="details-desc">${details.desc}</div>
                <div class="details-meta">
                    <span class="badge"><i class="fas fa-location-dot"></i> ${details.location}</span>
                    <span class="badge"><i class="fas fa-plane-arrival"></i> ${details.departure}</span>
                    <span class="badge"><i class="fas fa-tag"></i> ${details.priceText}</span>
                    <span class="badge"><i class="fas ${details.isHotel ? 'fa-bed' : 'fa-clock'}"></i> ${details.durationOrType}</span>
                    <span class="badge"><i class="fas fa-business-time"></i> ${details.hours}</span>
                    ${details.requirements ? `<span class="badge"><i class="fas fa-circle-check"></i> ${details.requirements}</span>` : ''}
                </div>
            </div>
        `.trim();
    }

    function openDetailsModalFromBooking() {
        if (!currentDestination) {
            showToast('Selecione um serviço primeiro.', true);
            return;
        }
        const found = catalogData.find((x) => x.destination === currentDestination || x.title === currentDestination);
        if (!found) {
            showToast('Detalhes indisponíveis para este serviço.', true);
            return;
        }
        const details = buildDetailsFromItem(found, found.type);
        renderDetails(details);
        if (detailsModal) {
            detailsModal.style.display = 'block';
            detailsModal.setAttribute('aria-hidden', 'false');
        }
    }

    if (bookingDetailsBtn) {
        bookingDetailsBtn.addEventListener('click', openDetailsModalFromBooking);
    }
    if (detailsCloseBtn) {
        detailsCloseBtn.addEventListener('click', function() {
            if (!detailsModal) return;
            detailsModal.style.display = 'none';
            detailsModal.setAttribute('aria-hidden', 'true');
            if (detailsBodyEl) detailsBodyEl.innerHTML = '';
        });
    }

    const infoPopover = (function() {
        const root = document.createElement('div');
        root.id = 'info-popover';
        root.className = 'info-popover';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'false');
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML = `
            <div class="info-popover__header">
                <div class="info-popover__title" id="info-popover-title"></div>
                <button type="button" class="info-popover__close" aria-label="Fechar"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div class="info-popover__meta" id="info-popover-meta"></div>
            <div class="info-popover__body" id="info-popover-body"></div>
        `.trim();
        document.body.appendChild(root);

        const titleEl = root.querySelector('#info-popover-title');
        const metaEl = root.querySelector('#info-popover-meta');
        const bodyEl = root.querySelector('#info-popover-body');
        const closeBtn = root.querySelector('.info-popover__close');

        let lastFocused = null;
        let activeTrigger = null;
        let isOpen = false;

        function stripTagsKeepBreaks(html) {
            const raw = String(html || '').replace(/<br\s*\/?>/gi, '\n');
            return raw.replace(/<[^>]*>/g, '').replace(/\n{3,}/g, '\n\n').trim();
        }

        function getLongText(item) {
            if (!item) return '';
            try {
                if (typeof DETALHES_PASSEIOS !== 'undefined' && DETALHES_PASSEIOS) {
                    const byId = DETALHES_PASSEIOS[item.id];
                    if (byId) return stripTagsKeepBreaks(byId);
                }
            } catch (e) {}
            return stripTagsKeepBreaks(item.longDescription || item.description || '');
        }

        function renderMetaRow(icon, text) {
            if (!text) return '';
            return `<span class="info-popover__pill"><i class="fas ${icon}" aria-hidden="true"></i>${escapeHtml(text)}</span>`;
        }

        function setContent(item) {
            const details = buildDetailsFromItem(item, item.type);
            if (titleEl) titleEl.textContent = details.name || 'Informações';

            const metaHtml = [
                renderMetaRow('fa-tag', details.priceText),
                renderMetaRow(details.isHotel ? 'fa-bed' : 'fa-clock', details.durationOrType),
                renderMetaRow('fa-business-time', details.hours),
                renderMetaRow('fa-location-dot', details.location),
                renderMetaRow('fa-circle-check', details.requirements || '')
            ].filter(Boolean).join('');
            if (metaEl) metaEl.innerHTML = metaHtml;

            const longText = getLongText(item);
            function isShortHeadingLine(line) {
                const t = String(line || '').trim();
                if (!t) return false;
                if (t.length > 70) return false;
                return /[:!✨🌊🏛️🌴🚖🍦🎶🍉🚤]/.test(t);
            }
            function renderLongText(text) {
                const raw = String(text || '').trim();
                if (!raw) return '';
                const blocks = raw.split(/\n{2,}/);
                return blocks.map((block) => {
                    const lines = String(block || '').split('\n').map((l) => l.trim()).filter(Boolean);
                    if (!lines.length) return '';
                    const bulletLines = lines.filter((l) => /^([•\-–])\s+/.test(l));
                    if (bulletLines.length && bulletLines.length === lines.length) {
                        const lis = bulletLines
                            .map((l) => l.replace(/^([•\-–])\s+/, ''))
                            .map((t) => `<li>${escapeHtml(t)}</li>`)
                            .join('');
                        return `<ul class="info-popover__list">${lis}</ul>`;
                    }
                    if (lines.length === 1 && isShortHeadingLine(lines[0])) {
                        return `<h5 class="info-popover__section">${escapeHtml(lines[0])}</h5>`;
                    }
                    const html = escapeHtml(lines.join('\n')).replace(/\n/g, '<br>');
                    return `<p>${html}</p>`;
                }).filter(Boolean).join('');
            }
            const contentHtml = renderLongText(longText) || `<p>${escapeHtml(details.desc || '')}</p>`;
            if (bodyEl) bodyEl.innerHTML = contentHtml;
        }

        function positionForTrigger(trigger) {
            if (!trigger) return;
            const isMobile = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
            if (isMobile) {
                root.style.left = '12px';
                root.style.right = '12px';
                root.style.bottom = '12px';
                root.style.top = 'auto';
                return;
            }

            root.style.left = '0px';
            root.style.top = '0px';
            root.style.right = 'auto';
            root.style.bottom = 'auto';
            const rect = trigger.getBoundingClientRect();
            const margin = 12;
            const width = Math.min(360, window.innerWidth - margin * 2);
            root.style.width = `${width}px`;

            const tentativeLeft = rect.right - width;
            const left = Math.max(margin, Math.min(tentativeLeft, window.innerWidth - width - margin));
            root.style.left = `${Math.round(left)}px`;
            root.style.top = `${Math.round(rect.bottom + 10)}px`;

            const height = root.getBoundingClientRect().height;
            const overflowBottom = rect.bottom + 10 + height > window.innerHeight - margin;
            if (overflowBottom) {
                const top = Math.max(margin, rect.top - height - 10);
                root.style.top = `${Math.round(top)}px`;
            }
        }

        function open(trigger, item) {
            if (!trigger || !item) return;
            if (isOpen && activeTrigger === trigger) {
                close();
                return;
            }
            lastFocused = document.activeElement;
            activeTrigger = trigger;
            setContent(item);
            root.setAttribute('aria-hidden', 'false');
            root.classList.add('is-open');
            isOpen = true;
            activeTrigger.setAttribute('aria-expanded', 'true');
            window.requestAnimationFrame(function() {
                positionForTrigger(trigger);
                if (closeBtn) closeBtn.focus();
            });
        }

        function close() {
            if (!isOpen) return;
            root.classList.remove('is-open');
            root.setAttribute('aria-hidden', 'true');
            if (activeTrigger) activeTrigger.setAttribute('aria-expanded', 'false');
            isOpen = false;
            const toFocus = lastFocused;
            activeTrigger = null;
            lastFocused = null;
            window.setTimeout(function() {
                if (toFocus && typeof toFocus.focus === 'function') toFocus.focus();
            }, 0);
        }

        function onDocumentClick(e) {
            if (!isOpen) return;
            const target = e && e.target ? e.target : null;
            if (!target) return;
            if (root.contains(target)) return;
            const trigger = target.closest ? target.closest('.catalog-card__info-button, .extras-card__info') : null;
            if (trigger) return;
            close();
        }

        function onDocumentKeyDown(e) {
            if (!isOpen) return;
            if (!e || e.key !== 'Escape') return;
            e.preventDefault();
            close();
        }

        function onReposition() {
            if (!isOpen || !activeTrigger) return;
            positionForTrigger(activeTrigger);
        }

        if (closeBtn) closeBtn.addEventListener('click', close);
        document.addEventListener('click', onDocumentClick);
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('scroll', onReposition, true);
        window.addEventListener('resize', onReposition);

        return { open, close };
    })();

    document.addEventListener('click', function(e) {
        const trigger = e.target.closest('.catalog-card__info-button, .extras-card__info');
        if (!trigger) return;
        e.preventDefault();
        const id = trigger.getAttribute('data-id');
        const found = catalogData.find((x) => x.id === id);
        if (!found) {
            showToast('Detalhes indisponíveis para este passeio.', true);
            return;
        }
        infoPopover.open(trigger, found);
    });
    window.addEventListener('click', (e) => {
        if (!detailsModal) return;
        if (e.target === detailsModal) {
            detailsModal.style.display = 'none';
            detailsModal.setAttribute('aria-hidden', 'true');
            if (detailsBodyEl) detailsBodyEl.innerHTML = '';
        }
    });


    // --- Form Submission ---
    if (bookingForm) bookingForm.addEventListener('submit', function(e) {
        e.preventDefault();

        // Validação Extra
        if (selectedDates.length === 0) {
            showToast("Por favor, selecione pelo menos uma data.", true);
            return;
        }
        // Validação Custom Guests
        if (guestsSelect.value === 'custom') {
            const customVal = parseInt(customGuestsInput.value);
            if (isNaN(customVal) || customVal < 1 || customVal > 4) {
                showToast("Por favor, digite uma quantidade válida (1 a 4).", true);
                customGuestsInput.focus();
                return;
            }
        }

        // Coletar dados
        const firstName = document.getElementById('first-name').value;
        const lastName = document.getElementById('last-name').value;
        
        let guests = guestsSelect.value;
        if (guests === 'custom') {
            guests = customGuestsInput.value;
        }
        const guestCount = Calc ? Calc.taxiPassengersFromInput(guests) : 0;
        if (!guestCount) {
            showToast("Informe a quantidade de passageiros (1 a 4).", true);
            return;
        }

        // const datesStr = selectedDates.map(d => d.toLocaleDateString('pt-BR')).join(', '); // Removido pois agora tratamos range
        const bookingTimeValue = bookingTimeInput ? bookingTimeInput.value : '';
        if (!bookingTimeValue) {
            showToast("Selecione o horário pretendido.", true);
            return;
        }

        if (!validateBookingPhone()) {
            showToast('Corrija o telefone para continuar.', true);
            if (bookingPhoneInput) bookingPhoneInput.focus();
            return;
        }
        const phone = bookingPhoneInput ? bookingPhoneInput.value.trim() : '';

        const tripType = getRadioValue(bookingTripRadios, bookingTripType || 'AIRPORT_TO_DESTINATION');
        const isCurrentToAirport = tripType === 'CURRENT_TO_AIRPORT';
        const destinationName = isCurrentToAirport ? AIRPORT_LABEL : currentDestination;
        const originName = isCurrentToAirport ? (bookingPickupInput ? bookingPickupInput.value.trim() : '') : AIRPORT_LABEL;
        if (isCurrentToAirport && !originName) {
            showToast('Informe seu local atual para continuar.', true);
            if (bookingPickupInput) bookingPickupInput.focus();
            return;
        }
        storeValue('zap_last_trip_type', tripType);
        storeValue('zap_last_origin', originName);
        storeValue('zap_last_destination', destinationName);

        // Construir mensagem
        let datesStr = selectedDates[0].toLocaleDateString('pt-BR');
        if (false && selectedDates.length === 2) {
            datesStr = `De ${selectedDates[0].toLocaleDateString('pt-BR')} até ${selectedDates[1].toLocaleDateString('pt-BR')}`;
        } else if (false && selectedDates.length === 1) {
            datesStr = selectedDates[0].toLocaleDateString('pt-BR');
        }

        const totalValue = isCurrentToAirport ? 'A combinar' : formatReservationComparison(destinationName, guestCount);
        const tripLines = buildTripLines(tripType, originName, destinationName);
        const headerLines = [tripLines.trip, tripLines.origin, tripLines.destination].filter(Boolean).join('\n');

        const message = `
*SOLICITAÇÃO DE RESERVA* 🚕
--------------------------------
${headerLines}
*Data:* ${datesStr}
*Horário:* ${bookingTimeValue}
*Passageiros:* ${guestCount}
*Tarifa:* ${totalValue}
*Cliente:* ${firstName} ${lastName}
*Telefone:* ${phone}
--------------------------------
Olá! Gostaria de confirmar a disponibilidade para este agendamento.
        `.trim();

        if (!phoneNumber) {
            showToast('Número de WhatsApp inválido. Verifique a configuração.', true);
            return;
        }
        const url = buildWhatsAppUrl(message);

        // Feedback e Redirecionamento
        showToast("Gerando reserva...", false);
        
        setTimeout(() => {
            const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
            if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
                showToast('Pop-up bloqueado. Permita pop-ups para abrir o WhatsApp.', true);
                return;
            }
            closeModal();
        }, 1500);
    });


    // --- Toast Logic ---
    let toastTimeout;
    function showToast(message, isError = false) {
        if (toastTimeout) clearTimeout(toastTimeout);
        
        const toastSpan = toast.querySelector('span');
        if (toastSpan) toastSpan.textContent = message;
        
        toast.style.backgroundColor = isError ? '#d32f2f' : '#1A1A1A';
        toast.className = "toast show";
        
        toastTimeout = setTimeout(function(){ 
            toast.className = toast.className.replace("show", ""); 
        }, 3000);
    }

    function getDiscountPair(price) {
        if (Calc && typeof Calc.discountedPairFromPromo === 'function') {
            return Calc.discountedPairFromPromo(price, 0.35);
        }
        const promo = Number(price) || 0;
        return {
            reference: promo > 0 ? Math.round((promo / 0.65) * 100) / 100 : 0,
            promo
        };
    }

    function formatCurrency(value) {
        if (Calc && typeof Calc.formatCurrencyBR === 'function') {
            return Calc.formatCurrencyBR(value);
        }
        const amount = Number(value);
        if (!Number.isFinite(amount)) return 'R$ 0,00';
        return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function renderPriceDual(price, compact = false) {
        const pair = getDiscountPair(price);
        const compactClass = compact ? ' price-dual--compact' : '';
        return `<span class="price-dual${compactClass}"><span class="price-dual__original">${formatCurrency(pair.reference)}</span><span class="price-dual__promo">${formatCurrency(pair.promo)}</span></span>`;
    }

    function renderPriceDualFromPair(reference, promo, compact = false) {
        const compactClass = compact ? ' price-dual--compact' : '';
        return `<span class="price-dual${compactClass}"><span class="price-dual__original">${formatCurrency(reference)}</span><span class="price-dual__promo">${formatCurrency(promo)}</span></span>`;
    }

    function getTotalPricePair(name, passengers) {
        const validPassengers = Calc && typeof Calc.taxiPassengersFromInput === 'function'
            ? Calc.taxiPassengersFromInput(passengers)
            : (Number(passengers) >= 1 && Number(passengers) <= 4 ? Number(passengers) : 0);
        if (!validPassengers) {
            return {
                reference: 0,
                promo: 0
            };
        }
        return getPricePairForName(name);
    }

    function formatReservationComparison(name, passengers) {
        const pair = getTotalPricePair(name, passengers);
        if (!pair.promo) return 'Sob consulta';
        return `${formatCurrency(pair.reference)} no box / ${formatCurrency(pair.promo)} agendado antecipadamente (tarifa fixa por reserva até 4 passageiros)`;
    }

    function toggleTimeStep(container, input, hasValidDate) {
        if (!container || !input) return;
        container.style.display = hasValidDate ? 'block' : 'none';
        container.setAttribute('aria-hidden', String(!hasValidDate));
        input.required = Boolean(hasValidDate);
        if (!hasValidDate) input.value = '';
        if (!hasValidDate && bookingHotelInfoEl) {
            bookingHotelInfoEl.classList.remove('is-open');
            bookingHotelInfoEl.setAttribute('aria-hidden', 'true');
            bookingHotelInfoEl.innerHTML = '';
        }
    }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function summaryText(items, label) {
        if (!Array.isArray(items) || items.length === 0) return '';
        return `<div class="catalog-summary-card"><strong>${items.length}</strong><span>${label}</span></div>`;
    }

    function renderCatalogSections() {
        const toursGrid = document.getElementById('catalog-grid-tours');
        const hotelsGrid = document.getElementById('catalog-grid-hotels');
        const transfersGrid = document.getElementById('catalog-grid-transfers');
        const toursSummary = document.getElementById('catalog-summary-tours');
        const hotelsSummary = document.getElementById('catalog-summary-hotels');
        const transfersSummary = document.getElementById('catalog-summary-transfers');
        const tours = catalogData.filter((item) => item.type === 'tour');
        const hotels = catalogData.filter((item) => item.type === 'hotel');
        const primaryAirportTransfers = Array.isArray(rawCatalog.airportHighlights) ? rawCatalog.airportHighlights : [];
        const transfers = Array.isArray(rawCatalog.transfers) ? rawCatalog.transfers : [];
        const totalTransferOptions = primaryAirportTransfers.length + transfers.length;

        if (toursSummary) toursSummary.innerHTML = `${summaryText(tours, 'roteiros')}<div class="catalog-summary-card"><strong>R$ 50-300</strong><span>faixa por pessoa</span></div>`;
        if (hotelsSummary) hotelsSummary.innerHTML = `${summaryText(hotels, 'hospedagens')}<div class="catalog-summary-card"><strong>3-5 estrelas</strong><span>categorias</span></div>`;
        if (transfersSummary) transfersSummary.innerHTML = `<div class="catalog-summary-card"><strong>${totalTransferOptions}</strong><span>rotas de traslado</span></div><div class="catalog-summary-card"><strong>até 25% OFF</strong><span>no agendamento antecipado</span></div>`;

        if (toursGrid) {
            toursGrid.innerHTML = tours.map((item) => {
                const pair = getPricePairForName(item.title);
                const priceHtml = renderPriceDualFromPair(pair.reference, pair.promo, true);
                return `
                    <article id="card-${escapeHtml(item.id)}" class="catalog-card catalog-card--tour">
                        <div class="catalog-card__media">
                            <img src="${escapeHtml(item.imageSrc)}" alt="${escapeHtml(item.imageAlt || item.title)}" loading="lazy">
                            <span class="catalog-card__tag">${escapeHtml(item.location || 'Salvador')}</span>
                            <button class="catalog-card__info-button" aria-label="Informações do passeio" title="Informações" aria-haspopup="dialog" aria-expanded="false" aria-controls="info-popover" data-id="${escapeHtml(item.id)}">
                                <i class="fas fa-circle-info" aria-hidden="true"></i>
                            </button>
                        </div>
                        <div class="catalog-card__body">
                            <div class="catalog-card__topline">
                                <span class="catalog-card__price">${priceHtml}</span>
                                <span class="catalog-card__badge">Passeio</span>
                            </div>
                            <h4 class="catalog-card__title">${escapeHtml(item.title)}</h4>
                            <p class="catalog-card__description">${escapeHtml(item.description)}</p>
                            <div class="catalog-card__info-grid">
                                <div class="catalog-info"><span>Duração</span><strong>${escapeHtml(item.duration)}</strong></div>
                                <div class="catalog-info"><span>Horários</span><strong>${escapeHtml(item.hours)}</strong></div>
                                <div class="catalog-info catalog-info--wide"><span>Ponto de partida</span><strong>${escapeHtml(item.departure)}</strong></div>
                            </div>
                            <button class="whatsapp-btn catalog-card__action" data-destination="${escapeHtml(item.title)}" data-id="${escapeHtml(item.id)}">
                                <span>Reservar passeio</span> <i class="fab fa-whatsapp"></i>
                            </button>
                        </div>
                    </article>
                `.trim();
            }).join('');
        }

        if (hotelsGrid) {
            hotelsGrid.innerHTML = hotels.map((item) => `
                <article id="card-${escapeHtml(item.id)}" class="catalog-card catalog-card--hotel">
                    <div class="catalog-card__media">
                        <img src="${escapeHtml(item.imageSrc)}" alt="${escapeHtml(item.imageAlt || item.title)}" loading="lazy">
                        <span class="catalog-card__tag">${escapeHtml(item.location)}</span>
                    </div>
                    <div class="catalog-card__body">
                        <div class="catalog-card__topline">
                            <span class="catalog-card__price">${renderPriceDual(item.basePrice, true)}</span>
                            <span class="catalog-card__badge">${escapeHtml(item.category)}</span>
                        </div>
                        <h4 class="catalog-card__title">${escapeHtml(item.title)}</h4>
                        <p class="catalog-card__description">${escapeHtml(item.description)}</p>
                        <div class="catalog-card__split">
                            <div class="catalog-card__column">
                                <span class="catalog-card__label">Amenidades</span>
                                <ul class="catalog-feature-list">
                                    ${(item.amenities || []).map((amenity) => `<li>${escapeHtml(amenity)}</li>`).join('')}
                                </ul>
                            </div>
                            <div class="catalog-card__column">
                                <span class="catalog-card__label">Perfil do servico</span>
                                <p class="catalog-card__supporting">${escapeHtml(item.longDescription)}</p>
                            </div>
                        </div>
                        <button class="whatsapp-btn catalog-card__action" data-destination="${escapeHtml(item.title)}" data-id="${escapeHtml(item.id)}">
                            <span>Solicitar hospedagem</span> <i class="fab fa-whatsapp"></i>
                        </button>
                    </div>
                </article>
            `).join('');
        }

        if (transfersGrid) {
            const featuredCards = primaryAirportTransfers.map((item) => `
                <article id="card-${escapeHtml(item.id)}" class="airport-transfer-card">
                    <div class="airport-transfer-card__header">
                        <span class="airport-transfer-card__eyebrow">&#128662;&#10024; Traslado em destaque</span>
                        <span class="airport-transfer-card__discount">&#128293; ${escapeHtml(item.discountLabel)}</span>
                    </div>
                    <h4 class="airport-transfer-card__title">${escapeHtml(item.title)}</h4>
                    <p class="airport-transfer-card__description">${escapeHtml(item.description)}</p>
                    <div class="airport-transfer-card__destinations">
                        <span class="airport-transfer-card__label">&#128205; Destinos atendidos</span>
                        <ul class="airport-transfer-card__list">
                            ${(item.destinations || []).map((destination) => `<li>${escapeHtml(destination)}</li>`).join('')}
                        </ul>
                    </div>
                    <div class="airport-transfer-card__meta">
                        <div class="airport-transfer-card__meta-item">
                            <span>&#128205; Origem</span>
                            <strong>${escapeHtml(item.departure)}</strong>
                        </div>
                        <div class="airport-transfer-card__meta-item">
                            <span>&#9201; Tempo médio</span>
                            <strong>${escapeHtml(item.duration)}</strong>
                        </div>
                    </div>
                    <div class="airport-transfer-card__pricing">
                        <div class="airport-transfer-card__pricing-item">
                            <span>&#128176; No box do aeroporto</span>
                            <strong class="airport-transfer-card__original">${formatCurrency(item.originalPrice)}</strong>
                        </div>
                        <div class="airport-transfer-card__pricing-item airport-transfer-card__pricing-item--promo">
                            <span>&#128293; Agendando antecipadamente</span>
                            <strong class="airport-transfer-card__promo">${formatCurrency(item.promoPrice)}</strong>
                        </div>
                    </div>
                    <button class="whatsapp-btn airport-transfer-card__cta" data-destination="${escapeHtml(item.title)}" data-id="${escapeHtml(item.id)}">
                        <span>${escapeHtml(item.cta || 'Agendar antecipadamente')}</span> <i class="fab fa-whatsapp"></i>
                    </button>
                </article>
            `).join('');

            const secondaryCards = transfers.map((item) => `
                <article id="card-${escapeHtml(item.id)}" class="catalog-card catalog-card--transfer">
                    <div class="catalog-card__body">
                        <div class="catalog-card__topline">
                            <span class="catalog-card__price">${renderPriceDual(item.basePrice, true)}</span>
                            <span class="catalog-card__badge">${escapeHtml(item.vehicle)}</span>
                        </div>
                        <h4 class="catalog-card__title">${escapeHtml(item.title)}</h4>
                        <p class="catalog-card__description">${escapeHtml(item.description)}</p>
                        <div class="catalog-card__split">
                            <div class="catalog-card__column">
                                <div class="catalog-info"><span>Duração</span><strong>${escapeHtml(item.duration)}</strong></div>
                                <div class="catalog-info"><span>Horários</span><strong>${escapeHtml(item.hours)}</strong></div>
                            </div>
                            <div class="catalog-card__column">
                                <div class="catalog-info"><span>Saída</span><strong>${escapeHtml(item.departure)}</strong></div>
                                <div class="catalog-info"><span>Área atendida</span><strong>${escapeHtml(item.location)}</strong></div>
                            </div>
                        </div>
                        <button class="whatsapp-btn catalog-card__action" data-destination="${escapeHtml(item.title)}" data-id="${escapeHtml(item.id)}">
                            <span>Agendar transfer</span> <i class="fab fa-whatsapp"></i>
                        </button>
                    </div>
                </article>
            `).join('');

            transfersGrid.innerHTML = `
                <div class="airport-transfer-showcase">
                    <div class="airport-transfer-showcase__header">
                        <h4>6 traslados principais saindo do Aeroporto de Salvador</h4>
                        <p>Valores comparativos entre box do aeroporto e agendamento antecipado, com descontos destacados para facilitar a decisão.</p>
                    </div>
                    <div class="airport-transfer-grid">${featuredCards}</div>
                </div>
                <div class="secondary-transfer-catalog">
                    <div class="secondary-transfer-catalog__header">
                        <h4>Catálogo secundário de traslados</h4>
                        <p>Outros serviços de traslado e deslocamentos especiais organizados em uma vitrine complementar.</p>
                    </div>
                    <div class="catalog-grid catalog-grid--transfers-secondary">${secondaryCards}</div>
                </div>
            `.trim();
        }
    }

    function renderEditablePanelShell() {
        const extrasSections = Array.from(document.querySelectorAll('#opcoes-adicionais'));
        const extrasSection = extrasSections[0] || null;
        const legacyExtras = document.getElementById('opcoes-adicionais-legacy');
        if (!extrasSection) return;
        if (legacyExtras) legacyExtras.remove();
        for (let i = 1; i < extrasSections.length; i++) {
            extrasSections[i].remove();
        }
        extrasSection.innerHTML = `
            <div class="extras-top">
                <div>
                    <h3 class="extras-title">Catalogo editavel</h3>
                    <p class="extras-subtitle">As tres secoes acima e este painel usam a mesma base de dados estruturada para facilitar manutencao e integracao futura com CMS ou JSON real.</p>
                </div>
                <button id="extras-toggle" type="button" class="cta-button primary extras-toggle">Explorar painel</button>
            </div>
            <div id="extras-modal" class="extras-modal" aria-hidden="true">
                <div class="extras-modal-header">
                    <div class="extras-modal-heading">
                        <h3>Catalogo Complementar</h3>
                        <p>Painel resumido com os dados das secoes principais em formato compacto.</p>
                    </div>
                    <button id="extras-close" type="button" class="extras-close" aria-label="Fechar">&times;</button>
                </div>
                <div class="extras-modal-body">
                    <div class="extras-sidebar" role="tablist" aria-label="Opcoes">
                        <button type="button" class="extras-item is-active" data-extras="passeios">Passeios</button>
                        <button type="button" class="extras-item" data-extras="hoteis">Hoteis e Resorts</button>
                        <button type="button" class="extras-item" data-extras="transfers">Transfers</button>
                    </div>
                    <div class="extras-panel" role="region" aria-live="polite">
                        <div id="extras-state" class="extras-state" style="display:none;"></div>
                        <div id="extras-content" class="extras-scroll"></div>
                    </div>
                </div>
            </div>
        `.trim();
    }

    function readJsonScriptTag(id) {
        const el = document.getElementById(id);
        if (!el) return null;
        const raw = el.textContent || '';
        if (!raw.trim()) return null;
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }

    function normalizeReview(item) {
        const obj = item && typeof item === 'object' ? item : {};
        const reviewId = obj.reviewId || obj.review_id || obj.id || (obj.name ? String(obj.name).split('/').pop() : '');
        const authorName = obj.author_name || obj.authorName || obj.name || '';
        const profilePhotoUrl = obj.profile_photo_url || obj.profilePhotoUrl || obj.photo || '';
        const rating = Number(obj.rating || 0);
        const title = obj.title || obj.headline || obj.summary || '';
        const text = obj.text || obj.comment || obj.review || '';
        const relativeTime = obj.relative_time_description || obj.relativeTime || obj.date || '';
        const time = obj.time ? Number(obj.time) : 0;
        const datePublished = obj.datePublished || obj.date_published || '';
        const source = obj.source || (obj.provider ? obj.provider : '');
        const verified = Boolean(obj.verified);
        return {
            reviewId: String(reviewId || '').trim(),
            authorName: String(authorName || '').trim(),
            profilePhotoUrl: String(profilePhotoUrl || '').trim(),
            rating: Number.isFinite(rating) ? rating : 0,
            title: String(title || '').trim(),
            text: String(text || '').trim(),
            relativeTime: String(relativeTime || '').trim(),
            time: Number.isFinite(time) ? time : 0,
            datePublished: String(datePublished || '').trim(),
            source: String(source || '').trim(),
            verified
        };
    }

    function initialsFromName(name) {
        const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return 'LT';
        const first = parts[0][0] || '';
        const last = parts.length > 1 ? (parts[parts.length - 1][0] || '') : (parts[0][1] || '');
        return (first + last).toUpperCase();
    }

    function hashToHue(value) {
        const str = String(value || '');
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = (h * 31 + str.charCodeAt(i)) % 360;
        }
        return h;
    }

    function avatarDataUri(name) {
        const initials = initialsFromName(name);
        const hue = hashToHue(name);
        const fill = `hsl(${hue} 76% 38%)`;
        const textColor = '#FFFFFF';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="${fill}"/><text x="50%" y="54%" text-anchor="middle" font-family="Montserrat, Arial" font-size="22" fill="${textColor}">${initials}</text></svg>`;
        return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }

    function renderStarIcons(rating) {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        const full = Math.floor(r);
        const half = r - full >= 0.5 ? 1 : 0;
        const empty = 5 - full - half;
        const parts = [];
        for (let i = 0; i < full; i++) parts.push('<i class="fas fa-star" aria-hidden="true"></i>');
        if (half) parts.push('<i class="fas fa-star-half-alt" aria-hidden="true"></i>');
        for (let i = 0; i < empty; i++) parts.push('<i class="far fa-star" aria-hidden="true"></i>');
        return parts.join('');
    }

    function clampInt(value, min, max) {
        const n = Number(value);
        if (!Number.isFinite(n)) return min;
        return Math.max(min, Math.min(max, Math.round(n)));
    }

    function hashStringToHex(value) {
        const str = String(value || '');
        let h1 = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            h1 ^= str.charCodeAt(i);
            h1 = Math.imul(h1, 0x01000193);
        }
        const hex = (h1 >>> 0).toString(16).padStart(8, '0');
        return hex;
    }

    function ensureReviewId(review) {
        if (review && review.reviewId) return review.reviewId;
        const seed = `${review && review.authorName ? review.authorName : ''}|${review && review.title ? review.title : ''}|${review && review.text ? review.text : ''}|${review && review.datePublished ? review.datePublished : ''}|${review && review.time ? review.time : ''}`;
        return `r_${hashStringToHex(seed)}`;
    }

    function readStoredJson(key, fallback) {
        try {
            const raw = window.localStorage ? window.localStorage.getItem(key) : '';
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed == null ? fallback : parsed;
        } catch (e) {
            return fallback;
        }
    }

    function writeStoredJson(key, value) {
        try {
            if (!window.localStorage) return;
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {}
    }

    function computeReviewsMetrics(reviews) {
        const list = Array.isArray(reviews) ? reviews : [];
        const valid = list.filter((r) => r && Number(r.rating) >= 1 && Number(r.rating) <= 5);
        const count = valid.length;
        if (!count) {
            return { average: 0, count: 0, recommendPct: 0 };
        }
        const sum = valid.reduce((acc, r) => acc + Number(r.rating || 0), 0);
        const recommend = valid.filter((r) => Number(r.rating || 0) >= 4).length;
        return { average: sum / count, count, recommendPct: Math.round((recommend / count) * 100) };
    }

    function updateReviewsJsonLd(placeName, placeUrl, reviews) {
        const el = document.getElementById('reviews-jsonld');
        if (!el) return;
        const list = Array.isArray(reviews) ? reviews : [];
        const approved = list.filter((r) => r && r.source === 'site' && r.verified);
        if (!approved.length) {
            el.textContent = '';
            return;
        }
        const metrics = computeReviewsMetrics(approved);
        const json = {
            '@context': 'https://schema.org',
            '@type': 'TaxiService',
            name: placeName || '71 Táxi Credenciado',
            sameAs: placeUrl || undefined,
            aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(metrics.average.toFixed(1)),
                reviewCount: metrics.count
            },
            review: approved.slice(0, 10).map((r) => {
                const date = r.datePublished ? String(r.datePublished) : '';
                const out = {
                    '@type': 'Review',
                    author: { '@type': 'Person', name: r.authorName },
                    reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
                    name: r.title || undefined,
                    reviewBody: r.text
                };
                if (date) out.datePublished = date;
                return out;
            })
        };
        el.textContent = JSON.stringify(json);
    }

    let reviewsLastPayload = null;
    let reviewsAll = [];
    let reviewsLimit = 6;

    function renderReviews(reviewsPayload) {
        const track = document.getElementById('reviews-track');
        if (!track) return;

        const placeEl = document.getElementById('reviews-place');
        const ratingEl = document.getElementById('reviews-rating');
        const countEl = document.getElementById('reviews-count');
        const starsEl = document.getElementById('reviews-stars');
        const recommendEl = document.getElementById('reviews-recommend');
        const openGoogleEl = document.getElementById('reviews-open-google');
        const moreWrap = document.getElementById('reviews-more');
        const loadMoreBtn = document.getElementById('reviews-load-more');

        const payload = reviewsPayload && typeof reviewsPayload === 'object' ? reviewsPayload : {};
        const placeName = String(payload.placeName || payload.name || '71 Táxi Credenciado').trim();
        const placeUrl = String(payload.placeUrl || payload.url || '').trim();
        const reviewsRaw = Array.isArray(payload.reviews) ? payload.reviews : [];
        const base = reviewsRaw.map(normalizeReview).filter((r) => r.text && r.authorName).map((r) => ({
            ...r,
            reviewId: ensureReviewId(r),
            source: r.source || 'google',
            verified: Boolean(r.verified)
        }));

        const approvedRaw = readStoredJson('zap_site_reviews_approved', []);
        const approved = (Array.isArray(approvedRaw) ? approvedRaw : []).map(normalizeReview).filter((r) => r.text && r.authorName).map((r) => ({
            ...r,
            reviewId: ensureReviewId(r),
            source: 'site',
            verified: Boolean(r.verified)
        }));

        const byId = new Map();
        for (let i = 0; i < base.length; i++) byId.set(base[i].reviewId, base[i]);
        for (let i = 0; i < approved.length; i++) byId.set(approved[i].reviewId, approved[i]);
        reviewsAll = Array.from(byId.values()).sort((a, b) => Number(b.time || 0) - Number(a.time || 0));

        if (placeEl) placeEl.textContent = placeName || '71 Táxi Credenciado';
        if (openGoogleEl && placeUrl) openGoogleEl.setAttribute('href', placeUrl);

        const metrics = computeReviewsMetrics(reviewsAll);
        const avg = metrics.average;
        const count = metrics.count;
        if (ratingEl) ratingEl.textContent = avg > 0 ? avg.toFixed(1).replace('.', ',') : '—';
        if (countEl) countEl.textContent = count > 0 ? `(${count} avaliações)` : '';
        if (recommendEl) {
            recommendEl.textContent = count > 0 ? `${metrics.recommendPct}% recomendam` : '';
            recommendEl.style.display = count > 0 ? 'inline-flex' : 'none';
        }
        if (starsEl) {
            starsEl.innerHTML = avg > 0 ? renderStarIcons(avg) : '';
            starsEl.setAttribute('aria-label', avg > 0 ? `${avg.toFixed(1)} de 5 estrelas` : 'Avaliação indisponível');
        }

        if (!reviewsAll.length) {
            track.innerHTML = `
                <article class="testimonial-card testimonial-card--empty">
                    <div class="testimonial-header">
                        <img class="testimonial-avatar" alt="Ícone de avaliações" src="${avatarDataUri(placeName)}" loading="lazy" />
                        <div class="testimonial-meta">
                            <div class="testimonial-name">Avaliações reais do Google</div>
                            <div class="testimonial-date">Clique em “Ver no Google” para ver todas as avaliações.</div>
                        </div>
                    </div>
                    <p class="testimonial-text">As avaliações serão exibidas aqui assim que o feed de reviews for disponibilizado (arquivo reviews.json ou endpoint).</p>
                </article>
            `.trim();
            return;
        }

        const showing = reviewsAll.slice(0, reviewsLimit);
        track.setAttribute('aria-label', `Avaliações (${reviewsAll.length})`);
        track.innerHTML = showing.map((r) => {
            const imgSrc = r.profilePhotoUrl || avatarDataUri(r.authorName);
            const dateText = r.relativeTime || (r.time ? new Date(r.time * 1000).toLocaleDateString('pt-BR') : '');
            const safeText = escapeHtml(r.text);
            const safeName = escapeHtml(r.authorName);
            const ariaStars = `${Math.round(r.rating)} de 5 estrelas`;
            const safeTitle = escapeHtml(r.title || '');
            const badge = r.source === 'site' ? 'Cliente' : 'Google';
            const verified = r.source === 'site' && r.verified ? ' • Verificado' : '';
            return `
                <article class="testimonial-card">
                    <div class="testimonial-header">
                        <img class="testimonial-avatar" alt="Foto de perfil de ${safeName}" src="${escapeHtml(imgSrc)}" loading="lazy" />
                        <div class="testimonial-meta">
                            <div class="testimonial-name">${safeName}</div>
                            <div class="testimonial-stars" aria-label="${escapeHtml(ariaStars)}">${renderStarIcons(r.rating)}</div>
                            ${safeTitle ? `<div class="testimonial-date">${safeTitle}</div>` : ''}
                            <div class="testimonial-date">${escapeHtml(badge)}${escapeHtml(verified)}${dateText ? ` • ${escapeHtml(dateText)}` : ''}</div>
                        </div>
                    </div>
                    <p class="testimonial-text">${safeText}</p>
                </article>
            `.trim();
        }).join('');

        if (moreWrap && loadMoreBtn) {
            const canLoadMore = reviewsAll.length > reviewsLimit;
            moreWrap.setAttribute('aria-hidden', String(!canLoadMore));
            moreWrap.style.display = canLoadMore ? 'flex' : 'none';
        }

        updateReviewsJsonLd(placeName, placeUrl, reviewsAll);
    }

    function initReviews() {
        const seed = readJsonScriptTag('reviews-seed') || {};
        const placeUrl = String(seed.placeUrl || '').trim();

        if (placeUrl) {
            const openGoogleEl = document.getElementById('reviews-open-google');
            if (openGoogleEl) openGoogleEl.setAttribute('href', placeUrl);
        }

        if (!window.fetch) {
            renderReviews(seed);
            return;
        }

        window.fetch('./reviews.json', { headers: { Accept: 'application/json' } })
            .then((res) => (res && res.ok ? res.json() : null))
            .then((data) => {
                const payload = data && typeof data === 'object' ? data : null;
                if (payload && Array.isArray(payload.reviews) && payload.reviews.length) {
                    reviewsLastPayload = payload;
                    renderReviews(payload);
                    return;
                }
                reviewsLastPayload = seed;
                renderReviews(seed);
            })
            .catch(() => {
                reviewsLastPayload = seed;
                renderReviews(seed);
            });

        const track = document.getElementById('reviews-track');
        const prev = document.getElementById('reviews-prev');
        const next = document.getElementById('reviews-next');
        const loadMoreBtn = document.getElementById('reviews-load-more');

        function scrollByCard(direction) {
            if (!track) return;
            const firstCard = track.querySelector('.testimonial-card');
            const gap = 14;
            const delta = firstCard ? firstCard.getBoundingClientRect().width + gap : track.clientWidth;
            track.scrollBy({ left: delta * direction, behavior: 'smooth' });
        }

        if (prev) prev.addEventListener('click', () => scrollByCard(-1));
        if (next) next.addEventListener('click', () => scrollByCard(1));

        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', function() {
                reviewsLimit = clampInt(reviewsLimit + 6, 6, 60);
                renderReviews(reviewsLastPayload || seed);
            });
        }

        const form = document.getElementById('site-review-form');
        const noteEl = document.getElementById('site-review-note');
        const nameEl = document.getElementById('site-review-name');
        const dateEl = document.getElementById('site-review-date');
        const titleEl = document.getElementById('site-review-title');
        const bodyEl = document.getElementById('site-review-body');
        const ratingEl = document.getElementById('site-review-rating');
        const stars = Array.from(document.querySelectorAll('.reviews-form__star'));

        function setStarRating(value) {
            const v = clampInt(value, 1, 5);
            if (ratingEl) ratingEl.value = String(v);
            for (let i = 0; i < stars.length; i++) {
                const btn = stars[i];
                const s = clampInt(btn.getAttribute('data-star'), 1, 5);
                const on = s <= v;
                btn.classList.toggle('is-selected', on);
                const icon = btn.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fas', on);
                    icon.classList.toggle('far', !on);
                }
                btn.setAttribute('aria-checked', String(s === v));
            }
        }

        for (let i = 0; i < stars.length; i++) {
            stars[i].addEventListener('click', function() {
                const v = clampInt(this.getAttribute('data-star'), 1, 5);
                setStarRating(v);
            });
        }

        function renderPendingAdmin() {
            const adminWrap = document.getElementById('reviews-admin');
            const listEl = document.getElementById('reviews-pending');
            const exportBtn = document.getElementById('reviews-export');
            const isAdmin = String(window.location.hash || '').toLowerCase().includes('moderar');
            if (!adminWrap || !listEl) return;
            adminWrap.setAttribute('aria-hidden', String(!isAdmin));
            adminWrap.style.display = isAdmin ? 'block' : 'none';
            if (!isAdmin) return;

            const pending = readStoredJson('zap_site_reviews_pending', []);
            const items = Array.isArray(pending) ? pending.map(normalizeReview) : [];
            if (!items.length) {
                listEl.innerHTML = `<div class="reviews-admin__item"><div class="reviews-admin__name">Sem pendências</div><div class="testimonial-date">Nenhuma avaliação aguardando aprovação.</div></div>`;
            } else {
                listEl.innerHTML = items.map((r) => {
                    const id = escapeHtml(ensureReviewId(r));
                    const safeName = escapeHtml(r.authorName);
                    const safeTitle = escapeHtml(r.title || '');
                    const safeText = escapeHtml(r.text);
                    const safeDate = escapeHtml(r.datePublished || r.relativeTime || '');
                    return `
                        <div class="reviews-admin__item" data-review="${id}">
                            <div class="reviews-admin__meta">
                                <div class="reviews-admin__name">${safeName}</div>
                                <div class="testimonial-stars" aria-label="${escapeHtml(String(r.rating))} de 5 estrelas">${renderStarIcons(r.rating)}</div>
                            </div>
                            ${safeTitle ? `<div class="testimonial-date">${safeTitle}</div>` : ''}
                            ${safeDate ? `<div class="testimonial-date">${safeDate}</div>` : ''}
                            <div class="testimonial-text">${safeText}</div>
                            <div class="reviews-admin__actions">
                                <button type="button" class="cta-button primary" data-action="approve" data-id="${id}">Aprovar</button>
                                <button type="button" class="cta-button secondary" data-action="reject" data-id="${id}">Rejeitar</button>
                            </div>
                        </div>
                    `.trim();
                }).join('');
            }

            listEl.querySelectorAll('button[data-action]').forEach((btn) => {
                btn.addEventListener('click', function() {
                    const action = String(this.getAttribute('data-action') || '');
                    const id = String(this.getAttribute('data-id') || '');
                    const pendingNow = readStoredJson('zap_site_reviews_pending', []);
                    const pendingList = Array.isArray(pendingNow) ? pendingNow.map(normalizeReview).map((r) => ({ ...r, reviewId: ensureReviewId(r) })) : [];
                    const idx = pendingList.findIndex((r) => r.reviewId === id);
                    if (idx < 0) return;
                    const target = pendingList[idx];
                    pendingList.splice(idx, 1);
                    writeStoredJson('zap_site_reviews_pending', pendingList);
                    if (action === 'approve') {
                        const approvedNow = readStoredJson('zap_site_reviews_approved', []);
                        const approvedList = Array.isArray(approvedNow) ? approvedNow.map(normalizeReview).map((r) => ({ ...r, reviewId: ensureReviewId(r) })) : [];
                        approvedList.push({
                            reviewId: target.reviewId,
                            author_name: target.authorName,
                            profile_photo_url: target.profilePhotoUrl,
                            rating: target.rating,
                            title: target.title,
                            text: target.text,
                            datePublished: target.datePublished,
                            time: target.time,
                            verified: true,
                            source: 'site'
                        });
                        writeStoredJson('zap_site_reviews_approved', approvedList);
                        renderReviews(reviewsLastPayload || seed);
                    }
                    renderPendingAdmin();
                });
            });

            if (exportBtn) {
                exportBtn.onclick = function() {
                    const approvedNow = readStoredJson('zap_site_reviews_approved', []);
                    const approvedList = Array.isArray(approvedNow) ? approvedNow : [];
                    const blob = new Blob([JSON.stringify(approvedList, null, 2)], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'site_reviews_approved.json';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                };
            }
        }

        window.addEventListener('hashchange', renderPendingAdmin);
        renderPendingAdmin();

        if (form && nameEl && dateEl && titleEl && bodyEl && ratingEl) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                const author = String(nameEl.value || '').trim();
                const date = String(dateEl.value || '').trim();
                const title = String(titleEl.value || '').trim();
                const text = String(bodyEl.value || '').trim();
                const ratingRaw = String(ratingEl.value || '').trim();
                const rating = ratingRaw ? clampInt(ratingRaw, 1, 5) : 0;
                if (!author || !date || !title || !text || !rating) {
                    if (noteEl) noteEl.textContent = 'Preencha todos os campos obrigatórios.';
                    return;
                }
                const time = Math.floor(new Date(date).getTime() / 1000) || 0;
                const review = {
                    reviewId: `u_${hashStringToHex(`${author}|${date}|${title}|${text}|${rating}`)}`,
                    author_name: author,
                    rating,
                    title,
                    text,
                    datePublished: date,
                    time,
                    relative_time_description: ''
                };
                const pendingNow = readStoredJson('zap_site_reviews_pending', []);
                const pendingList = Array.isArray(pendingNow) ? pendingNow : [];
                pendingList.push(review);
                writeStoredJson('zap_site_reviews_pending', pendingList);
                if (noteEl) noteEl.textContent = 'Avaliação enviada para aprovação.';
                form.reset();
                if (ratingEl) ratingEl.value = '';
                for (let i = 0; i < stars.length; i++) {
                    stars[i].classList.remove('is-selected');
                    const icon = stars[i].querySelector('i');
                    if (icon) {
                        icon.classList.remove('fas');
                        icon.classList.add('far');
                    }
                }
                renderPendingAdmin();
                try {
                    const msg = `*NOVA AVALIAÇÃO / SUGESTÃO*\n\n*Nome:* ${author}\n*Nota:* ${rating}⭐\n*Título:* ${title}\n*Data:* ${date}\n\n${text}\n\nID: ${review.reviewId}`;
                    const url = buildWhatsAppUrl(msg);
                    window.open(url, '_blank', 'noopener,noreferrer');
                } catch (err) {}
            });
        }
    }

    initReviews();

    (function initPricingReport() {
        const wrap = document.getElementById('pricing-report');
        if (!wrap) return;

        const inputEl = document.getElementById('pricing-input');
        const analyzeBtn = document.getElementById('pricing-analyze');
        const clearBtn = document.getElementById('pricing-clear');
        const errorsEl = document.getElementById('pricing-errors');
        const tableBodyEl = document.getElementById('pricing-table-body');

        const kpiTotalEl = document.getElementById('pricing-kpi-total');
        const kpiUpEl = document.getElementById('pricing-kpi-up');
        const kpiDownEl = document.getElementById('pricing-kpi-down');
        const kpiImpactEl = document.getElementById('pricing-kpi-impact');
        const kpiUpAvgEl = document.getElementById('pricing-kpi-up-avg');
        const kpiDownAvgEl = document.getElementById('pricing-kpi-down-avg');

        const histCanvas = document.getElementById('pricing-hist');
        const scatterCanvas = document.getElementById('pricing-scatter');
        const execEl = document.getElementById('pricing-exec');
        const copyExecBtn = document.getElementById('pricing-copy-exec');
        const exportCsvBtn = document.getElementById('pricing-export-csv');
        const exportJsonBtn = document.getElementById('pricing-export-json');

        const storageKey = 'zap_pricing_reajustes_input';
        const state = { rows: [], errors: [], warnings: [], stats: null, insights: null, exec: '' };

        function isPricingOpen() {
            return String(window.location.hash || '').toLowerCase().indexOf('pricing') >= 0;
        }

        function setPricingOpen(open) {
            wrap.setAttribute('aria-hidden', String(!open));
            wrap.style.display = open ? 'block' : 'none';
        }

        function setText(el, text) {
            if (!el) return;
            el.textContent = text == null ? '' : String(text);
        }

        function safeNumber(n) {
            const num = Number(n);
            return Number.isFinite(num) ? num : 0;
        }

        function formatCurrencyLocal(value) {
            const amount = Number(value);
            if (!Number.isFinite(amount)) return 'R$ 0,00';
            if (typeof formatCurrency === 'function') return formatCurrency(amount);
            return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }

        function formatPct(value) {
            const v = Number(value);
            if (!Number.isFinite(v)) return '0,0%';
            const out = v.toFixed(1).replace('.', ',');
            return `${out}%`;
        }

        function parseCurrencyCandidates(text) {
            const str = String(text || '');
            const hits = [];

            const matchComma = str.match(/-?\d[\d\.]*,\d{2}/g);
            if (matchComma && matchComma.length) {
                for (let i = 0; i < matchComma.length; i++) hits.push(matchComma[i]);
                return hits;
            }

            const matchInt = str.match(/-?\d[\d\.]*\d/g);
            if (matchInt && matchInt.length) {
                for (let i = 0; i < matchInt.length; i++) hits.push(matchInt[i]);
            }
            return hits;
        }

        function parseCurrencyBR(value) {
            const raw = String(value || '').replace(/R\$\s*/i, '').trim();
            if (!raw) return NaN;
            const cleaned = raw.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
            const num = parseFloat(cleaned);
            return Number.isFinite(num) ? num : NaN;
        }

        function normalizeHotelName(line, tokens) {
            let name = String(line || '');
            for (let i = 0; i < tokens.length; i++) {
                const t = String(tokens[i] || '');
                if (!t) continue;
                name = name.split(t).join(' ');
            }
            name = name.replace(/R\$/gi, ' ');
            name = name.replace(/->|→|=>/g, ' ');
            name = name.replace(/[|;:,]/g, ' ');
            name = name.replace(/\s+/g, ' ').trim();
            return name;
        }

        function parseLines(rawText) {
            const rows = [];
            const errors = [];
            const warnings = [];

            const lines = String(rawText || '').split(/\r?\n/);
            const seen = {};
            for (let i = 0; i < lines.length; i++) {
                const rawLine = String(lines[i] || '').trim();
                if (!rawLine) continue;

                const candidates = parseCurrencyCandidates(rawLine);
                const nums = [];
                for (let j = 0; j < candidates.length; j++) {
                    const n = parseCurrencyBR(candidates[j]);
                    if (Number.isFinite(n)) nums.push(n);
                }

                if (nums.length < 2) {
                    errors.push(`Linha ${i + 1}: não encontrei 2 valores (original e novo).`);
                    continue;
                }
                if (nums.length > 2) {
                    warnings.push(`Linha ${i + 1}: encontrei mais de 2 valores; usei os 2 primeiros.`);
                }

                const original = nums[0];
                const novo = nums[1];
                const name = normalizeHotelName(rawLine, candidates) || `Hotel ${rows.length + 1}`;

                if (!Number.isFinite(original) || !Number.isFinite(novo)) {
                    errors.push(`Linha ${i + 1}: valores inválidos.`);
                    continue;
                }
                if (original <= 0 || novo <= 0) {
                    errors.push(`Linha ${i + 1}: valores devem ser maiores que zero.`);
                    continue;
                }
                if (original > 9999999 || novo > 9999999) {
                    warnings.push(`Linha ${i + 1}: valor muito alto; confirme se está correto.`);
                }
                if (seen[name]) warnings.push(`Linha ${i + 1}: hotel repetido (“${name}”).`);
                seen[name] = true;

                const delta = novo - original;
                const pct = (delta / original) * 100;
                const kind = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';

                rows.push({
                    name,
                    original,
                    novo,
                    delta,
                    pct,
                    kind,
                    sourceLine: rawLine
                });
            }

            return { rows, errors, warnings };
        }

        function mean(values) {
            const list = Array.isArray(values) ? values : [];
            if (!list.length) return 0;
            let sum = 0;
            for (let i = 0; i < list.length; i++) sum += safeNumber(list[i]);
            return sum / list.length;
        }

        function pearson(xs, ys) {
            const x = Array.isArray(xs) ? xs : [];
            const y = Array.isArray(ys) ? ys : [];
            if (x.length !== y.length || x.length < 2) return 0;
            const mx = mean(x);
            const my = mean(y);
            let num = 0;
            let dx = 0;
            let dy = 0;
            for (let i = 0; i < x.length; i++) {
                const vx = safeNumber(x[i]) - mx;
                const vy = safeNumber(y[i]) - my;
                num += vx * vy;
                dx += vx * vx;
                dy += vy * vy;
            }
            if (!dx || !dy) return 0;
            return num / Math.sqrt(dx * dy);
        }

        function bucketize(values, bucketCount) {
            const list = (Array.isArray(values) ? values : []).filter((v) => Number.isFinite(v));
            if (!list.length) return null;
            let min = list[0];
            let max = list[0];
            for (let i = 1; i < list.length; i++) {
                min = Math.min(min, list[i]);
                max = Math.max(max, list[i]);
            }
            if (min === max) {
                return { min, max, step: 1, bucketCount: 1 };
            }
            const count = Math.max(3, Math.min(8, Number(bucketCount) || 6));
            const step = (max - min) / count;
            return { min, max, step, bucketCount: count };
        }

        function bucketLabel(min, max) {
            return `${formatCurrencyLocal(min)} a ${formatCurrencyLocal(max)}`;
        }

        function buildInsights(rows) {
            const list = Array.isArray(rows) ? rows : [];
            const originals = list.map((r) => r.original);
            const novos = list.map((r) => r.novo);
            const deltas = list.map((r) => r.delta);
            const pcts = list.map((r) => r.pct);

            const increaseRows = list.filter((r) => r.kind === 'up');
            const discountRows = list.filter((r) => r.kind === 'down');
            const sameRows = list.filter((r) => r.kind === 'same');

            const impact = deltas.reduce((acc, v) => acc + safeNumber(v), 0);
            const avgUp = mean(increaseRows.map((r) => r.delta));
            const avgDownAbs = mean(discountRows.map((r) => Math.abs(r.delta)));

            const bucketInfo = bucketize(originals, 6);
            const buckets = [];
            if (bucketInfo) {
                for (let i = 0; i < bucketInfo.bucketCount; i++) {
                    const start = bucketInfo.min + bucketInfo.step * i;
                    const end = i === bucketInfo.bucketCount - 1 ? bucketInfo.max : bucketInfo.min + bucketInfo.step * (i + 1);
                    buckets.push({ start, end, up: 0, down: 0, same: 0, total: 0 });
                }
                for (let i = 0; i < list.length; i++) {
                    const v = list[i].original;
                    let idx = bucketInfo.step ? Math.floor((v - bucketInfo.min) / bucketInfo.step) : 0;
                    if (idx < 0) idx = 0;
                    if (idx >= buckets.length) idx = buckets.length - 1;
                    buckets[idx].total += 1;
                    if (list[i].kind === 'up') buckets[idx].up += 1;
                    else if (list[i].kind === 'down') buckets[idx].down += 1;
                    else buckets[idx].same += 1;
                }
            }

            let topBucket = null;
            for (let i = 0; i < buckets.length; i++) {
                if (!topBucket || buckets[i].total > topBucket.total) topBucket = buckets[i];
            }

            const corrOriginalNew = pearson(originals, novos);
            const corrOriginalDelta = pearson(originals, deltas);
            const corrOriginalPct = pearson(originals, pcts);

            const binaryX = [];
            const binaryY = [];
            for (let i = 0; i < list.length; i++) {
                if (list[i].kind === 'up' || list[i].kind === 'down') {
                    binaryX.push(list[i].original);
                    binaryY.push(list[i].kind === 'up' ? 1 : 0);
                }
            }
            const corrOriginalType = pearson(binaryX, binaryY);

            return {
                totals: {
                    total: list.length,
                    up: increaseRows.length,
                    down: discountRows.length,
                    same: sameRows.length
                },
                impact,
                avgUp,
                avgDownAbs,
                buckets,
                topBucket,
                correlations: {
                    originalNew: corrOriginalNew,
                    originalDelta: corrOriginalDelta,
                    originalPct: corrOriginalPct,
                    originalType: corrOriginalType
                }
            };
        }

        function buildExecutive(rows, insights, errors, warnings) {
            const list = Array.isArray(rows) ? rows : [];
            const i = insights || {};
            const totals = i.totals || { total: 0, up: 0, down: 0, same: 0 };
            const total = totals.total || list.length;
            const up = totals.up || 0;
            const down = totals.down || 0;
            const same = totals.same || 0;
            const impact = safeNumber(i.impact);

            const pctUp = total ? Math.round((up / total) * 100) : 0;
            const pctDown = total ? Math.round((down / total) * 100) : 0;
            const pctSame = total ? Math.round((same / total) * 100) : 0;

            const lines = [];
            lines.push(`Resumo dos reajustes (hotéis)`);
            lines.push(`- Itens analisados: ${total}${errors && errors.length ? ` (com ${errors.length} linha(s) inválida(s) ignorada(s))` : ''}`);
            lines.push(`- Aumentos: ${up} (${pctUp}%)`);
            lines.push(`- Descontos: ${down} (${pctDown}%)`);
            if (same) lines.push(`- Sem alteração: ${same} (${pctSame}%)`);
            lines.push(`- Impacto total: ${impact >= 0 ? '+' : ''}${formatCurrencyLocal(impact)}`);
            lines.push(`- Aumento médio (somente aumentos): ${formatCurrencyLocal(safeNumber(i.avgUp))}`);
            lines.push(`- Desconto médio (somente descontos): ${formatCurrencyLocal(safeNumber(i.avgDownAbs))}`);

            if (i.topBucket) {
                const label = bucketLabel(i.topBucket.start, i.topBucket.end);
                lines.push(`- Faixa com mais ajustes (por valor original): ${label} (${i.topBucket.total} hotéis)`);
            }

            const c = i.correlations || {};
            const corrDelta = Number(c.originalDelta);
            const corrType = Number(c.originalType);
            if (Number.isFinite(corrDelta) || Number.isFinite(corrType)) {
                const deltaTxt = Number.isFinite(corrDelta) ? corrDelta.toFixed(2).replace('.', ',') : '—';
                const typeTxt = Number.isFinite(corrType) ? corrType.toFixed(2).replace('.', ',') : '—';
                lines.push(`- Correlação (original vs. mudança): ${deltaTxt} | (original vs. tipo aumento/desconto): ${typeTxt}`);
            }

            lines.push('');
            lines.push('Recomendações de pricing');
            if (total) {
                if (impact < 0) {
                    lines.push('- O impacto total está negativo; revise os maiores descontos e valide se são estratégicos (ocupação, sazonalidade, canal).');
                } else {
                    lines.push('- O impacto total está positivo; valide se os aumentos não geram perda de conversão nos hotéis mais sensíveis a preço.');
                }
                if (down > up) {
                    lines.push('- Há mais descontos do que aumentos; considere criar uma regra por faixa de preço (desconto menor em faixas altas, maior em faixas baixas) para preservar margem.');
                } else if (up > down) {
                    lines.push('- Há mais aumentos do que descontos; monitore competitividade e elasticidade, principalmente nos hotéis acima da mediana.');
                } else {
                    lines.push('- A distribuição entre aumentos e descontos está equilibrada; foque em consistência por categoria e em testes A/B de preço.');
                }
                if (Number.isFinite(corrDelta) && Math.abs(corrDelta) >= 0.35) {
                    lines.push(corrDelta > 0
                        ? '- Ajustes maiores tendem a acontecer em hotéis de maior valor original; valide se a diferenciação por categoria está correta.'
                        : '- Ajustes maiores tendem a acontecer em hotéis de menor valor original; valide se a base de preços não está subavaliada nas faixas baixas.');
                }
            } else {
                lines.push('- Cole a lista de reajustes para gerar o resumo.');
            }

            if (warnings && warnings.length) {
                lines.push('');
                lines.push('Alertas de qualidade dos dados');
                for (let k = 0; k < Math.min(6, warnings.length); k++) lines.push(`- ${warnings[k]}`);
                if (warnings.length > 6) lines.push(`- (+${warnings.length - 6} alertas)`);
            }
            return lines.join('\n');
        }

        function renderErrors(errors, warnings) {
            const e = Array.isArray(errors) ? errors : [];
            const w = Array.isArray(warnings) ? warnings : [];
            if (!errorsEl) return;
            if (!e.length && !w.length) {
                errorsEl.textContent = '';
                return;
            }
            const parts = [];
            if (e.length) parts.push(`${e.length} erro(s) encontrado(s).`);
            if (w.length) parts.push(`${w.length} alerta(s).`);
            errorsEl.textContent = parts.join(' ');
        }

        function renderTable(rows) {
            if (!tableBodyEl) return;
            const list = Array.isArray(rows) ? rows : [];
            if (!list.length) {
                tableBodyEl.innerHTML = '';
                return;
            }
            const sorted = list.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
            tableBodyEl.innerHTML = sorted.map((r) => {
                const deltaPrefix = r.delta > 0 ? '+' : '';
                const rowClass = r.kind === 'up' ? 'pricing-row--up' : r.kind === 'down' ? 'pricing-row--down' : '';
                return `
                    <tr class="${rowClass}">
                        <td title="${escapeHtml(r.sourceLine)}">${escapeHtml(r.name)}</td>
                        <td>${escapeHtml(formatCurrencyLocal(r.original))}</td>
                        <td>${escapeHtml(formatCurrencyLocal(r.novo))}</td>
                        <td>${escapeHtml(deltaPrefix + formatCurrencyLocal(r.delta))}</td>
                        <td>${escapeHtml((r.pct > 0 ? '+' : '') + formatPct(r.pct))}</td>
                    </tr>
                `.trim();
            }).join('');
        }

        function setKpis(insights) {
            const i = insights || {};
            const totals = i.totals || {};
            setText(kpiTotalEl, totals.total != null ? totals.total : '—');
            setText(kpiUpEl, totals.up != null ? totals.up : '—');
            setText(kpiDownEl, totals.down != null ? totals.down : '—');
            if (kpiImpactEl) {
                const impact = safeNumber(i.impact);
                kpiImpactEl.textContent = `${impact >= 0 ? '+' : ''}${formatCurrencyLocal(impact)}`;
                kpiImpactEl.style.color = impact >= 0 ? '#1b5e20' : '#b71c1c';
            }
            setText(kpiUpAvgEl, formatCurrencyLocal(safeNumber(i.avgUp)));
            setText(kpiDownAvgEl, formatCurrencyLocal(safeNumber(i.avgDownAbs)));
        }

        function resizeCanvas(canvas) {
            if (!canvas) return null;
            const rect = canvas.getBoundingClientRect();
            const w = Math.max(300, Math.floor(rect.width));
            const h = Math.max(180, Math.floor(rect.height));
            const ratio = window.devicePixelRatio || 1;
            canvas.width = Math.floor(w * ratio);
            canvas.height = Math.floor(h * ratio);
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            return { ctx, w, h };
        }

        function drawAxes(ctx, w, h, pad, xLabel, yLabel) {
            ctx.strokeStyle = 'rgba(0,0,0,0.18)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pad, pad);
            ctx.lineTo(pad, h - pad);
            ctx.lineTo(w - pad, h - pad);
            ctx.stroke();

            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.font = '600 12px Arial';
            if (xLabel) ctx.fillText(xLabel, w - pad - ctx.measureText(xLabel).width, h - pad + 18);
            if (yLabel) ctx.fillText(yLabel, pad, pad - 8);
        }

        function drawHistogram(canvas, valuesPct) {
            const ref = resizeCanvas(canvas);
            if (!ref) return;
            const ctx = ref.ctx;
            const w = ref.w;
            const h = ref.h;
            ctx.clearRect(0, 0, w, h);
            const pad = 28;
            const values = (Array.isArray(valuesPct) ? valuesPct : []).filter((v) => Number.isFinite(v));
            drawAxes(ctx, w, h, pad, '%', 'freq');
            if (!values.length) return;

            let min = values[0];
            let max = values[0];
            for (let i = 1; i < values.length; i++) {
                min = Math.min(min, values[i]);
                max = Math.max(max, values[i]);
            }
            if (min === max) {
                min -= 1;
                max += 1;
            }
            const bins = 12;
            const step = (max - min) / bins;
            const counts = new Array(bins);
            for (let i = 0; i < bins; i++) counts[i] = 0;
            for (let i = 0; i < values.length; i++) {
                let idx = Math.floor((values[i] - min) / step);
                if (idx < 0) idx = 0;
                if (idx >= bins) idx = bins - 1;
                counts[idx] += 1;
            }
            let maxCount = 0;
            for (let i = 0; i < counts.length; i++) maxCount = Math.max(maxCount, counts[i]);
            if (!maxCount) return;

            const chartW = w - pad * 2;
            const chartH = h - pad * 2;
            const barW = chartW / bins;

            ctx.fillStyle = 'rgba(0,102,204,0.22)';
            ctx.strokeStyle = 'rgba(0,102,204,0.6)';
            for (let i = 0; i < bins; i++) {
                const barH = (counts[i] / maxCount) * chartH;
                const x = pad + i * barW + 2;
                const y = h - pad - barH;
                ctx.fillRect(x, y, Math.max(1, barW - 4), barH);
                ctx.strokeRect(x, y, Math.max(1, barW - 4), barH);
            }
        }

        function drawScatter(canvas, rows) {
            const ref = resizeCanvas(canvas);
            if (!ref) return;
            const ctx = ref.ctx;
            const w = ref.w;
            const h = ref.h;
            ctx.clearRect(0, 0, w, h);
            const pad = 34;
            const list = Array.isArray(rows) ? rows : [];
            drawAxes(ctx, w, h, pad, 'Original', 'Novo');
            if (!list.length) return;

            let minX = list[0].original;
            let maxX = list[0].original;
            let minY = list[0].novo;
            let maxY = list[0].novo;
            for (let i = 1; i < list.length; i++) {
                minX = Math.min(minX, list[i].original);
                maxX = Math.max(maxX, list[i].original);
                minY = Math.min(minY, list[i].novo);
                maxY = Math.max(maxY, list[i].novo);
            }
            if (minX === maxX) { minX -= 1; maxX += 1; }
            if (minY === maxY) { minY -= 1; maxY += 1; }

            const chartW = w - pad * 2;
            const chartH = h - pad * 2;
            function sx(x) { return pad + ((x - minX) / (maxX - minX)) * chartW; }
            function sy(y) { return h - pad - ((y - minY) / (maxY - minY)) * chartH; }

            ctx.globalAlpha = 0.9;
            for (let i = 0; i < list.length; i++) {
                const r = list[i];
                ctx.fillStyle = r.kind === 'down' ? 'rgba(183,28,28,0.75)' : r.kind === 'up' ? 'rgba(27,94,32,0.75)' : 'rgba(0,0,0,0.35)';
                ctx.beginPath();
                ctx.arc(sx(r.original), sy(r.novo), 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        function downloadFile(filename, content, mime) {
            try {
                const blob = new Blob([content], { type: mime || 'text/plain' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = filename;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            } catch (e) {}
        }

        function rowsToCsv(rows) {
            const list = Array.isArray(rows) ? rows : [];
            const header = ['hotel', 'original', 'novo', 'mudanca', 'variacao_pct'];
            const lines = [header.join(';')];
            for (let i = 0; i < list.length; i++) {
                const r = list[i];
                const line = [
                    `"${String(r.name || '').replace(/"/g, '""')}"`,
                    String(r.original).replace('.', ','),
                    String(r.novo).replace('.', ','),
                    String(r.delta).replace('.', ','),
                    String(r.pct).replace('.', ',')
                ];
                lines.push(line.join(';'));
            }
            return lines.join('\n');
        }

        function copyText(text) {
            const t = String(text || '');
            if (!t) return false;
            if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(t).catch(() => {});
                return true;
            }
            try {
                const ta = document.createElement('textarea');
                ta.value = t;
                ta.setAttribute('readonly', 'true');
                ta.style.position = 'fixed';
                ta.style.left = '-9999px';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                return true;
            } catch (e) {
                return false;
            }
        }

        function analyzeAndRender() {
            const raw = inputEl ? inputEl.value : '';
            try {
                if (window.localStorage) window.localStorage.setItem(storageKey, raw);
            } catch (e) {}

            const parsed = parseLines(raw);
            state.rows = parsed.rows;
            state.errors = parsed.errors;
            state.warnings = parsed.warnings;
            state.insights = buildInsights(state.rows);
            state.exec = buildExecutive(state.rows, state.insights, state.errors, state.warnings);

            renderErrors(state.errors, state.warnings);
            renderTable(state.rows);
            setKpis(state.insights);
            if (execEl) execEl.textContent = state.exec;

            drawHistogram(histCanvas, state.rows.map((r) => r.pct));
            drawScatter(scatterCanvas, state.rows);
        }

        function clearAll() {
            if (inputEl) inputEl.value = '';
            try {
                if (window.localStorage) window.localStorage.removeItem(storageKey);
            } catch (e) {}
            state.rows = [];
            state.errors = [];
            state.warnings = [];
            renderErrors([], []);
            renderTable([]);
            setKpis({ totals: { total: 0, up: 0, down: 0, same: 0 }, impact: 0, avgUp: 0, avgDownAbs: 0 });
            if (execEl) execEl.textContent = '';
            drawHistogram(histCanvas, []);
            drawScatter(scatterCanvas, []);
        }

        function refreshVisibility() {
            const open = isPricingOpen();
            setPricingOpen(open);
            if (!open) return;
            try {
                const stored = window.localStorage ? window.localStorage.getItem(storageKey) : '';
                if (inputEl && stored && !String(inputEl.value || '').trim()) inputEl.value = stored;
            } catch (e) {}
            setTimeout(() => {
                drawHistogram(histCanvas, state.rows.map((r) => r.pct));
                drawScatter(scatterCanvas, state.rows);
            }, 30);
        }

        if (analyzeBtn) analyzeBtn.addEventListener('click', analyzeAndRender);
        if (clearBtn) clearBtn.addEventListener('click', clearAll);
        if (copyExecBtn) copyExecBtn.addEventListener('click', () => copyText(state.exec));
        if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => downloadFile('reajustes_hoteis.csv', rowsToCsv(state.rows), 'text/csv;charset=utf-8'));
        if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => downloadFile('reajustes_hoteis.json', JSON.stringify({ rows: state.rows, insights: state.insights, errors: state.errors, warnings: state.warnings }, null, 2), 'application/json'));

        window.addEventListener('hashchange', refreshVisibility);
        window.addEventListener('resize', function() {
            if (!isPricingOpen()) return;
            drawHistogram(histCanvas, state.rows.map((r) => r.pct));
            drawScatter(scatterCanvas, state.rows);
        });
        refreshVisibility();
    })();

    // Smooth Scroll (mantido)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href') || '';
            if (!targetId || targetId === '#' || targetId === '#!') return;
            if (targetId === '#contato') return;

            let targetElement = null;
            try {
                targetElement = document.querySelector(targetId);
            } catch (err) {
                return;
            }

            if (targetElement) {
                e.preventDefault();
                const headerOffset = 80;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
    
                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    });

    const extrasToggleBtn = document.getElementById('extras-toggle');
    const extrasCloseBtn = document.getElementById('extras-close');
    const extrasModal = document.getElementById('extras-modal');
    const extrasStateEl = document.getElementById('extras-state');
    const extrasContentEl = document.getElementById('extras-content');
    const extrasItems = Array.from(document.querySelectorAll('.extras-item'));

    let extrasActiveKey = 'passeios';
    let extrasLoadToken = 0;

    function setExtrasOpen(isOpen) {
        if (!extrasModal) return;
        extrasModal.classList.toggle('is-open', Boolean(isOpen));
        extrasModal.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }

    function setExtrasState(kind, message) {
        if (!extrasStateEl) return;
        if (!kind) {
            extrasStateEl.style.display = 'none';
            extrasStateEl.innerHTML = '';
            return;
        }
        extrasStateEl.style.display = 'flex';
        if (kind === 'loading') {
            extrasStateEl.innerHTML = `<span class="extras-spinner" aria-hidden="true"></span><span>${message || 'Carregando...'}</span>`;
            return;
        }
        extrasStateEl.innerHTML = `<i class="fas ${kind === 'error' ? 'fa-triangle-exclamation' : 'fa-circle-info'}"></i><span>${message || ''}</span>`;
    }

    function setExtrasActive(key) {
        extrasActiveKey = key;
        for (let i = 0; i < extrasItems.length; i++) {
            extrasItems[i].classList.toggle('is-active', extrasItems[i].getAttribute('data-extras') === key);
        }
    }

    function renderExtrasContent(title, cardsHtml) {
        if (!extrasContentEl) return;
        extrasContentEl.innerHTML = `
            <div class="details-name">${title}</div>
            <div class="extras-content-grid">${cardsHtml}</div>
        `.trim();
    }

    function cardHtml(name, desc, pills, meta) {
        const pillsHtml = (pills || [])
            .map((p) => `<span class="extras-pill"><i class="fas ${p.icon}"></i> ${p.text}</span>`)
            .join('');
        const infoId = meta && meta.infoId ? String(meta.infoId) : '';
        const infoLabel = meta && meta.infoLabel ? String(meta.infoLabel) : `Informações sobre ${name}`;
        const infoButtonHtml = infoId
            ? `<button type="button" class="extras-card__info" aria-label="${escapeHtml(infoLabel)}" title="Informações" aria-haspopup="dialog" aria-expanded="false" aria-controls="info-popover" data-id="${escapeHtml(infoId)}"><i class="fas fa-circle-info" aria-hidden="true"></i></button>`
            : '';
        const waItem = meta && meta.waItem ? meta.waItem : null;
        const waLabel = meta && meta.waLabel ? String(meta.waLabel) : `Falar no WhatsApp sobre ${name}`;
        const waHref = waItem ? buildCatalogWhatsAppHref(waItem) : '';
        const waButtonHtml = waItem
            ? `<a class="extras-card__wa whatsapp-direct" href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(waLabel)}" title="WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>`
            : '';
        const originalPrice = meta && meta.originalPrice ? String(meta.originalPrice) : '';
        const promoPrice = meta && meta.promoPrice ? String(meta.promoPrice) : '';
        const priceHtml = originalPrice && promoPrice
            ? meta.isInterior
                ? `<div class="extras-card__price extras-card__price--interior">
                        <div class="price-main">
                            <span class="price-main__label">Valor do box</span>
                            <strong class="price-main__value">${escapeHtml(originalPrice)}</strong>
                        </div>
                        <div class="price-special">
                            <div class="price-special__header">
                                <span class="price-special__label">Agendamento antecipado</span>
                                <strong class="price-special__value">${escapeHtml(promoPrice)}</strong>
                            </div>
                            <p class="price-special__note">Preço válido exclusivamente para agendamento antecipado.</p>
                        </div>
                    </div>`
                : `<div class="extras-card__price"><span class="price-dual"><span class="price-dual__original">${escapeHtml(originalPrice)}</span><span class="price-dual__promo">${escapeHtml(promoPrice)}</span></span></div>`
            : '';
        return `
            <div class="extras-card">
                ${waButtonHtml}${infoButtonHtml}
                <h4>${name}</h4>
                ${priceHtml}
                <p>${desc}</p>
                <div class="extras-meta">${pillsHtml}</div>
            </div>
        `.trim();
    }

    function loadExtrasOption(key) {
        const myToken = ++extrasLoadToken;
        setExtrasActive(key);
        setExtrasState('loading', 'Carregando conteúdo...');
        if (extrasContentEl) extrasContentEl.innerHTML = '';

        const finish = (fn) => {
            setTimeout(() => {
                if (myToken !== extrasLoadToken) return;
                fn();
            }, 220);
        };

        if (key === 'ilhas') {
            finish(() => {
                setExtrasState(null);
                const cards = [
                    cardHtml(
                        'Ilha dos Frades',
                        'Mar cristalino, clima exclusivo e paradas pensadas para fotos, banho e relaxamento. Experiência ideal para casais e famílias.',
                        [
                            { icon: 'fa-location-dot', text: 'Baía de Todos-os-Santos' },
                            { icon: 'fa-clock', text: 'Duração: 6h' }
                        ]
                    ),
                    cardHtml(
                        'Itaparica Premium',
                        'Travessia confortável e dia inteiro com liberdade para curtir praias, gastronomia e pontos históricos com suporte completo.',
                        [
                            { icon: 'fa-ship', text: 'Transporte: marítimo' },
                            { icon: 'fa-clock', text: 'Duração: 8h' }
                        ]
                    ),
                    cardHtml(
                        'Ilhas + Pôr do Sol',
                        'Um roteiro elegante para fechar o dia com uma paisagem memorável. Paradas estratégicas e clima leve do começo ao fim.',
                        [
                            { icon: 'fa-sun', text: 'Experiência: pôr do sol' },
                            { icon: 'fa-clock', text: 'Duração: 5h' }
                        ]
                    )
                ].join('');
                renderExtrasContent('Ilhas', cards);
            });
            return;
        }
        const HOTEIS_FIXOS = [
            {
                title: "Sauípe Resort",
                description: `✈️ Seu traslado começa aqui
        Aeroporto de Salvador → Costa do Sauípe.
        Conforto, segurança e pontualidade com motoristas experientes e veículos climatizados.
        📍 86 km | ⏱️ 1h20 a 1h40`
            },
            {
                title: "Guarajuba / Vila Galé Marés",
                description: `🌴 Sua viagem começa antes de chegar!
        Saia do aeroporto direto pro conforto até Guarajuba.
        Sem estresse, só relaxar no caminho.
        📍 48 km | ⏱️ 1h`
            },
            {
                title: "Iberostar Resort",
                description: `✈️ Do aeroporto direto pro paraíso!
        Traslado confortável até Praia do Forte.
        Relaxe e entre no clima das férias.
        📍 64 km | ⏱️ 1h`
            },
            {
                title: "Grand Palladium Imbassaí",
                description: `🌊 Traslado com conforto pela Linha Verde.
        Perfeito pra famílias e casais começarem bem a viagem.
        📍 70 km | ⏱️ 1h20`
            },
            {
                title: "Tivoli Eco Resort",
                description: `🌿 Chegue no seu refúgio com tranquilidade.
        Experiência pensada para relaxamento desde o trajeto.
        📍 60 km | ⏱️ 1h20`
            },
            {
                title: "Hotéis em Salvador",
                description: `🏙️ Transfer para os melhores hotéis da cidade.
        Conforto, praticidade e atendimento personalizado desde o aeroporto.`
            }
        ];
        if (key === 'hoteis') {
            finish(() => {

                const hotelsAPI = (catalogData || []).filter(
                    (x) => x.type === 'hotel' || /hotel/i.test(x.title)
                );

                // 🔥 junta API + fixos
                const allHotels = [...HOTEIS_FIXOS, ...hotelsAPI];

                if (!allHotels || allHotels.length === 0) {
                    setExtrasState('empty', 'Nenhum hotel disponível no momento.');
                    return;
                }

                setExtrasState(null);

                const cards = allHotels
                    .slice(0, 8)
                    .map((h) =>
                        cardHtml(
                            h.title.replace(/^Hotel\s+/i, ''),
                            h.description || 'Hospedagem com conforto e traslado incluso.',
                            h.basePrice
                                ? [
                                    { icon: 'fa-tag', text: `Base: R$ ${h.basePrice},00` },
                                    { icon: 'fa-location-dot', text: h.location || 'Salvador' }
                                ]
                                : [
                                    { icon: 'fa-shuttle-van', text: 'Transfer incluso' },
                                    { icon: 'fa-location-dot', text: 'Saída: Salvador' }
                                ]
                        )
                    )
                    .join('');

                renderExtrasContent('Hotéis e Resorts', cards);
            });

            return;
        }

        if (key === 'transfers') {
            finish(() => {
                setExtrasState('error', 'Não foi possível carregar Transfers agora. Tente novamente em instantes.');
            });
            return;
        }

        finish(() => {
            setExtrasState('empty', 'Conteúdo indisponível.');
        });
    }

    function loadExtrasOption(key) {
        const myToken = ++extrasLoadToken;
        setExtrasActive(key);
        setExtrasState('loading', 'Carregando conteudo...');
        if (extrasContentEl) extrasContentEl.innerHTML = '';

        const sectionMap = {
            passeios: {
                title: 'Passeios Turísticos',
                items: catalogData.filter((item) => item.type === 'tour'),
                pills: (item) => [
                    { icon: 'fa-tag', text: `Táxi: ${renderPriceDual(item.basePrice, true)}` },
                    { icon: 'fa-clock', text: item.duration || 'Sob consulta' },
                    { icon: 'fa-location-dot', text: item.departure || item.location || 'Saída sob consulta' }
                ]
            },
            hoteis: {
                title: 'Hotéis e Resorts',
                items: catalogData.filter((item) => item.type === 'hotel'),
                pills: (item) => [
                    { icon: 'fa-hotel', text: item.category || 'Hospedagem' },
                    { icon: 'fa-tag', text: `Táxi: ${renderPriceDual(item.basePrice, true)}` },
                    { icon: 'fa-location-dot', text: item.location || 'Bahia' }
                ]
            },
            transfers: {
                title: 'Transfers',
                items: catalogData.filter((item) => item.type === 'transfer'),
                pills: (item) => [
                    { icon: 'fa-shuttle-van', text: item.vehicle || 'Transfer' },
                    { icon: 'fa-tag', text: `Táxi: ${renderPriceDual(item.basePrice, true)}` },
                    { icon: 'fa-clock', text: item.duration || 'Sob consulta' }
                ]
            },
            interior: {
                title: 'Interior da Bahia',
                items: [
                    { title: 'Petrolina', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '500 km', duration: '7h aprox.', hours: 'Sob consulta', packagePrice: 'R$ 3.340,38', taxiPrice: 'R$ 1.700,00 Agendamento Antecipado' },
                    { title: 'Ilhéus', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '440 km', duration: '6h30 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.811,34', taxiPrice: 'R$ 1.500,00 Agendamento Antecipado' },
                    { title: 'Itabuna', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '430 km', duration: '6h15 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.617,09', taxiPrice: 'R$ 1.400,00 Agendamento Antecipado' },
                    { title: 'Lençóis', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '410 km', duration: '6h aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.738,08', taxiPrice: 'R$ 1.300,00 Agendamento Antecipado' },
                    { title: 'Paulo Afonso', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '450 km', duration: '7h30 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.898,11', taxiPrice: 'R$ 1.500,00 Agendamento Antecipado' },
                    { title: 'Jacobina', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '330 km', duration: '4h30 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.024,04', taxiPrice: 'R$ 1.100,00 Agendamento Antecipado' },
                    { title: 'Euclides da Cunha', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '320 km', duration: '4h20 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.137,61', taxiPrice: 'R$ 1.100,00 Agendamento Antecipado' },
                    { title: 'Aracaju', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '300 km', duration: '4h aprox.', hours: 'Sob consulta', packagePrice: 'R$ 1.861,74', taxiPrice: 'R$ 1.100,00 Agendamento Antecipado' },
                    { title: 'Itacaré', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '380 km', duration: '5h30 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.587,38', taxiPrice: 'R$ 1.300,00 Agendamento Antecipado' },
                    { title: 'Senhor do Bonfim', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '370 km', duration: '5h30 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.446,23', taxiPrice: 'R$ 1.300,00 Agendamento Antecipado' },
                    { title: 'Jequié', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '360 km', duration: '5h15 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 2.323,87', taxiPrice: 'R$ 1.250,00 Agendamento Antecipado' },
                    { title: 'Capim Grosso', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '270 km', duration: '3h45 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 1.893,70', taxiPrice: 'R$ 900,00 Agendamento Antecipado' },
                    { title: 'Itaberaba', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '270 km', duration: '3h45 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 1.893,79', taxiPrice: 'R$ 900,00 Agendamento Antecipado' },
                    { title: 'Alagoinhas', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '120 km', duration: '1h45 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 651,04', taxiPrice: 'R$ 450,00 Agendamento Antecipado' },
                    { title: 'Feira de Santana', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '120 km', duration: '1h45 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 661,33', taxiPrice: 'R$ 450,00 Agendamento Antecipado' },
                    { title: 'Cachoeira', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '115 km', duration: '1h35 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 668,18', taxiPrice: 'R$ 450,00 Agendamento Antecipado' },
                    { title: 'Candeias', description: 'Transfer direto com atendimento porta a porta e motorista credenciado.', departure: 'Aeroporto de Salvador (SSA)', distance: '50 km', duration: '1h10 aprox.', hours: 'Sob consulta', packagePrice: 'R$ 291,94', taxiPrice: 'R$ 220,00 Agendamento Antecipado' }
                ],
                pills: (item) => {
                    return [
                        { icon: 'fa-route', text: item.distance || 'Interior da Bahia' },
                        { icon: 'fa-clock', text: item.duration || 'Sob consulta' },
                        { icon: 'fa-location-dot', text: item.departure || 'Sob consulta' }
                    ];
                }
            }
        };

        setTimeout(() => {
            if (myToken !== extrasLoadToken) return;
            const config = sectionMap[key];
            if (!config || !Array.isArray(config.items) || config.items.length === 0) {
                setExtrasState('empty', 'Conteudo indisponivel.');
                return;
            }
            setExtrasState(null);
            const cards = config.items.map((item) => {
                const description = key === 'passeios' ? (item.description || '') : (item.longDescription || item.description || 'Informacoes em atualizacao.');
                if (key === 'interior') {
                    const distanceKm = parseDistanceKm(item.distance);
                    const referenceRaw = parseCurrencyLoose(item.packagePrice);
                    const rate = Calc && typeof Calc.interiorDiscountRateFromDistance === 'function'
                        ? Calc.interiorDiscountRateFromDistance(distanceKm)
                        : 0.45;
                    const pair = Calc && typeof Calc.discountedFareFromReference === 'function'
                        ? Calc.discountedFareFromReference(referenceRaw, rate)
                        : { reference: referenceRaw, promo: parseCurrencyLoose(item.taxiPrice), rate };
                    const originalText = formatCurrency(pair.reference);
                    const promoText = formatCurrency(pair.promo);
                    const pills = (config.pills(item) || []).concat([{ icon: 'fa-percent', text: `${Math.round((pair.rate || rate) * 100)}% OFF` }]);
                    const waItem = { ...item, packagePrice: originalText, taxiPrice: promoText, discountRate: pair.rate || rate };
                    const meta = {
                        waItem,
                        waLabel: `Falar no WhatsApp sobre ${item.title}`,
                        originalPrice: originalText,
                        promoPrice: promoText,
                        isInterior: true
                    };
                    return cardHtml(item.title, description, pills, meta);
                }

                const meta = key === 'passeios'
                    ? { infoId: item.id, infoLabel: `Detalhes do passeio: ${item.title}`, waItem: item, waLabel: `Falar no WhatsApp sobre ${item.title}` }
                    : { waItem: item, waLabel: `Falar no WhatsApp sobre ${item.title}` };
                return cardHtml(item.title, description, config.pills(item), meta);
            }).join('');
            renderExtrasContent(config.title, cards);
        }, 180);
    }

    if (extrasToggleBtn) {
        extrasToggleBtn.addEventListener('click', () => {
            if (!extrasModal) return;
            const isOpen = extrasModal.classList.contains('is-open');
            setExtrasOpen(!isOpen);
            if (!isOpen) loadExtrasOption(extrasActiveKey);
        });
    }
    if (extrasCloseBtn) {
        extrasCloseBtn.addEventListener('click', () => setExtrasOpen(false));
    }
    for (let i = 0; i < extrasItems.length; i++) {
        extrasItems[i].addEventListener('click', () => {
            const key = extrasItems[i].getAttribute('data-extras') || '';
            if (!key) return;
            if (!extrasModal || !extrasModal.classList.contains('is-open')) setExtrasOpen(true);
            loadExtrasOption(key);
        });
    }
    window.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (extrasModal && extrasModal.classList.contains('is-open')) setExtrasOpen(false);
    });
});

const toggleBtn = document.getElementById('toggle-details');
const detailsContent = document.getElementById('details-content');
const arrow = document.getElementById('arrow');

if (toggleBtn && detailsContent && arrow) {
    toggleBtn.addEventListener('click', () => {
        detailsContent.classList.toggle('open');
        arrow.classList.toggle('rotate');
    });
}

function atualizarDetalhes(passeioId) {
    const detailsContent = document.getElementById('details-content');
    if (!detailsContent || typeof DETALHES_PASSEIOS === 'undefined') return;

    const texto = DETALHES_PASSEIOS[passeioId] || DETALHES_PASSEIOS["default"];

    detailsContent.innerHTML = `<p>${texto}</p>`;
}

function abrirModal(passeioId, nomePasseio) {
    document.getElementById('modal-destination-title').innerText = nomePasseio;

    // 👇 aqui entra a mágica
    atualizarDetalhes(passeioId);
}

document.querySelectorAll('.whatsapp-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const passeioId = btn.getAttribute('data-id');
        const nomePasseio = btn.getAttribute('data-destination');

        abrirModal(passeioId, nomePasseio);
    });
});
}

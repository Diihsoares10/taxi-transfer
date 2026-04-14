(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.ZapCalc = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    function sanitizeDigits(value) {
        return String(value || '').replace(/[^\d]/g, '');
    }

    function normalizePhoneNumber(raw) {
        const digits = sanitizeDigits(raw);
        if (digits.length < 10 || digits.length > 15) return null;
        return digits;
    }

    function dayCountFromDates(selectedDates) {
        if (!Array.isArray(selectedDates)) return 0;
        if (selectedDates.length === 0) return 0;
        if (selectedDates.length === 1 && selectedDates[0] instanceof Date) return 1;
        if (selectedDates.length >= 2 && selectedDates[0] instanceof Date && selectedDates[1] instanceof Date) {
            const d1 = selectedDates[0];
            const d2 = selectedDates[1];
            const start = d1 <= d2 ? d1 : d2;
            const end = d1 <= d2 ? d2 : d1;
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays + 1;
        }
        return 0;
    }

    function guestsFromBooking(selectValue, customValue) {
        if (selectValue === 'custom') {
            return taxiPassengersFromInput(customValue);
        }
        return taxiPassengersFromInput(selectValue);
    }

    function guestsFromSchedule(inputValue) {
        return taxiPassengersFromInput(inputValue);
    }

    function taxiPassengersFromInput(inputValue) {
        const n = parseInt(String(inputValue || ''), 10);
        if (!Number.isFinite(n) || n < 1 || n > 4) return 0;
        return n;
    }

    function calculateReservationFare(basePrice, passengers) {
        const price = Number(basePrice);
        if (!Number.isFinite(price) || price <= 0) return 0;
        if (!taxiPassengersFromInput(passengers)) return 0;
        return price;
    }

    function calculateTaxiFare(basePrice, passengers) {
        return calculateReservationFare(basePrice, passengers);
    }

    function roundToCents(value) {
        const n = Number(value);
        if (!Number.isFinite(n)) return 0;
        return Math.round(n * 100) / 100;
    }

    function formatCurrencyBR(value) {
        const n = Number(value);
        if (!Number.isFinite(n)) return 'R$ 0,00';
        return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function discountedPairFromPromo(promoPrice, discountRate) {
        const promo = Number(promoPrice);
        const rate = Number.isFinite(Number(discountRate)) ? Number(discountRate) : 0.35;
        if (!Number.isFinite(promo) || promo <= 0) {
            return { reference: 0, promo: 0, rate };
        }
        const clamped = Math.min(0.4, Math.max(0.3, rate));
        const reference = promo / (1 - clamped);
        return { reference: roundToCents(reference), promo: roundToCents(promo), rate: clamped };
    }

    function discountedPairFromPromoFixed(promoPrice, discountRate) {
        const promo = Number(promoPrice);
        const rate = Number.isFinite(Number(discountRate)) ? Number(discountRate) : 0;
        if (!Number.isFinite(promo) || promo <= 0) {
            return { reference: 0, promo: 0, rate };
        }
        const clamped = Math.min(0.8, Math.max(0.05, rate));
        const reference = promo / (1 - clamped);
        return { reference: roundToCents(reference), promo: roundToCents(promo), rate: clamped };
    }

    function interiorDiscountRateFromDistance(distanceKm) {
        const km = Number(distanceKm);
        if (!Number.isFinite(km) || km <= 0) return 0.45;
        if (km >= 400) return 0.49;
        if (km >= 300) return 0.45;
        if (km >= 200) return 0.4;
        if (km >= 100) return 0.3;
        return 0.25;
    }

    function discountedFareFromReference(referencePrice, discountRate) {
        const reference = Number(referencePrice);
        const rate = Number.isFinite(Number(discountRate)) ? Number(discountRate) : 0;
        if (!Number.isFinite(reference) || reference <= 0) {
            return { reference: 0, promo: 0, rate };
        }
        const clamped = Math.min(0.8, Math.max(0.05, rate));
        const promo = reference * (1 - clamped);
        return { reference: roundToCents(reference), promo: roundToCents(promo), rate: clamped };
    }

    function dateRangeText(selectedDates, locale) {
        if (!Array.isArray(selectedDates) || selectedDates.length === 0) return '';
        const loc = locale || 'pt-BR';
        if (selectedDates.length === 1 && selectedDates[0] instanceof Date) {
            return selectedDates[0].toLocaleDateString(loc);
        }
        if (selectedDates.length >= 2 && selectedDates[0] instanceof Date && selectedDates[1] instanceof Date) {
            const d1 = selectedDates[0];
            const d2 = selectedDates[1];
            const start = d1 <= d2 ? d1 : d2;
            const end = d1 <= d2 ? d2 : d1;
            return `De ${start.toLocaleDateString(loc)} até ${end.toLocaleDateString(loc)}`;
        }
        return '';
    }

    return {
        sanitizeDigits,
        normalizePhoneNumber,
        dayCountFromDates,
        guestsFromBooking,
        guestsFromSchedule,
        calculateReservationFare,
        taxiPassengersFromInput,
        calculateTaxiFare,
        roundToCents,
        formatCurrencyBR,
        discountedPairFromPromo,
        discountedPairFromPromoFixed,
        interiorDiscountRateFromDistance,
        discountedFareFromReference,
        dateRangeText
    };
});

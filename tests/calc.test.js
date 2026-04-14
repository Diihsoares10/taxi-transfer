const assert = require('assert');
const Calc = require('../calc.js');

function test(name, fn) {
    try {
        fn();
        process.stdout.write(`ok - ${name}\n`);
    } catch (err) {
        process.stderr.write(`not ok - ${name}\n`);
        throw err;
    }
}

test('dayCountFromDates returns 0 for empty', () => {
    assert.strictEqual(Calc.dayCountFromDates([]), 0);
});

test('dayCountFromDates returns 1 for single date', () => {
    assert.strictEqual(Calc.dayCountFromDates([new Date('2026-03-10')]), 1);
});

test('dayCountFromDates counts inclusive range ascending', () => {
    const d1 = new Date('2026-03-10T00:00:00Z');
    const d2 = new Date('2026-03-12T00:00:00Z');
    assert.strictEqual(Calc.dayCountFromDates([d1, d2]), 3);
});

test('dayCountFromDates counts inclusive range descending', () => {
    const d1 = new Date('2026-03-12T00:00:00Z');
    const d2 = new Date('2026-03-10T00:00:00Z');
    assert.strictEqual(Calc.dayCountFromDates([d1, d2]), 3);
});

test('guestsFromBooking parses fixed select values', () => {
    assert.strictEqual(Calc.guestsFromBooking('3', ''), 3);
});

test('guestsFromBooking parses custom values 1-4', () => {
    assert.strictEqual(Calc.guestsFromBooking('custom', '1'), 1);
    assert.strictEqual(Calc.guestsFromBooking('custom', '4'), 4);
});

test('guestsFromBooking rejects invalid custom values', () => {
    assert.strictEqual(Calc.guestsFromBooking('custom', ''), 0);
    assert.strictEqual(Calc.guestsFromBooking('custom', '0'), 0);
    assert.strictEqual(Calc.guestsFromBooking('custom', '5'), 0);
});

test('guestsFromSchedule parses and bounds 1-4', () => {
    assert.strictEqual(Calc.guestsFromSchedule('1'), 1);
    assert.strictEqual(Calc.guestsFromSchedule('4'), 4);
    assert.strictEqual(Calc.guestsFromSchedule('0'), 0);
    assert.strictEqual(Calc.guestsFromSchedule('5'), 0);
});

test('calculateReservationFare keeps fixed fare for 1 to 4 passengers', () => {
    assert.strictEqual(Calc.calculateReservationFare(250, 1), 250);
    assert.strictEqual(Calc.calculateReservationFare(250, 2), 250);
    assert.strictEqual(Calc.calculateReservationFare(250, 3), 250);
    assert.strictEqual(Calc.calculateReservationFare(250, 4), 250);
});

test('calculateReservationFare rejects reservations outside the 1-4 range', () => {
    assert.strictEqual(Calc.calculateReservationFare(250, 0), 0);
    assert.strictEqual(Calc.calculateReservationFare(250, 5), 0);
});

test('taxiPassengersFromInput bounds 1-4', () => {
    assert.strictEqual(Calc.taxiPassengersFromInput(''), 0);
    assert.strictEqual(Calc.taxiPassengersFromInput('0'), 0);
    assert.strictEqual(Calc.taxiPassengersFromInput('1'), 1);
    assert.strictEqual(Calc.taxiPassengersFromInput('4'), 4);
    assert.strictEqual(Calc.taxiPassengersFromInput('5'), 0);
});

test('calculateTaxiFare returns fixed fare for 1-4 passengers', () => {
    assert.strictEqual(Calc.calculateTaxiFare(120, 1), 120);
    assert.strictEqual(Calc.calculateTaxiFare(120, 2), 120);
    assert.strictEqual(Calc.calculateTaxiFare(120, 3), 120);
    assert.strictEqual(Calc.calculateTaxiFare(120, 4), 120);
    assert.strictEqual(Calc.calculateTaxiFare(120, 0), 0);
    assert.strictEqual(Calc.calculateTaxiFare(120, 5), 0);
});

test('formatCurrencyBR formats BRL with two decimals', () => {
    assert.strictEqual(Calc.formatCurrencyBR(0), 'R$\u00a00,00');
    assert.strictEqual(Calc.formatCurrencyBR(55), 'R$\u00a055,00');
});

test('discountedPairFromPromo keeps discount between 30-40%', () => {
    const out = Calc.discountedPairFromPromo(100, 0.2);
    assert.ok(out.reference > out.promo);
    const computed = 1 - out.promo / out.reference;
    assert.ok(computed >= 0.3 && computed <= 0.4);
});

test('interiorDiscountRateFromDistance uses tiers', () => {
    assert.strictEqual(Calc.interiorDiscountRateFromDistance(50), 0.25);
    assert.strictEqual(Calc.interiorDiscountRateFromDistance(120), 0.3);
    assert.strictEqual(Calc.interiorDiscountRateFromDistance(270), 0.4);
    assert.strictEqual(Calc.interiorDiscountRateFromDistance(330), 0.45);
    assert.strictEqual(Calc.interiorDiscountRateFromDistance(500), 0.49);
});

test('discountedFareFromReference applies rate without 30-40 clamp', () => {
    const out = Calc.discountedFareFromReference(1000, 0.49);
    assert.strictEqual(out.reference, 1000);
    assert.strictEqual(out.promo, 510);
});

test('discountedPairFromPromoFixed applies rate without 30-40 clamp', () => {
    const out = Calc.discountedPairFromPromoFixed(510, 0.49);
    assert.strictEqual(out.promo, 510);
    assert.strictEqual(out.reference, 1000);
});

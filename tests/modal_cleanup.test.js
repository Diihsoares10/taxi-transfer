const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Cleanup = require('../modal_cleanup.js');
const Script = require('../script.js');

function test(name, fn) {
    try {
        fn();
        process.stdout.write(`ok - ${name}\n`);
    } catch (err) {
        process.stderr.write(`not ok - ${name}\n`);
        throw err;
    }
}

test('shouldRestorePreviousSimulation is always false', () => {
    assert.strictEqual(Cleanup.shouldRestorePreviousSimulation(), false);
});

test('clearSharedSelection resets guests and selectedDates', () => {
    const shared = { guests: 4, selectedDates: [new Date()] };
    Cleanup.clearSharedSelection(shared);
    assert.strictEqual(shared.guests, 0);
    assert.deepStrictEqual(shared.selectedDates, []);
});

test('clearRuntimeState resets all runtime fields', () => {
    const runtime = {
        currentDestination: 'X',
        selectedDates: [new Date()],
        scheduleSelectedDates: [new Date()],
        scheduleBasePrice: 250,
        scheduleHotelData: { title: 'Hotel' }
    };
    const out = Cleanup.clearRuntimeState(runtime);
    assert.strictEqual(out.currentDestination, '');
    assert.deepStrictEqual(out.selectedDates, []);
    assert.deepStrictEqual(out.scheduleSelectedDates, []);
    assert.strictEqual(out.scheduleBasePrice, 0);
    assert.strictEqual(out.scheduleHotelData, null);
});

test('index.html includes schedule modal and keeps booking selects', () => {
    const htmlPath = path.join(__dirname, '..', 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes('id="sa-modal"'));
    assert.ok(html.includes('id="sa-form"'));
    assert.ok(html.includes('id="schedule-now"'));
    assert.ok(html.includes('id="booking-time"'));
    assert.ok(html.includes('id="booking-hotel-info"'));
    assert.ok(html.includes('id="booking-trip-type"'));
    assert.ok(html.includes('id="booking-pickup-address"'));
    assert.ok(html.includes('name="sa-trip"'));
    assert.ok(html.includes('id="sa-destination-type"'));
    assert.ok(html.includes('id="sa-date"'));
    assert.ok(html.includes('id="sa-time"'));
    assert.ok(html.includes('id="site-review-form"'));
    assert.ok(html.includes('id="reviews-jsonld"'));
});

test('buildWhatsAppUrlForPhone encodes message and normalizes phone digits', () => {
    const message = 'Olá!\nDestino: Teste';
    const url = Script.buildWhatsAppUrlForPhone('55 (71) 99311-2215', message);
    assert.ok(url.startsWith('https://wa.me/5571993112215?text='));
    const encoded = url.split('?text=')[1];
    assert.strictEqual(decodeURIComponent(encoded), message);
});

test('buildTripLines formats trip summary', () => {
    const lines = Script.buildTripLines('CURRENT_TO_AIRPORT', 'Rua X, 123', 'Aeroporto de Salvador (SSA)');
    assert.ok(lines.trip.includes('Local atual'));
    assert.ok(lines.origin.includes('Rua X'));
    assert.ok(lines.destination.includes('Aeroporto'));
});

test('styles.css includes schedule-form selectors', () => {
    const cssPath = path.join(__dirname, '..', 'css', 'styles.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    assert.ok(css.includes('.sa-modal'));
    assert.ok(css.includes('.sa-form__control'));
});

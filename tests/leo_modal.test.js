const assert = require('assert');
const { createLeoModalController } = require('../script.js');

function test(name, fn) {
    try {
        fn();
        process.stdout.write(`ok - ${name}\n`);
    } catch (err) {
        process.stderr.write(`not ok - ${name}\n`);
        throw err;
    }
}

function createClassList() {
    const set = new Set();
    return {
        add(c) { set.add(c); },
        remove(c) { set.delete(c); },
        contains(c) { return set.has(c); }
    };
}

function createMockElement() {
    const attrs = {};
    return {
        classList: createClassList(),
        setAttribute(name, value) { attrs[name] = String(value); },
        getAttribute(name) { return attrs[name]; }
    };
}

test('createLeoModalController open/close toggles aria-hidden and body overflow', () => {
    const modalEl = createMockElement();
    const dialogEl = createMockElement();
    const bodyEl = { style: { overflow: 'auto' } };
    let active = { focusCalled: 0, focus() { this.focusCalled += 1; } };
    const closeBtn = { focusCalled: 0, focus() { this.focusCalled += 1; active = this; } };

    const ctrl = createLeoModalController({
        modalEl,
        dialogEl,
        closeBtn,
        bodyEl,
        getActiveElement: () => active
    });

    ctrl.open();
    assert.ok(modalEl.classList.contains('is-open'));
    assert.strictEqual(modalEl.getAttribute('aria-hidden'), 'false');
    assert.strictEqual(bodyEl.style.overflow, 'hidden');
    assert.strictEqual(closeBtn.focusCalled, 1);

    ctrl.close();
    assert.ok(!modalEl.classList.contains('is-open'));
    assert.strictEqual(modalEl.getAttribute('aria-hidden'), 'true');
    assert.strictEqual(bodyEl.style.overflow, 'auto');
});

test('createLeoModalController closes on overlay click', () => {
    const modalEl = createMockElement();
    const bodyEl = { style: { overflow: 'auto' } };
    const closeBtn = { focus() {} };

    const ctrl = createLeoModalController({ modalEl, closeBtn, bodyEl });
    ctrl.open();
    ctrl.onOverlayClick({ target: modalEl });
    assert.ok(!modalEl.classList.contains('is-open'));
});

test('createLeoModalController closes on Escape', () => {
    const modalEl = createMockElement();
    const bodyEl = { style: { overflow: 'auto' } };
    const closeBtn = { focus() {} };
    let prevented = 0;

    const ctrl = createLeoModalController({ modalEl, closeBtn, bodyEl });
    ctrl.open();
    ctrl.onKeyDown({ key: 'Escape', preventDefault() { prevented += 1; } });
    assert.strictEqual(prevented, 1);
    assert.ok(!modalEl.classList.contains('is-open'));
});

test('createLeoModalController traps focus on Tab and Shift+Tab', () => {
    const modalEl = createMockElement();
    const dialogEl = createMockElement();
    const bodyEl = { style: { overflow: 'auto' } };

    let activeEl = null;
    const first = { id: 'first', focus() { activeEl = first; } };
    const last = { id: 'last', focus() { activeEl = last; } };
    const closeBtn = { focus() { activeEl = closeBtn; } };

    const ctrl = createLeoModalController({
        modalEl,
        dialogEl,
        closeBtn,
        bodyEl,
        getActiveElement: () => activeEl,
        getFocusableElements: () => [first, last]
    });

    ctrl.open();

    activeEl = last;
    let prevented = 0;
    ctrl.onKeyDown({ key: 'Tab', shiftKey: false, preventDefault() { prevented += 1; } });
    assert.strictEqual(prevented, 1);
    assert.strictEqual(activeEl, first);

    activeEl = first;
    prevented = 0;
    ctrl.onKeyDown({ key: 'Tab', shiftKey: true, preventDefault() { prevented += 1; } });
    assert.strictEqual(prevented, 1);
    assert.strictEqual(activeEl, last);
});


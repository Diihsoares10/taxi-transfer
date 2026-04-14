(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.ZapModalCleanup = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    function clearSharedSelection(sharedSelection) {
        if (!sharedSelection || typeof sharedSelection !== 'object') return;
        sharedSelection.guests = 0;
        sharedSelection.selectedDates = [];
    }

    function clearRuntimeState(runtime) {
        const r = runtime && typeof runtime === 'object' ? runtime : {};
        r.currentDestination = '';
        r.selectedDates = [];
        r.scheduleSelectedDates = [];
        r.scheduleBasePrice = 0;
        r.scheduleHotelData = null;
        return r;
    }

    function shouldRestorePreviousSimulation() {
        return false;
    }

    return {
        clearSharedSelection,
        clearRuntimeState,
        shouldRestorePreviousSimulation
    };
});


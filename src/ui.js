/*
 * OB-Xd UI for Move Anything
 *
 * Multi-bank preset browser.
 * Drop any .fxb file into the presets/ folder via FTP — it appears here automatically.
 *
 * Navigation:
 *   - Jog wheel: scroll presets (or banks when in bank-select mode)
 *   - Jog click: enter bank / load preset
 *   - Up button: back to bank list from preset list
 *   - Down button: next preset shortcut from playing screen
 *
 * GPL-3.0 License
 */

import { createSoundGeneratorUI } from '/data/UserData/move-anything/shared/sound_generator_ui.mjs';

/* UI states */
const MODE_PLAYING     = 'playing';
const MODE_BANK_LIST   = 'bank_list';
const MODE_PRESET_LIST = 'preset_list';

let uiMode = MODE_PLAYING;
let bankListCursor = 0;
let bankCount = 0;
let bankNames = [];

/* -------------------------------------------------------
 * Helpers
 * ----------------------------------------------------- */

function fetchBankNames() {
    bankCount = parseInt(host_module_get_param('bank_count') || '0', 10);
    bankNames = [];
    for (let i = 0; i < bankCount; i++) {
        bankNames.push(host_module_get_param('bank_name_' + i) || ('Bank ' + (i + 1)));
    }
    const cur = parseInt(host_module_get_param('bank') || '0', 10);
    bankListCursor = (cur >= 0 && cur < bankCount) ? cur : 0;
}

function switchToBank(idx) {
    host_module_set_param('bank', String(idx));
    bankListCursor = idx;
}

function enterBankList() {
    fetchBankNames();
    uiMode = MODE_BANK_LIST;
}

function enterPresetList() {
    uiMode = MODE_PRESET_LIST;
}

function enterPlaying() {
    uiMode = MODE_PLAYING;
}

/* -------------------------------------------------------
 * Display rendering
 * ----------------------------------------------------- */

function renderDisplay(state) {
    const bankName   = host_module_get_param('bank_name') || 'OB-Xd';
    const presetIdx  = state.currentPreset || 0;
    const presetCount = state.presetCount || 1;
    const presetName = state.currentPresetName || 'Init';

    if (uiMode === MODE_BANK_LIST) {
        host_display_clear();
        host_display_text(0, 0, 'SELECT BANK', 'small');
        host_display_hline(0, 8, 128);

        const visibleRows = 4;
        const startRow = Math.max(0, bankListCursor - Math.floor(visibleRows / 2));

        for (let i = 0; i < visibleRows; i++) {
            const idx = startRow + i;
            if (idx >= bankCount) break;
            const y = 12 + i * 11;
            const name = (bankNames[idx] || ('Bank ' + (idx + 1))).substring(0, 18);
            if (idx === bankListCursor) {
                host_display_rect_fill(0, y - 1, 128, 10);
                host_display_text_inv(2, y, name, 'small');
            } else {
                host_display_text(2, y, name, 'small');
            }
        }
        host_display_hline(0, 56);
        host_display_text(0, 57, 'JOG:scroll  PRESS:select', 'tiny');

    } else if (uiMode === MODE_PRESET_LIST) {
        host_display_clear();
        host_display_text(0, 0, bankName.substring(0, 16), 'small');
        host_display_hline(0, 8, 128);

        const visibleRows = 4;
        const startRow = Math.max(0, presetIdx - Math.floor(visibleRows / 2));

        for (let i = 0; i < visibleRows; i++) {
            const idx = startRow + i;
            if (idx >= presetCount) break;
            const y = 12 + i * 11;
            const numStr = String(idx + 1).padStart(2, '0');
            const label = (numStr + ' ' + (idx === presetIdx ? presetName : '---')).substring(0, 20);
            if (idx === presetIdx) {
                host_display_rect_fill(0, y - 1, 128, 10);
                host_display_text_inv(2, y, label, 'small');
            } else {
                host_display_text(2, y, label, 'small');
            }
        }
        host_display_hline(0, 56);
        host_display_text(0, 57, 'UP:banks  JOG:scroll/load', 'tiny');

    } else {
        /* Playing */
        host_display_clear();
        host_display_text(0, 0, bankName.substring(0, 20), 'small');
        host_display_hline(0, 8, 128);
        host_display_text(4, 14, presetName.substring(0, 16), 'medium');
        const counter = String(presetIdx + 1).padStart(2, '0') + '/' + String(presetCount).padStart(2, '0');
        host_display_text(90, 14, counter, 'small');
        host_display_hline(0, 48);
        if (bankCount > 1) {
            host_display_text(0, 50, 'JOG:preset  UP:banks', 'tiny');
        } else {
            host_display_text(0, 50, 'JOG:scroll preset', 'tiny');
        }
    }

    host_display_flush();
}

/* -------------------------------------------------------
 * UI setup
 * ----------------------------------------------------- */

const ui = createSoundGeneratorUI({
    moduleName: 'OB-Xd',

    onInit: (state) => {
        fetchBankNames();
        uiMode = MODE_PLAYING;
    },

    onTick: (state) => {
        renderDisplay(state);
    },

    onPresetChange: (preset) => {
        host_module_set_param('all_notes_off', '1');
        if (uiMode === MODE_PRESET_LIST) enterPlaying();
    },

    onJogScroll: (state, delta) => {
        if (uiMode === MODE_BANK_LIST) {
            bankListCursor = Math.max(0, Math.min(bankCount - 1, bankListCursor + delta));
        } else if (uiMode === MODE_PRESET_LIST) {
            const newPreset = Math.max(0, Math.min((state.presetCount || 1) - 1, (state.currentPreset || 0) + delta));
            host_module_set_param('preset', String(newPreset));
        } else {
            const newPreset = Math.max(0, Math.min((state.presetCount || 1) - 1, (state.currentPreset || 0) + delta));
            host_module_set_param('preset', String(newPreset));
        }
    },

    onJogPress: (state) => {
        if (uiMode === MODE_BANK_LIST) {
            switchToBank(bankListCursor);
            enterPresetList();
        } else if (uiMode === MODE_PRESET_LIST) {
            enterPlaying();
        } else {
            enterPresetList();
        }
    },

    onUpPress: (state) => {
        if (uiMode === MODE_PRESET_LIST) {
            enterBankList();
        } else if (uiMode === MODE_BANK_LIST) {
            enterPlaying();
        } else {
            if (bankCount > 1) {
                enterBankList();
            } else {
                enterPresetList();
            }
        }
    },

    onDownPress: (state) => {
        if (uiMode === MODE_PLAYING) {
            const newPreset = Math.min((state.presetCount || 1) - 1, (state.currentPreset || 0) + 1);
            host_module_set_param('preset', String(newPreset));
        }
    },

    showPolyphony: true,
    showOctave: true,
});

globalThis.init = ui.init;
globalThis.tick = ui.tick;
globalThis.onMidiMessageInternal = ui.onMidiMessageInternal;
globalThis.onMidiMessageExternal = ui.onMidiMessageExternal;

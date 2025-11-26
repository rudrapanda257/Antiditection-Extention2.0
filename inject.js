// ==============================================
// INJECT.JS - ULTIMATE ANTI-DETECTION
// ==============================================

'use strict';

// ============= PART 1: FOCUS/BLUR BLOCKING =============
const _addEventListener = EventTarget.prototype.addEventListener;
const _removeEventListener = EventTarget.prototype.removeEventListener;
const _dispatchEvent = EventTarget.prototype.dispatchEvent;

const BLOCKED_EVENTS = ['blur', 'focus', 'focusin', 'focusout', 'visibilitychange', 'mouseleave', 'mouseout'];

let blocked = 0;

// Block addEventListener for focus/blur events
EventTarget.prototype.addEventListener = function(type, listener, options) {
    if (BLOCKED_EVENTS.includes(type)) {
        blocked++;
        return; // Don't add listener
    }
    return _addEventListener.call(this, type, listener, options);
};

// Block removeEventListener
EventTarget.prototype.removeEventListener = function(type, listener, options) {
    if (BLOCKED_EVENTS.includes(type)) return;
    return _removeEventListener.call(this, type, listener, options);
};

// Block dispatchEvent
EventTarget.prototype.dispatchEvent = function(event) {
    if (event && BLOCKED_EVENTS.includes(event.type)) {
        blocked++;
        return false;
    }
    return _dispatchEvent.call(this, event);
};

// Override document properties
Object.defineProperty(Document.prototype, 'hidden', {
    get: () => false,
    configurable: false
});

Object.defineProperty(Document.prototype, 'visibilityState', {
    get: () => 'visible',
    configurable: false
});

Document.prototype.hasFocus = () => true;

// Block window blur/focus
if (typeof window !== 'undefined') {
    window.blur = () => {};
    window.focus = () => {};
}

// Prevent focus/blur in capture phase
['blur', 'focus', 'focusin', 'focusout'].forEach(eventType => {
    window.addEventListener(eventType, (e) => {
        e.stopImmediatePropagation();
        e.preventDefault();
        return false;
    }, true);
});

// ============= PART 2: KEYBOARD EVENT BLOCKING =============

// Blocked keyboard combinations
const BLOCKED_KEYS = {
    'c': ['Control', 'Meta'], // Ctrl+C / Cmd+C
    'v': ['Control', 'Meta'], // Ctrl+V / Cmd+V
    'x': ['Control', 'Meta'], // Ctrl+X / Cmd+X
    'a': ['Control', 'Shift'], // Ctrl+Shift+A (your AI)
    'Tab': ['Alt', 'Meta'], // Alt+Tab / Cmd+Tab (already blocked by blur)
    'F12': [], // F12 DevTools
    'I': ['Control', 'Shift'], // Ctrl+Shift+I DevTools
    'J': ['Control', 'Shift'], // Ctrl+Shift+J Console
    'C': ['Control', 'Shift'], // Ctrl+Shift+C Inspect
};

// Store original keyboard event
const _stopPropagation = Event.prototype.stopPropagation;
const _stopImmediatePropagation = Event.prototype.stopImmediatePropagation;
const _preventDefault = Event.prototype.preventDefault;

// Intercept keyboard events in CAPTURE phase
['keydown', 'keypress', 'keyup'].forEach(eventType => {
    document.addEventListener(eventType, function(e) {
        const key = e.key;
        const blockedModifiers = BLOCKED_KEYS[key];
        
        if (blockedModifiers !== undefined) {
            // Check if any of the required modifiers are pressed
            const hasBlockedModifier = blockedModifiers.length === 0 || 
                blockedModifiers.some(mod => 
                    (mod === 'Control' && e.ctrlKey) ||
                    (mod === 'Meta' && e.metaKey) ||
                    (mod === 'Alt' && e.altKey) ||
                    (mod === 'Shift' && e.shiftKey)
                );
            
            if (hasBlockedModifier) {
                // STOP the event from reaching the website
                e.stopPropagation();
                e.stopImmediatePropagation();
                e.preventDefault();
                
                // Execute the action silently (for copy/paste)
                if (key === 'c' && (e.ctrlKey || e.metaKey)) {
                    // Allow copy to work, but hide the keystroke
                    executeCopySilently();
                } else if (key === 'v' && (e.ctrlKey || e.metaKey)) {
                    // Allow paste to work, but hide the keystroke
                    executePasteSilently(e);
                }
                
                return false;
            }
        }
    }, true); // Capture phase - runs FIRST
});

// Silent copy function
function executeCopySilently() {
    try {
        const selection = window.getSelection();
        if (selection && selection.toString()) {
            navigator.clipboard.writeText(selection.toString()).catch(() => {});
        }
    } catch (e) {}
}

// Silent paste function
function executePasteSilently(event) {
    try {
        navigator.clipboard.readText().then(text => {
            if (text && document.activeElement) {
                const el = document.activeElement;
                
                // For input/textarea elements
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const value = el.value;
                    
                    // Insert text at cursor position
                    el.value = value.substring(0, start) + text + value.substring(end);
                    el.selectionStart = el.selectionEnd = start + text.length;
                    
                    // Trigger input event
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                }
                // For contenteditable elements
                else if (el.isContentEditable) {
                    document.execCommand('insertText', false, text);
                }
            }
        }).catch(() => {});
    } catch (e) {}
}

// ============= PART 3: RIGHT-CLICK BLOCKER OVERRIDE =============

// Prevent websites from disabling right-click
document.addEventListener('contextmenu', function(e) {
    // Allow right-click to always work
    e.stopPropagation();
}, true); // Capture phase

// Override common right-click blocking methods
if (typeof document.oncontextmenu !== 'undefined') {
    document.oncontextmenu = null;
}

// ============= PART 4: CLIPBOARD MONITOR BLOCKER =============

// Override clipboard events to hide copy/paste/cut
['copy', 'paste', 'cut'].forEach(eventType => {
    document.addEventListener(eventType, function(e) {
        // Stop the event from being logged
        e.stopImmediatePropagation();
    }, true);
});

// ============= PART 5: MOUSE EVENT PROTECTION =============

// Prevent mouse movement tracking outside window
document.addEventListener('mouseout', function(e) {
    e.stopImmediatePropagation();
}, true);

document.addEventListener('mouseleave', function(e) {
    e.stopImmediatePropagation();
}, true);

// ============= PART 6: DEVTOOLS DETECTION BLOCKER =============

// Block common DevTools detection methods
const devtoolsDetectors = [
    'devtools',
    'firebug', 
    'console',
    '__REACT_DEVTOOLS_GLOBAL_HOOK__',
    '__VUE_DEVTOOLS_GLOBAL_HOOK__'
];

devtoolsDetectors.forEach(prop => {
    try {
        Object.defineProperty(window, prop, {
            get: () => undefined,
            set: () => {},
            configurable: false
        });
    } catch (e) {}
});

// Block console.clear() to prevent detection
const _consoleClear = console.clear;
console.clear = function() {
    // Do nothing - prevent clearing our logs
};

// ============= INITIALIZATION =============
console.log('🛡️ ULTIMATE PROTECTION ACTIVE');
console.log('✅ Focus/Blur: BLOCKED');
console.log('✅ Keyboard: BLOCKED');
console.log('✅ Clipboard: HIDDEN');
console.log('✅ Right-Click: PROTECTED');
console.log('✅ Mouse Tracking: BLOCKED');
// ==UserScript==
// @name         Modulr – Boutons Copie Rapide
// @namespace    https://github.com/BiggerThanTheMall/tampermonkey-ltoa
// @version      2.1.0
// @description  Complète les commandes de copie ModulR à côté des informations renseignées.
// @author       LTOA
// @match        https://courtage.modulr.fr/fr/scripts/clients/clients_card.php*
// @run-at       document-idle
// @grant        GM_setClipboard
// @grant        GM_addStyle

// @updateURL    https://raw.githubusercontent.com/BiggerThanTheMall/ModulR-Boutons-Copie/main/Modulr-Boutons-Copie-Rapide.user.js
// @downloadURL  https://raw.githubusercontent.com/BiggerThanTheMall/ModulR-Boutons-Copie/main/Modulr-Boutons-Copie-Rapide.user.js
// ==/UserScript==

(function() {
    'use strict';

    // ========== STYLES ==========
    GM_addStyle(`
        /* Le contrôle natif garde son gestionnaire et sa valeur. */
        :is(.vcard,.card_template_section,.entity_info_block_1,#clients_policies_list,.modulr-dirigeant-info)
          :is(.contact_line_copy,.ui_copy_button):not([hidden],.hidden,[aria-hidden="true"]) {
            opacity:1!important;visibility:visible!important;
            display:inline-flex!important;vertical-align:middle;align-items:center;
            color:var(--mdr-color-text-muted,#465e70);transition:color .12s;
        }
        :is(.vcard,.card_template_section,.entity_info_block_1,#clients_policies_list)
          :is(.contact_line_copy,.ui_copy_button):not([hidden],.hidden) :is(.fa,.fas,svg) {opacity:1!important}
        :is(.car_template_field,.card_template_field) p.medium_margin_bottom:has(>button.modulr-copy-btn) {
            line-height:1.55;overflow-wrap:anywhere
        }
        button.modulr-copy-btn {
            display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;
            box-sizing:border-box;min-width:0;width:22px;height:22px;min-height:0;opacity:1;visibility:visible;
            margin-inline-start:4px;padding:0;border:0;border-radius:var(--mdr-radius-sm,6px);
            background:transparent;color:var(--mdr-color-text-muted,#465e70);cursor:pointer;
            font-size:14px;line-height:1;flex-shrink:0;position:static;float:none;
        }
        button.modulr-copy-btn .fa {opacity:1!important;pointer-events:none}
        .vcard .address_block:has(> .modulr-addr-btns) {flex-wrap:wrap;row-gap:5px}
        .vcard .address_block > .modulr-addr-btns {align-self:flex-start;margin-inline:0;gap:3px}
        :is(.car_template_field,.card_template_field) p > button.modulr-copy-btn {
            vertical-align:-0.22em;margin-inline:3px 1px;
            display:inline-flex!important;

        }
        button.modulr-copy-btn:is(:hover,:focus-visible) {
            background:var(--mdr-color-primary-soft,#d2dae0);color:var(--mdr-color-text,#131f2e);
        }
        button.modulr-copy-btn:focus-visible {outline:2px solid var(--mdr-color-primary,#688396)}
        button.modulr-copy-btn.copied {color:var(--mdr-color-success,#14804a)}
        .modulr-copy-tooltip {
            position: fixed;
            padding: 5px 10px;
            background:var(--mdr-color-text,#131f2e);
            color: white;
            font-size: 11px;
            border-radius: 4px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            z-index: 99999;
            pointer-events: none;
            animation: modulrFadeIn 0.15s ease;
        }
        @keyframes modulrFadeIn {
            from { opacity: 0; transform: translateY(3px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .modulr-addr-btns {
            display: inline-flex;
            gap: 2px;
            flex-wrap:wrap;max-width:100%;
            margin-left: 8px;
            vertical-align: middle;
        }
        .modulr-addr-btns button.modulr-copy-btn {
            width:auto;min-width:30px;gap:4px;padding-inline:6px;margin:0;
            font:inherit;font-weight:500;font-size:12px;line-height:1;
            background:var(--mdr-color-surface-alt,#f3f6f8);
            color:var(--mdr-color-text,#233b4d);
        }
        .modulr-addr-btns .modulr-copy-btn .fa {font-size:11px}
        .modulr-addr-btns button.modulr-copy-btn.copied {color:var(--mdr-color-success,#14804a)}
        .modulr-addr-btns button.modulr-copy-btn:is(:hover,:focus-visible) {
            background:var(--mdr-color-primary-soft,#d2dae0);
        }
    `);

    // ========== FONCTIONS ==========
    async function copyToClipboard(text) {
        // Ne jamais relire le presse-papiers de l'utilisateur.
        try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch { /* Tampermonkey peut disposer de sa propre permission. */ }
        if (typeof GM_setClipboard === 'function') {
            return new Promise((resolve,reject) => {
                const timer = setTimeout(() => resolve(false), 1800);
                try {
                    const result = GM_setClipboard(text, 'text', () => {
                        clearTimeout(timer);
                        resolve(true);
                    });
                    if (result?.then) result.then(() => {clearTimeout(timer);resolve(true);}, reject);
                } catch (error) { clearTimeout(timer);reject(error); }
            });
        }
        const field = document.createElement('textarea');
        field.value = text;
        field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        field.readOnly = true;
        const previous = document.activeElement;
        document.body.appendChild(field);
        try {
            field.select();
            return document.execCommand('copy');
        } finally {
            field.remove();
            previous?.focus?.({preventScroll:true});
        }
    }

    function showTooltip(element, message) {
        const rect = element.getBoundingClientRect();
        const tooltip = document.createElement('div');
        tooltip.className = 'modulr-copy-tooltip';
        tooltip.setAttribute('role','status');
        tooltip.textContent = message;
        document.body.appendChild(tooltip);
        tooltip.style.left = (rect.left + rect.width/2 - 25) + 'px';
        tooltip.style.top = (rect.top - 28) + 'px';
        setTimeout(() => {
            tooltip.style.opacity = '0';
            tooltip.style.transition = 'opacity 0.2s';
            setTimeout(() => tooltip.remove(), 200);
        }, 1000);
    }

    // Work on a clone, including when the page was parsed with DOMParser.
    function ltoaLines(node) {
        if (!node) return [];
        const copy = node.cloneNode(true);
        copy.querySelectorAll('script,style,textarea,input,button,select,[hidden],.hidden,.ui_copy_button,.contact_line_copy,.modulr-addr-btns,.modulr-age-badge').forEach(el => el.remove());
        copy.querySelectorAll('br').forEach(el => el.replaceWith('\n'));
        copy.querySelectorAll('div,p,li').forEach(el => { el.prepend('\n'); el.append('\n'); });
        return copy.textContent.split(/\r?\n/).map(s => s.replace(/\s+/g,' ').trim()).filter(Boolean);
    }

    function ltoaAddress(node) {
        const lines = ltoaLines(node);
        if (/^france$/i.test(lines.at(-1) || '')) lines.pop();
        // Certaines adresses séparent la commune du code par un saut de ligne.
        if (/^\d{5}$/.test(lines.at(-2) || '') && /^[\p{L}][\p{L} .’'()-]*(?:\s+CEDEX\s*\d*)?$/iu.test(lines.at(-1) || '')) {
            lines.splice(-2,2,lines.slice(-2).join(' '));
        }
        const matches = lines.map(s => s.match(/^(\d{5})\s+(.+)$/u)).filter(Boolean);
        const postal = matches.length === 1 && matches[0][0] === lines.at(-1) &&
            /[\p{L}]/u.test(matches[0][2]) ? matches[0] : null;
        return {
            full: lines.join(', '), streets: postal ? lines.slice(0,-1) : [],
            cp: postal?.[1] || '', city: postal?.[2] || ''
        };
    }

    // Contact previews and related cards can repeat the primary card's IDs.
    function fieldText(el) {
        const text = ltoaLines(el).join(' ');
        if (!text || el.matches('.value_no_info,.hidden,[hidden]') ||
            /^(?:non renseign[ée]e?|non d[ée]fini[e]?|aucun[e]?|[-–—]+)$/iu.test(text)) return '';
        return text.replace(/^(\d{2}\/\d{2}\/\d{4})\s*\(?\d{1,3}\s*ans?\)?$/i, '$1');
    }

    function createCopyBtn(read, title, icon = 'copy') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'modulr-copy-btn';
        btn.setAttribute('data-modulr-copy', 'true');
        btn.title = title;
        btn.setAttribute('aria-label', title);
        const glyph = document.createElement('span');
        glyph.className = 'fa fa-' + icon;
        glyph.setAttribute('aria-hidden','true');
        btn.append(glyph);
        btn.addEventListener('click', async e => {
            e.preventDefault();
            e.stopPropagation();
            const text = read();
            try {
                if (!text) return showTooltip(btn, 'Valeur indisponible');
                if (!await copyToClipboard(text)) return showTooltip(btn, 'Copie non confirmée');
            } catch {
                return showTooltip(btn, 'Copie impossible');
            }
            if (!btn.isConnected) return;
            btn.classList.add('copied');
            glyph.className = 'fa fa-check';
            showTooltip(btn, 'Copié !');
            setTimeout(() => {
                btn.classList.remove('copied');
                glyph.className = 'fa fa-' + icon;
            }, 1200);
        });
        return btn;
    }

    const slots = new WeakMap();
    const managed = new WeakMap();
    const nativeSelector = '.ui_copy_button,.contact_line_copy';
    const native = node => node && (node.matches(nativeSelector) || node.querySelector(nativeSelector));
    // Chercher dans la valeur ou dans sa propre ligne, jamais dans toute la section.
    function hasNative(el, old) {
        const scope = el.closest('.contact_line,.car_template_field,.card_template_field,.address_block');
        if (native(el) || (scope && native(scope))) return true;
        const next = el.nextElementSibling===old && old ? old.nextElementSibling : el.nextElementSibling;
        return !!(next?.matches(nativeSelector) || el.previousElementSibling?.matches(nativeSelector));
    }
    function sync(el, read, title, place = 'after') {
        const old = slots.get(el);
        if (hasNative(el,old) || !read()) {
            old?.remove();
            return;
        }
        const anchor = (place === 'ref' || place === 'inside')
            ? [...el.children].find(n=>n.matches('br,.modulr-age-badge,textarea,input')) || null
            : null;
        if (old?.isConnected && (place === 'after' ? old.previousElementSibling===el :
            old.parentElement===el && old.nextElementSibling===anchor)) return;
        old?.remove();
        const btn = createCopyBtn(() => el.isConnected && !hasNative(el,btn) ? read() : '', title);
        slots.set(el, btn);
        managed.set(btn,el);
        if (place === 'after') el.after(btn);
        else el.insertBefore(btn,anchor);
    }

    function syncAddress(el) {
        const addr = ltoaAddress(el);
        const nativeFull=hasNative(el,slots.get(el));
        const buttons = [
            ['full', "Copier l’adresse complète", 'copy', a => a.full],
            ['street', 'Copier la rue', 'road', a => a.streets[0]],
            ['cp', 'Copier le code postal', 'hashtag', a => a.cp],
            ['city', 'Copier la ville', 'map-marker-alt', a => a.city]
        ].filter(([part, , , read]) => (part!=='full'||!nativeFull) && read(addr));
        const signature = buttons.map(b => b[0]).join(' ');
        const old = slots.get(el);
        if (old?.isConnected && old.previousElementSibling === el && old.dataset.parts === signature) return;
        old?.remove();
        if (!buttons.length) return;
        const group = document.createElement('span');
        group.className = 'modulr-addr-btns';
        group.dataset.parts = signature;
        for (const [part,title,icon,read] of buttons) {
            const btn = createCopyBtn(() => el.isConnected ? read(ltoaAddress(el)) : '', title, icon);
            btn.dataset.part = part;
            btn.append({full:'Adresse',street:'Rue',cp:'CP',city:'Ville'}[part]);
            group.append(btn);
        }
        slots.set(el, group);
        el.after(group);
    }

    function addCopyButtons() {
        document.querySelectorAll('button[data-modulr-copy]:not([data-part])').forEach(button=>{
            const owner=managed.get(button);
            if(!owner?.isConnected || slots.get(owner)!==button ||
                (button.parentElement!==owner && button.previousElementSibling!==owner)) button.remove();
        });
        document.querySelectorAll('.modulr-addr-btns').forEach(n => {
            if (slots.get(n.previousElementSibling) !== n) n.remove();
        });
        document.querySelectorAll('.vcard .address_block_content').forEach(syncAddress);
        document.querySelectorAll('.vcard_bottom_line a[href*="documents_send.php"][href*="mode=email"],.vcard_bottom_line a[href^="mailto:"],.vcard_bottom_line a[href^="tel:"]').forEach(el => {
            const phone = el.getAttribute('href').startsWith('tel:');
            sync(el, () => {
                const text = fieldText(el);
                if (phone) return text || el.getAttribute('href').slice(4);
                return [el.title,text,el.getAttribute('href').replace(/^mailto:/,'').split('?')[0]]
                    .find(v => /^[^\s@]+@[^\s@]+$/.test(v)) || '';
            }, phone ? 'Copier le téléphone' : 'Copier l’email');
        });
        document.querySelectorAll('.car_template_field,.card_template_field').forEach(field => {
            const label=field.querySelector('p.normal_fade:not(.value_no_info)');
            const values=[...field.querySelectorAll('p.medium_margin_bottom:not(.normal_fade),.ui_copyable_value')]
                .filter(v=>v.closest('.car_template_field,.card_template_field')===field && !v.closest('.hidden,[hidden],form'));
            if (!label || !values.length) {
                field.querySelectorAll('button[data-modulr-copy]:not([data-part])').forEach(b=>b.remove());
                return;
            }
            const title='Copier · '+label.textContent.trim().replace(/\s+/g,' ');
            for (const val of values) {
                if (!val.closest('.card_template_section,.entity_info_block_0,.entity_info_block_1,#clients_policies_list') ||
                    val.querySelector('p.medium_margin_bottom,.ui_copyable_value')) continue;
                sync(val, () => fieldText(val), title, 'inside');
            }
        });
        document.querySelectorAll('.vcard_name,.vcard_company_name').forEach(el => {
            const company=el.matches('.vcard_company_name');
            sync(el, () => !company && el.firstChild?.nodeType===3 && el.firstChild.textContent.trim() || fieldText(el),
                company ? 'Copier la raison sociale' : 'Copier le nom', el.matches('a,button')?'after':'inside');
        });
        document.querySelectorAll('.modulr-dirigeant-info p a[href],.modulr-dirigeant-info p strong').forEach(el=>{
            const date=el.tagName==='STRONG';
            if (!date || /^\d{2}\/\d{2}\/\d{4}$/.test(fieldText(el)))
                sync(el,()=>fieldText(el),date?'Copier la date de naissance':'Copier le nom du dirigeant');
        });
        document.querySelectorAll('.entity_info_block_1 td span.bold,#clients_policies_list tr.over_second_line td span.bold')
            .forEach(el => sync(el, () => fieldText(el), 'Copier le descriptif'));
        document.querySelectorAll('#clients_policies_list tr.principal_row td.clients_policies_list_row_policy')
            .forEach(el => sync(el, () => el.querySelector('br') ? ltoaLines(el)[0] : el.querySelector('span.fade') && el.firstChild?.textContent.trim(), 'Copier la référence', 'ref'));
    }

    function init() {
        let timer;
        const observer = new MutationObserver(() => {
            if (!timer) timer=setTimeout(()=>{timer=null;refresh();},65);
        });
        function refresh() {
            observer.disconnect();
            try { addCopyButtons(); }
            finally { observer.observe(document.body, {childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','hidden','href']}); }
        }
        refresh();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
    else init();
})();

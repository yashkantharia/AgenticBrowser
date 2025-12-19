// Set-of-Marks (SoM) Injection Script
// Identifies interactive elements and overlays numeric IDs for the Vision Agent.

(function () {
    // Remove existing marks if any
    const existingMarks = document.querySelectorAll('.vibe-browser-som-mark');
    existingMarks.forEach(mark => mark.remove());

    const interactiveSelectors = [
        'a', 'button', 'input', 'textarea', 'select',
        '[role="button"]', '[role="link"]', '[role="checkbox"]', '[role="menuitem"]',
        '[onclick]', '.btn', 'img[onclick]', 'div[onclick]'
    ];

    const elements = Array.from(document.querySelectorAll(interactiveSelectors.join(',')))
        .filter(el => {
            const rect = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            return (
                rect.width > 0 &&
                rect.height > 0 &&
                style.visibility !== 'hidden' &&
                style.display !== 'none' &&
                style.opacity !== '0'
            );
        });

    window.vibeMap = {}; // Map ID to element for later action execution

    const labels = [];
    elements.forEach((el, index) => {
        const id = index + 1;
        el.setAttribute('data-vibe-id', id.toString());
        window.vibeMap[id] = el;

        const rect = el.getBoundingClientRect();
        const mark = document.createElement('div');
        mark.className = 'vibe-browser-som-mark';
        mark.innerText = id.toString();

        Object.assign(mark.style, {
            position: 'absolute',
            left: `${rect.left + window.scrollX}px`,
            top: `${rect.top + window.scrollY}px`,
            backgroundColor: '#000000',
            color: '#FFFFFF',
            padding: '2px 4px',
            fontSize: '12px',
            fontWeight: 'bold',
            borderRadius: '2px',
            zIndex: '2147483647', // Max z-index
            pointerEvents: 'none',
            boxShadow: '0 0 2px #ffffff'
        });

        document.body.appendChild(mark);

        // Extract meaningful text for the Agent
        let text = el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('title') || el.value || '';
        text = text.replace(/\s+/g, ' ').trim().substring(0, 50); // Clean and truncate
        if (text) labels.push(`${id}: "${text}"`);
    });

    return labels;
})();

"use strict";
figma.showUI(__html__, { width: 400, height: 500 });
async function renderGenovaxNode(node) {
    var _a;
    const textTypes = ['p', 'h1', 'h2', 'h3', 'span', 'li', 'a', 'label'];
    if (textTypes.includes(node.type.toLowerCase())) {
        // 1. TEXT NODES
        await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
        const textNode = figma.createText();
        textNode.characters = node.content || '';
        textNode.name = node.id || node.type;
        // Quick heuristic: if class includes text-white or white colors, invert it.
        if (node.className.includes('text-white') || node.className.includes('text-gray-100') || node.className.includes('text-gray-200')) {
            textNode.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
        }
        else {
            textNode.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }];
        }
        return textNode;
    }
    else {
        // 2. CONTAINER NODES ('div', 'section', 'button', 'ul', 'article', etc.)
        const frame = figma.createFrame();
        frame.name = node.id || node.type;
        // Turn on Auto Layout
        frame.layoutMode = node.className.includes('flex-col') ? 'VERTICAL' : (node.className.includes('flex') ? 'HORIZONTAL' : 'VERTICAL');
        frame.primaryAxisSizingMode = 'AUTO';
        frame.counterAxisSizingMode = 'AUTO';
        // Alignment based on Tailwind utilities
        if (node.className.includes('justify-between')) {
            // @ts-ignore - Figma API property
            frame.primaryAxisAlignItems = 'SPACE_BETWEEN';
        }
        if (node.className.includes('items-center')) {
            // @ts-ignore
            frame.counterAxisAlignItems = 'CENTER';
        }
        // Gap handling (e.g., gap-4, gap-6)
        const gapMatch = node.className.match(/gap-(\d+)/);
        if (gapMatch) {
            const gapVal = parseInt(gapMatch[1], 10) * 4;
            frame.itemSpacing = gapVal;
        }
        // Width handling for full width
        if (node.className.includes('w-full')) {
            // Set a large width to give canvas room
            // @ts-ignore - resize may require height; keep existing height if any
            frame.resize(1200, (_a = frame.height) !== null && _a !== void 0 ? _a : 0);
        }
        // Apply basic padding heuristics using Tailwind classes
        frame.paddingLeft = (node.className.includes('p-') || node.className.includes('px-')) ? 24 : 0;
        frame.paddingRight = (node.className.includes('p-') || node.className.includes('px-')) ? 24 : 0;
        frame.paddingTop = (node.className.includes('p-') || node.className.includes('py-')) ? 24 : 0;
        frame.paddingBottom = (node.className.includes('p-') || node.className.includes('py-')) ? 24 : 0;
        if (node.className.includes('rounded')) {
            frame.cornerRadius = 12;
        }
        // Apply basic background heuristics
        frame.fills = []; // default transparent
        const isDarkBg = node.className.includes('bg-gray-800') || node.className.includes('bg-gray-900') || node.className.includes('bg-black') || node.className.includes('bg-[');
        const isLightBg = node.className.includes('bg-white') || node.className.includes('bg-gray-50');
        if (isDarkBg) {
            frame.fills = [{ type: 'SOLID', color: { r: 0.1, g: 0.1, b: 0.12 } }]; // Genovax dark background
        }
        else if (isLightBg) {
            frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
        }
        else if (node.type === 'button') {
            frame.fills = [{ type: 'SOLID', color: { r: 0.3, g: 0.4, b: 0.9 } }]; // Default button color
            frame.cornerRadius = 8;
            frame.paddingLeft = 16;
            frame.paddingRight = 16;
            frame.paddingTop = 8;
            frame.paddingBottom = 8;
        }
        // If a container (like <button>Submit</button>) has content but no children, insert a text node
        if (node.content && (!node.children || node.children.length === 0)) {
            await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
            const childText = figma.createText();
            childText.characters = node.content;
            if (node.type === 'button') {
                childText.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }]; // White text on buttons
            }
            frame.appendChild(childText);
        }
        // 3. RECURSIVE MAPPING
        if (node.children && node.children.length > 0) {
            for (const child of node.children) {
                const childNode = await renderGenovaxNode(child);
                frame.appendChild(childNode);
            }
        }
        return frame;
    }
}
figma.ui.onmessage = async (msg) => {
    if (msg.type === 'GENERATE_UI') {
        try {
            // Pass the root parsed JSON to the recursive engine
            const rootNode = await renderGenovaxNode(msg.payload);
            // 4. ADD TO CANVAS AND ZOOM
            figma.currentPage.appendChild(rootNode);
            figma.currentPage.selection = [rootNode];
            figma.viewport.scrollAndZoomIntoView([rootNode]);
            figma.notify('Genovax: UI dynamically rendered in Figma!', { timeout: 3000 });
        }
        catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'Unknown generation error';
            figma.notify(`Error mapping UI to Figma API: ${errorMessage}`, { error: true });
        }
    }
};

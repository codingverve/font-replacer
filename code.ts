// Font Replacer Plugin - Main Logic

// Show the plugin UI with 600x600 dimensions
figma.showUI(__html__, { width: 600, height: 600 });

// Store for discovered fonts
let discoveredFonts: Set<string> = new Set();

// Message handler for UI communication
figma.ui.onmessage = async (msg) => {
    if (msg.type === 'init') {
        await handleInit();
    } else if (msg.type === 'scan-fonts') {
        await scanFonts(msg.scope);
    } else if (msg.type === 'replace-font') {
        await replaceFont(msg.sourceFont, msg.targetFont, msg.scope);
    } else if (msg.type === 'close') {
        figma.closePlugin();
    }
};

// Handle initialization - load all fonts
async function handleInit() {
    // Load all available fonts
    await loadAllFonts();
}

// Load all available fonts from the system
async function loadAllFonts() {
    try {
        const availableFonts = await figma.listAvailableFontsAsync();

        // Group fonts by family
        const fontsByFamily: { [family: string]: string[] } = {};
        const allFamilies: string[] = [];

        availableFonts.forEach(font => {
            const family = font.fontName.family;
            const style = font.fontName.style;

            if (!fontsByFamily[family]) {
                fontsByFamily[family] = [];
                allFamilies.push(family);
            }

            if (!fontsByFamily[family].includes(style)) {
                fontsByFamily[family].push(style);
            }
        });

        // Sort families and styles
        allFamilies.sort();
        Object.keys(fontsByFamily).forEach(family => {
            fontsByFamily[family].sort();
        });

        figma.ui.postMessage({
            type: 'all-fonts-loaded',
            families: allFamilies,
            fontsByFamily: fontsByFamily
        });
    } catch (error) {
        console.error('Error loading fonts:', error);
    }
}

// Scan fonts based on scope (file, page, or selection)
async function scanFonts(scope: 'file' | 'page' | 'selection') {
    discoveredFonts.clear();

    try {
        if (scope === 'file') {
            // Scan all pages
            for (const page of figma.root.children) {
                traverseNode(page);
            }
        } else if (scope === 'page') {
            // Scan current page only
            traverseNode(figma.currentPage);
        } else if (scope === 'selection') {
            // Scan selected nodes
            if (figma.currentPage.selection.length === 0) {
                figma.ui.postMessage({
                    type: 'scan-complete',
                    fonts: [],
                    error: 'No nodes selected. Please select at least one node.'
                });
                return;
            }

            for (const node of figma.currentPage.selection) {
                traverseNode(node);
            }
        }

        const fontsArray = Array.from(discoveredFonts).sort();

        figma.ui.postMessage({
            type: 'scan-complete',
            fonts: fontsArray,
            count: fontsArray.length
        });

    } catch (error) {
        figma.ui.postMessage({
            type: 'scan-complete',
            fonts: [],
            error: error instanceof Error ? error.message : 'Unknown error occurred'
        });
    }
}

// Traverse node tree and collect font information
function traverseNode(node: BaseNode) {
    if (node.type === 'TEXT') {
        const textNode = node as TextNode;

        // Handle mixed font styles
        const fontNames = textNode.getRangeFontName(0, textNode.characters.length);

        if (fontNames === figma.mixed) {
            // Text has mixed fonts - get individual character fonts
            for (let i = 0; i < textNode.characters.length; i++) {
                const fontName = textNode.getRangeFontName(i, i + 1) as FontName;
                discoveredFonts.add(`${fontName.family} - ${fontName.style}`);
            }
        } else {
            // Single font applied
            const fontName = fontNames as FontName;
            discoveredFonts.add(`${fontName.family} - ${fontName.style}`);
        }
    }

    // Recursively traverse children
    if ('children' in node) {
        for (const child of node.children) {
            traverseNode(child);
        }
    }
}

// Replace font across specified scope
async function replaceFont(
    sourceFont: string,
    targetFont: string,
    scope: 'file' | 'page' | 'selection'
) {
    try {
        // Parse font strings (format: "Family - Style")
        const [sourceFamily, sourceStyle] = sourceFont.split(' - ');
        const [targetFamily, targetStyle] = targetFont.split(' - ');

        // Load the target font
        await figma.loadFontAsync({ family: targetFamily, style: targetStyle });

        let replacementCount = 0;

        // Determine which nodes to process
        if (scope === 'file') {
            for (const page of figma.root.children) {
                replacementCount += await replaceInNode(page, sourceFamily, sourceStyle, targetFamily, targetStyle);
            }
        } else if (scope === 'page') {
            replacementCount += await replaceInNode(figma.currentPage, sourceFamily, sourceStyle, targetFamily, targetStyle);
        } else if (scope === 'selection') {
            for (const node of figma.currentPage.selection) {
                replacementCount += await replaceInNode(node, sourceFamily, sourceStyle, targetFamily, targetStyle);
            }
        }

        figma.ui.postMessage({
            type: 'replace-complete',
            sourceFont: sourceFont,
            count: replacementCount,
            success: true
        });

        figma.notify(`✓ Replaced font in ${replacementCount} text node(s)`);

    } catch (error) {
        figma.ui.postMessage({
            type: 'replace-complete',
            sourceFont: sourceFont,
            error: error instanceof Error ? error.message : 'Unknown error occurred',
            success: false
        });
    }
}

// Replace font in a specific node and its children
async function replaceInNode(
    node: BaseNode,
    sourceFamily: string,
    sourceStyle: string,
    targetFamily: string,
    targetStyle: string
): Promise<number> {
    let count = 0;

    if (node.type === 'TEXT') {
        const textNode = node as TextNode;
        const fontNames = textNode.getRangeFontName(0, textNode.characters.length);

        // Load source font to handle character-level changes
        await figma.loadFontAsync({ family: sourceFamily, style: sourceStyle });

        if (fontNames === figma.mixed) {
            // Handle mixed fonts - replace character by character
            let hasReplacement = false;

            for (let i = 0; i < textNode.characters.length; i++) {
                const charFont = textNode.getRangeFontName(i, i + 1) as FontName;

                if (charFont.family === sourceFamily && charFont.style === sourceStyle) {
                    textNode.setRangeFontName(i, i + 1, {
                        family: targetFamily,
                        style: targetStyle
                    });
                    hasReplacement = true;
                }
            }

            if (hasReplacement) count++;

        } else {
            // Single font - simple replacement
            const fontName = fontNames as FontName;

            if (fontName.family === sourceFamily && fontName.style === sourceStyle) {
                textNode.fontName = { family: targetFamily, style: targetStyle };
                count++;
            }
        }
    }

    // Recursively process children
    if ('children' in node) {
        for (const child of node.children) {
            count += await replaceInNode(child, sourceFamily, sourceStyle, targetFamily, targetStyle);
        }
    }

    return count;
}

function labelText(node) {
    if (node.type === "textDirective") return directiveText(node);
    return node.value ?? node.alt ?? node.children?.map(labelText).join("") ?? "";
}

function directiveText(node, source) {
    const prefix = (node.type === "leafDirective" ? "::" : ":") + node.name;
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;

    // MDX offsets can refer to a different version of the source.
    if (source != null && start != null && end != null) {
        const literal = source.slice(start, end);
        if (literal === prefix || literal.startsWith(prefix + "[") || literal.startsWith(prefix + "{")) {
            return literal;
        }
    }

    const label = node.children?.length ? `[${node.children.map(labelText).join("")}]` : "";
    const attributes = Object.entries(node.attributes ?? {}).map(([key, value]) =>
        value == null || value === "" ? key : `${key}=${JSON.stringify(value)}`
    );
    return prefix + label + (attributes.length ? `{${attributes.join(" ")}}` : "");
}

export function remarkPreserveTextDirectives() {
    return (tree, file) => {
        const source = file?.value == null ? undefined : String(file.value);

        function walk(node) {
            if (!node.children) return;
            for (const [i, child] of node.children.entries()) {
                const leaf = child.type === "leafDirective";
                if ((leaf || child.type === "textDirective") && !child.data?.hName) {
                    const text = { type: "text", value: directiveText(child, source) };
                    node.children[i] = leaf ? { type: "paragraph", children: [text] } : text;
                } else {
                    walk(child);
                }
            }
        }

        walk(tree);
    };
}
